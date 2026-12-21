import pytest
from fastapi import Depends
from fastapi.testclient import TestClient

TEST_TOKEN = "test-token-0123456789abcdef0123456789"  # synthetic, test-only  # noqa: S105


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    monkeypatch.setenv("ANALYTICS_SERVICE_TOKEN", TEST_TOKEN)
    from analytics.main import create_app, require_service_token
    from analytics.settings import get_settings

    get_settings.cache_clear()
    app = create_app()

    @app.get("/_protected", dependencies=[Depends(require_service_token)])
    def protected() -> dict[str, str]:
        return {"ok": "yes"}

    return TestClient(app)


def test_live(client: TestClient) -> None:
    response = client.get("/health/live")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_protected_rejects_missing_token(client: TestClient) -> None:
    assert client.get("/_protected").status_code == 401


def test_protected_rejects_wrong_token(client: TestClient) -> None:
    assert client.get("/_protected", headers={"X-Service-Token": "wrong"}).status_code == 401


def test_protected_accepts_valid_token(client: TestClient) -> None:
    assert client.get("/_protected", headers={"X-Service-Token": TEST_TOKEN}).status_code == 200
