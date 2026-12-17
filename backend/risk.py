"""Organization-configurable, rule-based infrastructure risk scoring."""

from datetime import datetime, timezone
from enum import StrEnum
from math import floor
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


class RiskBand(StrEnum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class RiskInputs(BaseModel):
    condition_score: int | None = Field(default=None, ge=0, le=100)
    open_issue_count: int | None = Field(default=None, ge=0)
    drainage_exposure: int | None = Field(default=None, ge=0, le=100)
    traffic_importance: int | None = Field(default=None, ge=0, le=100)
    asset_age_years: float | None = Field(default=None, ge=0, le=100)
    repeat_repair_count: int | None = Field(default=None, ge=0)
    observed_at: datetime | None = None

    @field_validator("observed_at")
    @classmethod
    def require_timezone_for_observation(cls, value: datetime | None) -> datetime | None:
        if value is not None and value.utcoffset() is None:
            raise ValueError("Observation timestamps must include a timezone.")
        return value


class RiskWeights(BaseModel):
    condition: int = Field(default=35, ge=0, le=100)
    open_issues: int = Field(default=20, ge=0, le=100)
    drainage_exposure: int = Field(default=20, ge=0, le=100)
    traffic_importance: int = Field(default=15, ge=0, le=100)
    asset_age: int = Field(default=6, ge=0, le=100)
    repeat_repairs: int = Field(default=4, ge=0, le=100)

    @model_validator(mode="after")
    def weights_must_total_100(self) -> "RiskWeights":
        if sum(self.model_dump().values()) != 100:
            raise ValueError("Risk weights must sum to 100.")
        return self


class RiskFactorResult(BaseModel):
    id: Literal[
        "condition",
        "open_issues",
        "drainage_exposure",
        "traffic_importance",
        "asset_age",
        "repeat_repairs",
    ]
    label: str
    weight: int
    value: float
    contribution: float
    available: bool


class RiskScoreResult(BaseModel):
    score: int = Field(ge=0, le=100)
    band: RiskBand
    confidence: int = Field(ge=0, le=100)
    confidence_label: Literal["Low confidence", "Medium confidence", "High confidence"]
    factors: list[RiskFactorResult]
    observed_at: datetime | None
    freshness_label: Literal[
        "Unknown",
        "Fresh · ≤30 days",
        "Recent · ≤90 days",
        "Stale · >90 days",
    ]


def get_risk_band(score: int) -> RiskBand:
    if not 0 <= score <= 100:
        raise ValueError("Risk score must be a whole number from 0 to 100.")
    if score >= 70:
        return RiskBand.HIGH
    if score >= 40:
        return RiskBand.MEDIUM
    return RiskBand.LOW


def _freshness(
    observed_at: datetime | None,
    reference_date: datetime,
) -> tuple[int, str]:
    if observed_at is None:
        return 25, "Unknown"
    if observed_at.utcoffset() is None or reference_date.utcoffset() is None:
        raise ValueError("Observation and reference timestamps must include a timezone.")

    days_old = (reference_date.astimezone(timezone.utc) - observed_at.astimezone(timezone.utc)).days
    if days_old < 0:
        raise ValueError("Observation timestamps cannot be in the future.")
    if days_old <= 30:
        return 100, "Fresh · ≤30 days"
    if days_old <= 90:
        return 80, "Recent · ≤90 days"
    if days_old <= 180:
        return 60, "Stale · >90 days"
    return 35, "Stale · >90 days"


def calculate_risk_score(
    inputs: RiskInputs,
    reference_date: datetime | None = None,
    weights: RiskWeights | None = None,
) -> RiskScoreResult:
    observed_reference = reference_date or datetime.now(timezone.utc)
    if observed_reference.utcoffset() is None:
        raise ValueError("Reference timestamps must include a timezone.")

    configured_weights = weights or RiskWeights()
    factor_values: list[tuple[str, str, float | None]] = [
        (
            "condition",
            "Condition",
            None if inputs.condition_score is None else 100 - inputs.condition_score,
        ),
        (
            "open_issues",
            "Open issues and complaints",
            None if inputs.open_issue_count is None else min(inputs.open_issue_count * 20, 100),
        ),
        (
            "drainage_exposure",
            "Rainfall and drainage exposure",
            inputs.drainage_exposure,
        ),
        (
            "traffic_importance",
            "Traffic importance",
            inputs.traffic_importance,
        ),
        (
            "asset_age",
            "Asset age",
            None if inputs.asset_age_years is None else min(inputs.asset_age_years * 2, 100),
        ),
        (
            "repeat_repairs",
            "Repeat repairs",
            None if inputs.repeat_repair_count is None else min(inputs.repeat_repair_count * 20, 100),
        ),
    ]

    factors: list[RiskFactorResult] = []
    available_weight = 0
    for factor_id, label, factor_value in factor_values:
        weight = getattr(configured_weights, factor_id)
        available = factor_value is not None
        value = factor_value if available else 50
        if available:
            available_weight += weight
        factors.append(
            RiskFactorResult(
                id=factor_id,
                label=label,
                weight=weight,
                value=value,
                contribution=value * weight / 100,
                available=available,
            )
        )

    total = sum(factor.contribution for factor in factors)
    score = floor(total + 0.5)
    freshness_factor, freshness_label = _freshness(
        inputs.observed_at,
        observed_reference,
    )
    confidence = floor(available_weight * freshness_factor / 100 + 0.5)
    confidence_label = (
        "High confidence"
        if confidence >= 75
        else "Medium confidence"
        if confidence >= 45
        else "Low confidence"
    )

    return RiskScoreResult(
        score=score,
        band=get_risk_band(score),
        confidence=confidence,
        confidence_label=confidence_label,
        factors=factors,
        observed_at=inputs.observed_at,
        freshness_label=freshness_label,
    )
