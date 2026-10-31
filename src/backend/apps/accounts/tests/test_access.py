from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from unittest.mock import patch

import pytest
from django.contrib.sessions.models import Session
from django.core.management import call_command
from django.db import OperationalError, close_old_connections, connection
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import AccessQuota, User
from apps.accounts.services import QuotaExceeded, clean_expired_quotas, reserve_attempt

pytestmark = pytest.mark.django_db
PASSWORD = "  árbol ficticio de prueba 47  "


def client():
    return APIClient(enforce_csrf_checks=True)


def post(c, route, data=None, **extra):
    token = c.get("/api/auth/csrf/").json()["csrf_token"]
    return c.post(
        f"/api/auth/{route}/",
        data or {},
        format="json",
        HTTP_X_CSRFTOKEN=token,
        **extra,
    )


def register(c, email="persona@example.test", password=PASSWORD, **extra):
    return post(
        c,
        "register",
        {
            "email": email,
            "password": password,
            "password_confirmation": password,
            **extra,
        },
    )


def login(c, email="persona@example.test", password=PASSWORD):
    return post(c, "login", {"email": email, "password": password})


def test_registration_persists_ordinary_account_and_requires_explicit_login():
    c = client()
    assert register(c, "  Persona+alias@EXAMPLE.test  ").status_code == 201
    user = User.objects.get()
    assert user.email == "persona+alias@example.test"
    assert user.is_active and not user.is_staff and not user.is_superuser
    assert not user.groups.exists() and not user.user_permissions.exists()
    assert user.check_password(PASSWORD)
    assert c.get("/api/auth/session/").json() == {"authenticated": False}
    assert c.get("/api/auth/me/").status_code == 403
    assert login(c, " PERSONA+alias@example.test ").status_code == 204
    response = c.get("/api/auth/me/")
    assert response.json() == {"id": user.pk, "email": user.email}
    assert response["Cache-Control"] == "no-store"


@pytest.mark.parametrize(
    "field",
    ["id", "is_active", "is_staff", "is_superuser", "groups", "user_permissions"],
)
def test_unknown_fields_cannot_assign_identity_or_privileges(field):
    c = client()
    assert register(c, **{field: "true"}).status_code == 400
    assert not User.objects.exists() and not AccessQuota.objects.exists()


@pytest.mark.parametrize(
    "changes",
    [
        {"email": ""},
        {"email": "inválido"},
        {"password": "corta"},
        {"password": "1" * 12},
        {"password": "passwordpassword"},
        {"password": "x" * 129},
        {"password_confirmation": "otra"},
        {"password": "persona@example.test"},
    ],
)
def test_registration_validation(changes):
    data = {
        "email": "persona@example.test",
        "password": PASSWORD,
        "password_confirmation": PASSWORD,
    }
    data.update(changes)
    response = post(client(), "register", data)
    assert response.status_code == 400
    assert response.json()["code"] == "validation_error"
    assert not User.objects.exists()


def test_duplicate_and_authenticated_conflict():
    c = client()
    assert register(c).status_code == 201
    assert register(c, "PERSONA@example.test").status_code == 409
    assert login(c).status_code == 204
    assert register(c, "otra@example.test").json()["code"] == "already_authenticated"
    assert login(c).status_code == 409
    assert User.objects.count() == 1


@pytest.mark.parametrize("kind", ["missing", "wrong", "inactive"])
def test_uniform_credentials_rejection(kind):
    if kind != "missing":
        User.objects.create_user(
            "persona@example.test", PASSWORD, is_active=kind != "inactive"
        )
    response = login(client(), password="errónea" if kind == "wrong" else PASSWORD)
    assert response.status_code == 400
    assert response.json() == {
        "code": "invalid_credentials",
        "message": "El correo o la contraseña no son válidos.",
    }


def test_internal_short_password_still_authenticates():
    User.objects.create_user("persona@example.test", "corta")
    assert login(client(), password="corta").status_code == 204


