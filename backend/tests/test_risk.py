from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from backend.risk import (
    RiskInputs,
    RiskWeights,
    calculate_risk_score,
    get_risk_band,
)


REFERENCE_DATE = datetime(2026, 12, 17, tzinfo=timezone.utc)


def complete_inputs(**overrides) -> RiskInputs:
    values = {
        "condition_score": 100,
        "open_issue_count": 0,
        "drainage_exposure": 0,
        "traffic_importance": 0,
        "asset_age_years": 0,
        "repeat_repair_count": 0,
        "observed_at": REFERENCE_DATE,
    }
    values.update(overrides)
    return RiskInputs(**values)


def test_score_boundaries_and_full_range():
    assert get_risk_band(39).value == "Low"
    assert get_risk_band(40).value == "Medium"
    assert get_risk_band(69).value == "Medium"
    assert get_risk_band(70).value == "High"
    assert calculate_risk_score(complete_inputs(), REFERENCE_DATE).score == 0


def test_weighted_sample_score_matches_frontend_engine():
    result = calculate_risk_score(
        RiskInputs(
            condition_score=24,
            open_issue_count=4,
            drainage_exposure=70,
            traffic_importance=85,
            asset_age_years=18,
            repeat_repair_count=3,
            observed_at=datetime(2026, 12, 4, tzinfo=timezone.utc),
        ),
        REFERENCE_DATE,
    )
    assert result.score == 74
    assert result.band.value == "High"
    assert result.confidence == 100


def test_missing_inputs_use_neutral_risk_and_lower_confidence():
    result = calculate_risk_score(
        complete_inputs(
            condition_score=100,
            open_issue_count=0,
            drainage_exposure=None,
            traffic_importance=0,
            asset_age_years=None,
            repeat_repair_count=None,
        ),
        REFERENCE_DATE,
    )
    assert result.score == 15
    assert result.confidence == 70
    assert [factor.value for factor in result.factors if not factor.available] == [50, 50, 50]


def test_stale_data_reduces_confidence():
    result = calculate_risk_score(
        complete_inputs(observed_at=datetime(2026, 1, 1, tzinfo=timezone.utc)),
        REFERENCE_DATE,
    )
    assert result.confidence == 35
    assert result.freshness_label == "Stale · >90 days"


def test_custom_weights_must_total_100():
    custom_weights = RiskWeights(
        condition=100,
        open_issues=0,
        drainage_exposure=0,
        traffic_importance=0,
        asset_age=0,
        repeat_repairs=0,
    )
    result = calculate_risk_score(
        complete_inputs(condition_score=0),
        REFERENCE_DATE,
        custom_weights,
    )
    assert result.score == 100
    with pytest.raises(ValidationError):
        RiskWeights(condition=99)


def test_invalid_and_future_inputs_are_rejected():
    with pytest.raises(ValidationError):
        RiskInputs(condition_score=101)
    with pytest.raises(ValidationError):
        RiskInputs(observed_at=datetime(2026, 12, 17))
    with pytest.raises(ValueError, match="future"):
        calculate_risk_score(
            complete_inputs(observed_at=datetime(2027, 1, 1, tzinfo=timezone.utc)),
            REFERENCE_DATE,
        )
