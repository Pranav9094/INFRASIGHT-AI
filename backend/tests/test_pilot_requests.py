import hashlib
import hmac
import importlib
from uuid import UUID

import pytest
from fastapi.testclient import TestClient


api_module = importlib.import_module("backend.app")
client = TestClient(api_module.app)
REQUEST_ID = UUID("00000000-0000-4000-8000-000000000501")
VALID_PAYLOAD = {
    "contact_name": "Sample Contact",
    "email": "contact@example.org",
    "organization_name": "Sample Campus",
    "organization_type": "campus",
    "estimated_road_km": 12.5,
    "message": "Interested in a pilot.",
}


@pytest.fixture
def restore_environment(monkeypatch):
    for key in ("SUPABASE_URL", "SUPABASE_ANON_KEY", "PILOT_RATE_LIMIT_SECRET"):
        monkeypatch.delenv(key, raising=False)


def test_pilot_request_validates_email_and_rejects_honeypot(restore_environment):
    invalid_email = client.post(
        "/api/pilot-requests",
        json={**VALID_PAYLOAD, "email": "not-an-email"},
    )
    spam = client.post(
        "/api/pilot-requests",
        json={**VALID_PAYLOAD, "website": "filled-by-bot"},
    )

    assert invalid_email.status_code == 422
    assert spam.status_code == 422


def test_pilot_request_fails_explicitly_when_not_configured(restore_environment):
    response = client.post("/api/pilot-requests", json=VALID_PAYLOAD)

    assert response.status_code == 503
    assert "not configured" in response.json()["detail"]


def test_pilot_request_sends_only_validated_fields_and_hashed_client_key(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://sample.supabase.co")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "sample-anon-key")
    monkeypatch.setenv("PILOT_RATE_LIMIT_SECRET", "test-only-hmac-secret")
    captured = {}

    class FakeResponse:
        status_code = 200

        def json(self):
            return str(REQUEST_ID)

        def raise_for_status(self):
            return None

    class FakeClient:
        def __init__(self, timeout):
            captured["timeout"] = timeout

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc_value, traceback):
            return None

        async def post(self, url, headers, json):
            captured["url"] = url
            captured["headers"] = headers
            captured["body"] = json
            return FakeResponse()

    monkeypatch.setattr(api_module.httpx, "AsyncClient", FakeClient)

    expected_hash = hmac.new(
        b"test-only-hmac-secret",
        b"testclient",
        hashlib.sha256,
    ).hexdigest()

    response = client.post("/api/pilot-requests", json=VALID_PAYLOAD)
    assert response.status_code == 201
    assert response.json() == {"id": str(REQUEST_ID)}
    assert captured["url"] == "https://sample.supabase.co/rest/v1/rpc/submit_pilot_request"
    assert captured["headers"]["apikey"] == "sample-anon-key"
    assert captured["body"]["p_key_hash"] == expected_hash
    assert "website" not in captured["body"]


def test_pilot_request_maps_database_rate_limit_to_http_429(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://sample.supabase.co")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "sample-anon-key")
    monkeypatch.setenv("PILOT_RATE_LIMIT_SECRET", "test-only-hmac-secret")

    class FakeResponse:
        status_code = 400

        def json(self):
            return {"code": "P0001", "message": "Rate limit exceeded."}

        def raise_for_status(self):
            raise AssertionError("Rate-limited responses should be handled before status validation.")

    class FakeClient:
        def __init__(self, timeout):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc_value, traceback):
            return None

        async def post(self, url, headers, json):
            return FakeResponse()

    monkeypatch.setattr(api_module.httpx, "AsyncClient", FakeClient)
    response = client.post("/api/pilot-requests", json=VALID_PAYLOAD)

    assert response.status_code == 429
    assert "Too many pilot requests" in response.json()["detail"]
