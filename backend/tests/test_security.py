from uuid import UUID

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend.app import app
from backend.security import Actor, UserRole, current_actor, resolve_actor


client = TestClient(app)
ORGANIZATION_ID = UUID("00000000-0000-4000-8000-000000000001")
USER_ID = UUID("00000000-0000-4000-8000-000000000101")


@pytest.fixture(autouse=True)
def clear_dependency_overrides():
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()


def override_actor(role: UserRole, organization_id: UUID = ORGANIZATION_ID) -> Actor:
    actor = Actor(user_id=USER_ID, organization_id=organization_id, role=role)
    app.dependency_overrides[current_actor] = lambda: actor
    return actor


def test_admin_route_rejects_engineer_and_field_staff():
    for role in (UserRole.ENGINEER, UserRole.FIELD_STAFF):
        override_actor(role)
        response = client.get("/api/admin/access-check")
        assert response.status_code == 403


def test_admin_route_returns_the_authenticated_organization():
    actor = override_actor(UserRole.ADMIN)
    response = client.get("/api/admin/access-check")
    assert response.status_code == 200
    assert response.json() == {
        "organization_id": str(actor.organization_id),
        "access": "admin",
    }


def test_session_uses_the_authenticated_organization_not_a_request_value():
    actor = override_actor(UserRole.FIELD_STAFF, UUID("00000000-0000-4000-8000-000000000002"))
    response = client.get(f"/api/session?organization_id={ORGANIZATION_ID}")
    assert response.status_code == 200
    assert response.json()["organization_id"] == str(actor.organization_id)


def test_vercel_function_rewrite_routes_to_the_matching_api_endpoint():
    response = client.get("/api?path=health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_vercel_function_rewrite_preserves_authenticated_session_routing():
    actor = override_actor(UserRole.ENGINEER)
    response = client.get("/api?path=session")
    assert response.status_code == 200
    assert response.json()["organization_id"] == str(actor.organization_id)


@pytest.mark.anyio
async def test_missing_bearer_token_is_rejected_before_supabase_access():
    with pytest.raises(HTTPException) as error:
        await resolve_actor(None)
    assert error.value.status_code == 401