@pytest.mark.parametrize("route", ["register", "login", "logout"])
@pytest.mark.parametrize("token", [None, "incorrecto"])
def test_anonymous_csrf_and_get_never_mutate(route, token):
    c = client()
    data = {
        "email": "persona@example.test",
        "password": PASSWORD,
        "password_confirmation": PASSWORD,
    }
    extra = {"HTTP_X_CSRFTOKEN": token} if token else {}
    response = c.post(f"/api/auth/{route}/", data, format="json", **extra)
    assert response.status_code == 403
    assert response.json()["code"] == "csrf_failed"
    assert response["Cache-Control"] == "no-store"
    assert c.get(f"/api/auth/{route}/").status_code == 405
    assert not User.objects.exists() and not AccessQuota.objects.exists()
    assert not Session.objects.exists()


def test_session_rotation_absolute_expiration_reload_and_logout_isolation():
    user = User.objects.create_user("persona@example.test", PASSWORD)
    a, b = client(), client()
    # Sesión anónima previa que el ingreso debe rotar.
    session = a.session
    session["ficticio"] = True
    session.save()
    a.cookies["sessionid"] = session.session_key
    old = session.session_key
    start = timezone.now()
    assert login(a).status_code == 204
    assert a.cookies["sessionid"].value != old
    assert not Session.objects.filter(session_key=old).exists()
    cookie = a.cookies["sessionid"]
    assert cookie["httponly"] and cookie["samesite"] == "Lax" and not cookie["secure"]
    assert 43190 <= int(cookie["max-age"]) <= 43200
    row = Session.objects.get(session_key=cookie.value)
    expiry = row.expire_date
    assert start + timedelta(hours=12) <= expiry <= timezone.now() + timedelta(hours=12)
    reopened = client()
    reopened.cookies["sessionid"] = cookie.value
    assert reopened.get("/api/auth/me/").json()["id"] == user.pk
    row.refresh_from_db()
    assert row.expire_date == expiry
    assert login(b).status_code == 204
    # CSRF inválido no cierra una sesión autenticada.
    assert a.post("/api/auth/logout/", {}, format="json").status_code == 403
    assert a.get("/api/auth/session/").json()["authenticated"]
    assert post(a, "logout").status_code == 204
    assert post(a, "logout").status_code == 204
    assert reopened.get("/api/auth/me/").status_code == 403
    assert b.get("/api/auth/me/").json()["id"] == user.pk


def test_inactive_expired_and_two_accounts():
    a, b = client(), client()
    first = User.objects.create_user("persona@example.test", PASSWORD)
    second = User.objects.create_user("segunda@example.test", PASSWORD)
    assert login(a).status_code == 204
    assert login(b, second.email).status_code == 204
    assert a.get("/api/auth/me/?id=" + str(second.pk)).json()["id"] == first.pk
    assert b.get("/api/auth/me/").json()["id"] == second.pk
    first.is_active = False
    first.save()
    assert a.get("/api/auth/session/").json() == {"authenticated": False}
    assert a.get("/api/auth/me/").status_code == 403
    Session.objects.filter(session_key=b.cookies["sessionid"].value).update(
        expire_date=timezone.now() - timedelta(seconds=1)
    )
    assert b.get("/api/auth/me/").status_code == 403


def test_registration_quota_counts_policy_failure_and_reuses_expired_rows():
    c = client()
    for _ in range(5):
        assert register(c, password="corta").status_code == 400
    response = register(c)
    assert response.status_code == 429
    assert 1 <= int(response["Retry-After"]) <= 3600
    quota = AccessQuota.objects.get()
    assert quota.count == 5 and len(quota.origin) == 64
    AccessQuota.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
    assert register(c).status_code == 201
    quota.refresh_from_db()
    assert quota.count == 1
    assert AccessQuota.objects.count() == 1


def test_login_pair_and_ip_limits_and_forwarded_headers_ignored():
    c = client()
    for _ in range(5):
        assert login(c, "inexistente@example.test").status_code == 400
    token = c.get("/api/auth/csrf/").json()["csrf_token"]
    response = c.post(
        "/api/auth/login/",
        {"email": "INEXISTENTE@example.test", "password": PASSWORD},
        format="json",
        HTTP_X_CSRFTOKEN=token,
        HTTP_X_FORWARDED_FOR="203.0.113.99",
        HTTP_X_REAL_IP="203.0.113.99",
    )
    assert response.status_code == 429
    assert sorted(AccessQuota.objects.values_list("count", flat=True)) == [5, 5]
    for i in range(25):
        assert login(c, f"ausente{i}@example.test").status_code == 400
    assert login(c, "otro@example.test").status_code == 429
    assert AccessQuota.objects.get(scope="login_ip").count == 30
    # No se crea siquiera la segunda cuota cuando la IP impide la operación.
    assert AccessQuota.objects.filter(scope="login_email_ip").count() == 26
    AccessQuota.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
    assert login(c).status_code == 400


