import hashlib
import hmac
import os
import re
from typing import Annotated, Literal
from uuid import UUID

import httpx
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, field_validator
from starlette.middleware.base import RequestResponseEndpoint
from starlette.responses import Response

from backend.security import Actor, UserRole, current_actor, require_roles


def configured_origins() -> list[str]:
    return [
        origin.strip()
        for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]


app = FastAPI(title="INFRA-SIGHT API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=configured_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Authorization", "Content-Type"],
)


class PilotRequestPayload(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    contact_name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=3, max_length=254)
    organization_name: str = Field(min_length=2, max_length=160)
    organization_type: Literal["campus", "township", "industrial_estate", "city_body", "other"]
    estimated_road_km: float | None = Field(default=None, ge=0, le=100000)
    message: str | None = Field(default=None, max_length=2000)
    website: str = Field(default="", max_length=200)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):
            raise ValueError("Enter a valid email address.")
        return value


def rate_limit_key(request: Request, secret: str) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    client_ip = (
        forwarded_for.split(",")[-1].strip()
        if forwarded_for
        else request.client.host if request.client else ""
    )
    if not client_ip:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The request could not be rate limited safely.",
        )
    return hmac.new(secret.encode(), client_ip.encode(), hashlib.sha256).hexdigest()


@app.middleware("http")
async def restore_vercel_api_path(
    request: Request,
    call_next: RequestResponseEndpoint,
) -> Response:
    if request.url.path.rstrip("/") in {"/api", "/api/index", "/api/index.py"}:
        requested_path = request.query_params.get("path")
        if requested_path:
            request.scope["path"] = f"/api/{requested_path.lstrip('/')}"
    return await call_next(request)


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/session")
async def session(actor: Annotated[Actor, Depends(current_actor)]) -> dict[str, str]:
    return {
        "user_id": str(actor.user_id),
        "organization_id": str(actor.organization_id),
        "role": actor.role.value,
    }


@app.get("/api/admin/access-check")
async def admin_access_check(
    actor: Annotated[Actor, Depends(require_roles(UserRole.ADMIN))],
) -> dict[str, str]:
    return {"organization_id": str(actor.organization_id), "access": "admin"}


@app.post("/api/pilot-requests", status_code=status.HTTP_201_CREATED)
async def create_pilot_request(payload: PilotRequestPayload, request: Request) -> dict[str, str]:
    if payload.website:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The request could not be validated.",
        )

    supabase_url = os.getenv("SUPABASE_URL")
    anon_key = os.getenv("SUPABASE_ANON_KEY")
    rate_limit_secret = os.getenv("PILOT_RATE_LIMIT_SECRET")
    if not supabase_url or not anon_key or not rate_limit_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Pilot requests are not configured on this deployment.",
        )

    key_hash = rate_limit_key(request, rate_limit_secret)
    body = {
        "p_key_hash": key_hash,
        "p_contact_name": payload.contact_name,
        "p_email": payload.email,
        "p_organization_name": payload.organization_name,
        "p_organization_type": payload.organization_type,
        "p_estimated_road_km": payload.estimated_road_km,
        "p_message": payload.message,
    }
    headers = {
        "apikey": anon_key,
        "Authorization": f"Bearer {anon_key}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(5.0)) as client:
            response = await client.post(
                f"{supabase_url.rstrip('/')}/rest/v1/rpc/submit_pilot_request",
                headers=headers,
                json=body,
            )
            if response.status_code == status.HTTP_400_BAD_REQUEST:
                error = response.json()
                if error.get("code") == "P0001" and "rate limit" in error.get("message", "").lower():
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail="Too many pilot requests from this network. Try again later.",
                    )
            response.raise_for_status()
            request_id = UUID(str(response.json()))
    except HTTPException:
        raise
    except (httpx.HTTPError, ValueError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The pilot request could not be saved. Please try again later.",
        ) from error

    return {"id": str(request_id)}
