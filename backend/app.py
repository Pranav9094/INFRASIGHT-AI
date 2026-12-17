import os
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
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