@pytest.mark.parametrize(
    "route", ["csrf", "session", "me", "register", "login", "logout"]
)
def test_database_failure_is_unavailable_without_effects(route):
    c = client()
    token = c.get("/api/auth/csrf/").json()["csrf_token"]
    with patch.object(
        connection, "cursor", side_effect=OperationalError("detalle privado")
    ):
        response = (
            c.get(f"/api/auth/{route}/")
            if route in ["csrf", "session", "me"]
            else c.post(
                f"/api/auth/{route}/", {}, format="json", HTTP_X_CSRFTOKEN=token
            )
        )
    assert response.status_code == 503
    assert response.json()["code"] == "unavailable"
    assert b"detalle" not in response.content
    assert not User.objects.exists() and not AccessQuota.objects.exists()


def test_quota_database_failure_never_creates_account():
    with patch("apps.accounts.views.reserve_attempt", side_effect=OperationalError()):
        assert register(client()).status_code == 503
    assert not User.objects.exists()


def test_cleanup_is_bounded_and_only_expired():
    User.objects.create_user("persona@example.test", PASSWORD)
    reserve_attempt("register", "", "127.0.0.1")
    AccessQuota.objects.create(
        scope="register_ip",
        origin="ficticio",
        count=5,
        expires_at=timezone.now() - timedelta(seconds=1),
    )
    call_command("clean_access_quotas")
    assert AccessQuota.objects.count() == 1 and User.objects.count() == 1
    assert clean_expired_quotas() == 0


def run_parallel(function, count):
    def isolated(i):
        close_old_connections()
        try:
            return function(i)
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=count) as pool:
        return list(pool.map(isolated, range(count)))


@pytest.mark.django_db(transaction=True)
def test_registration_concurrency_preserves_one_account():
    def attempt(i):
        c = client()
        return post(
            c,
            "register",
            {
                "email": "CONCURRENTE@example.test"
                if i % 2
                else "concurrente@example.test",
                "password": PASSWORD,
                "password_confirmation": PASSWORD,
            },
            REMOTE_ADDR=f"192.0.2.{i}",
        ).status_code

    results = run_parallel(attempt, 4)
    assert sorted(results) == [201, 409, 409, 409]
    assert User.objects.count() == 1


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("same_email,maximum", [(True, 5), (False, 30)])
def test_quota_atomicity_under_concurrency(same_email, maximum):
    def attempt(i):
        try:
            reserve_attempt(
                "login",
                "misma@example.test" if same_email else f"ausente{i}@example.test",
                "192.0.2.1",
            )
            return True
        except QuotaExceeded:
            return False

    assert sum(run_parallel(attempt, maximum + 5)) == maximum
    assert AccessQuota.objects.get(scope="login_ip").count == maximum
    assert (
        sum(
            AccessQuota.objects.filter(scope="login_email_ip").values_list(
                "count", flat=True
            )
        )
        == maximum
    )


def test_login_unknown_fields_and_success_consume_only_valid_attempts():
    c = client()
    User.objects.create_user("persona@example.test", PASSWORD)
    assert (
        post(
            c, "login", {"email": "persona@example.test", "password": PASSWORD, "id": 1}
        ).status_code
        == 400
    )
    assert not AccessQuota.objects.exists()
    assert login(c).status_code == 204
    assert sorted(AccessQuota.objects.values_list("count", flat=True)) == [1, 1]
    assert "Set-Cookie" not in c.get("/api/auth/me/").headers


def test_migration_reapplication_preserves_accounts():
    user = User.objects.create_user("persistencia003@example.test", PASSWORD)
    before = (user.pk, user.email, user.password)
    call_command("migrate", interactive=False, verbosity=0)
    call_command("migrate", check_unapplied=True, verbosity=0)
    user.refresh_from_db()
    assert (user.pk, user.email, user.password) == before
