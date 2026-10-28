from unittest.mock import patch

import pytest
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import InterfaceError, OperationalError, connection
from django.urls import resolve
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db
User = get_user_model()


@pytest.mark.parametrize("session", [False, True])
def test_health_contract_with_and_without_real_session(session):
    client = APIClient(enforce_csrf_checks=True)
    if session:
        User.objects.create_user("sesion@example.test", "ficticia")
        assert client.login(email="SESION@example.test", password="ficticia")
    before = User.objects.count()
    response = client.get("/api/health/")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert response["Content-Type"] == "application/json"
    for method in ["post", "put", "patch", "delete"]:
        response = getattr(client, method)("/api/health/", {}, format="json")
        assert response.status_code == 405
    assert User.objects.count() == before


@pytest.mark.parametrize("error", [OperationalError, InterfaceError])
def test_health_database_failure_is_minimal(error):
    with patch.object(connection, "cursor", side_effect=error("detalle privado")):
        response = APIClient().get("/api/health/")
    assert response.status_code == 503
    assert response.json() == {"status": "unavailable"}
    assert b"detalle" not in response.content


@pytest.mark.urls("config.tests.urls")
def test_default_policy_and_csrf_with_real_session():
    client = APIClient(enforce_csrf_checks=True)
    assert client.get("/protected/").status_code == 403
    assert client.post("/protected/", {}).status_code == 403
    User.objects.create_user("csrf@example.test", "ficticia")
    assert client.login(email="CSRF@example.test", password="ficticia")
    assert client.get("/protected/").json() == {"authenticated": True}
    assert client.post("/protected/", {}).status_code == 403
    token = client.cookies["csrftoken"].value
    assert client.post("/protected/", {}, HTTP_X_CSRFTOKEN=token).status_code == 200
    assert settings.SESSION_ENGINE == "django.contrib.sessions.backends.db"
    assert settings.SESSION_COOKIE_HTTPONLY
    assert settings.SESSION_COOKIE_SAMESITE == "Lax"
    assert "django.middleware.csrf.CsrfViewMiddleware" in settings.MIDDLEWARE
    # client.login autentica internamente; no acredita CSRF de un login HTTP.


def test_only_technical_route_is_published():
    from django.urls import Resolver404

    assert resolve("/api/health/").url_name == "health"
    for path in [
        "/admin/",
        "/api/login/",
        "/api/users/",
        "/protected/",
        "/private/control",
    ]:
        with pytest.raises(Resolver404):
            resolve(path)
