import os
from collections.abc import Callable
from enum import StrEnum
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends, Header, HTTPException, status
from pydantic import BaseModel


class UserRole(StrEnum):
    ADMIN = "admin"
    ENGINEER = "engineer"
    FIELD_STAFF = "field_staff"


class Actor(BaseModel):
    user_id: UUID
    organization_id: UUID
    role: UserRole


async def resolve_actor(authorization: str | None) -> Actor:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A valid Supabase access token is required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    supabase_url = os.getenv("SUPABASE_URL")
    anon_key = os.getenv("SUPABASE_ANON_KEY")
    if not supabase_url or not anon_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase authentication is not configured on the server.",
        )

    headers = {
        "apikey": anon_key,
        "Authorization": authorization,
    }
    timeout = httpx.Timeout(5.0)
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            user_response = await client.get(
                f"{supabase_url.rstrip('/')}/auth/v1/user",
                headers=headers,
            )
            if user_response.status_code == status.HTTP_401_UNAUTHORIZED:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="The Supabase access token is invalid or expired.",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            user_response.raise_for_status()
            user_id = UUID(user_response.json()["id"])

            profile_response = await client.get(
                f"{supabase_url.rstrip('/')}/rest/v1/users_profile",
                params={
                    "select": "user_id,organization_id,role,active",
                    "user_id": f"eq.{user_id}",
                },
                headers=headers,
            )
            if profile_response.status_code == status.HTTP_403_FORBIDDEN:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This account does not have an active organization profile.",
                )
            if profile_response.status_code == status.HTTP_401_UNAUTHORIZED:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="The Supabase access token is invalid or expired.",
                    headers={"WWW-Authenticate": "Bearer"},
                )
            profile_response.raise_for_status()
            profiles = profile_response.json()
    except HTTPException:
        raise
    except (httpx.HTTPError, ValueError, KeyError) as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase could not validate the current account.",
        ) from error

    if len(profiles) != 1 or not profiles[0].get("active"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account does not have an active organization profile.",
        )

    try:
        return Actor(
            user_id=user_id,
            organization_id=UUID(profiles[0]["organization_id"]),
            role=UserRole(profiles[0]["role"]),
        )
    except (ValueError, KeyError) as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The organization profile is incomplete or invalid.",
        ) from error


async def current_actor(
    authorization: Annotated[str | None, Header()] = None,
) -> Actor:
    return await resolve_actor(authorization)


def require_roles(*allowed_roles: UserRole) -> Callable:
    async def check_role(
        actor: Annotated[Actor, Depends(current_actor)],
    ) -> Actor:
        if actor.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your organization role does not allow this action.",
            )
        return actor

    return check_role
