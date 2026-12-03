import hashlib
import json
import os
import pwd
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Event

import pytest
from django.contrib.auth.base_user import AbstractBaseUser
from django.contrib.auth.models import Group, Permission
from django.core.files.base import ContentFile
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import OperationalError, close_old_connections
from django.utils import timezone

from apps.accounts import views
from apps.accounts.management.commands.manage_medlink_administrator import (
    AUTHORIZATIONS_VARIABLE,
)
from apps.accounts.models import AdministrativeEvent, User
from apps.accounts.roles import ADMINISTRATOR_GROUP, SUPPORT_GROUP
from apps.documents.models import Document
from apps.documents.storage import private_storage
from apps.sharing.models import DocumentAccess

from .test_access import client, login, register

pytestmark = pytest.mark.django_db
BASE = "/api/administration/"
Action = AdministrativeEvent.Action
Reason = AdministrativeEvent.Reason


@pytest.fixture(autouse=True)
def fast_passwords(settings):
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]


@pytest.fixture
def groups():
    return (
        Group.objects.get_or_create(name=ADMINISTRATOR_GROUP)[0],
        Group.objects.get_or_create(name=SUPPORT_GROUP)[0],
    )


@pytest.fixture
def administrator(groups):
    account = User.objects.create_user("admin-demo@example.test", "admin ficticio")
    account.groups.add(groups[0])
    return account


def authenticated(account, password):
    browser = client()
    assert login(browser, account.email, password).status_code == 204
    return browser


@pytest.fixture
def admin(administrator):
    return authenticated(administrator, "admin ficticio")


@pytest.fixture
def target():
    return User.objects.create_user("target-demo@example.test", "target ficticio")


def headers(actor):
    return {"HTTP_X_ADMINISTRATION_ACCOUNT": str(actor.pk)}


def write(browser, actor, path, body):
    token = browser.get("/api/auth/csrf/").json()["csrf_token"]
    return browser.post(
        BASE + path,
        body,
        format="json",
        HTTP_X_CSRFTOKEN=token,
        **headers(actor),
    )


def command(
    action=Action.SUSPEND, reason=Reason.SECURITY_REVIEW, revision="0", **extra
):
    return {
        "action": action,
        "reason": reason,
        "revision": revision,
        "request_id": str(uuid.uuid4()),
        **extra,
    }


def read(browser, actor, path):
    response = browser.get(BASE + path, **headers(actor))
    assert response["Cache-Control"] == "no-store"
    return response


def detail(browser, actor, target):
    result = read(browser, actor, f"accounts/{target.pk}/")
    assert result.status_code == 200, result.json()
    return result.json()


def change(browser, actor, target, body=None):
    return write(browser, actor, f"accounts/{target.pk}/actions/", body or command())


@pytest.mark.parametrize("kind", ["guest", "user", "support", "staff", "superuser"])
def test_only_explicit_administrators_can_enter(kind, groups, target):
    actor = User.objects.create_user(
        "visitante@example.test",
        "visitante ficticio",
        is_staff=kind in {"staff", "superuser"},
        is_superuser=kind == "superuser",
    )
    if kind == "support":
        actor.groups.add(groups[1])
    browser = (
        client() if kind == "guest" else authenticated(actor, "visitante ficticio")
    )
    if kind != "guest":
        assert "can_administer" not in browser.get("/api/auth/me/").json()

    for path in ("accounts/", f"accounts/{target.pk}/", "staff/", "audit/"):
        result = read(browser, actor, path)
        assert result.status_code == 403
        assert result.json()["code"] == (
            "session_required" if kind == "guest" else "administration_required"
        )
    assert change(browser, actor, target).status_code == 403
    assert not AdministrativeEvent.objects.exists()


def test_directory_search_and_csrf(admin, administrator, target):
    assert admin.get("/api/auth/me/").json()["can_administer"] is True
    assert admin.get(BASE + "accounts/").status_code == 400
    assert read(admin, target, "accounts/").json()["code"] == "account_changed"
    assert (
        admin.post(
            BASE + "accounts/search/", {"query": "target"}, **headers(administrator)
        ).json()["code"]
        == "csrf_failed"
    )
    for query in ("TARGET-DEMO", str(target.pk)):
        result = write(admin, administrator, "accounts/search/", {"query": query})
        assert result.status_code == 200, result.json()
        assert result.json()["items"] == [
            {
                "id": str(target.pk),
                "email": target.email,
                "role": "user",
                "status": "active",
            }
        ]
    for bad in ({"query": "9" * 21}, {"query": "target", "unexpected": True}):
        assert write(admin, administrator, "accounts/search/", bad).status_code == 400
    assert read(admin, administrator, "accounts/?page=1&page=2").status_code == 400
    User.objects.bulk_create(
        [User(email=f"cuenta-ficticia-{i}@example.test") for i in range(25)]
    )
    first = read(admin, administrator, "accounts/?page=1").json()
    second = read(admin, administrator, "accounts/?page=2").json()
    assert (
        first["pages"] == 2 and len(first["items"]) == 25 and len(second["items"]) == 2
    )
    assert {row["id"] for row in first["items"]}.isdisjoint(
        row["id"] for row in second["items"]
    )
    assert read(admin, administrator, "accounts/99999999/").status_code == 404
    assert not AdministrativeEvent.objects.exists()


def test_suspension_sessions_fallback_and_reactivation(
    admin, administrator, target, settings
):
    first = authenticated(target, "target ficticio")
    untouched = authenticated(target, "target ficticio")
    old_cookie = untouched.cookies["sessionid"].value
    assert target.get_session_auth_hash() == AbstractBaseUser._get_session_auth_hash(
        target
    )

    transition = change(admin, administrator, target)
    assert transition.status_code == 200, transition.json()
    assert first.get("/api/auth/me/").status_code == 403
    assert login(client(), target.email, "target ficticio").status_code == 400
    target.refresh_from_db()
    assert not target.is_active and target.session_generation == 1
    assert detail(admin, administrator, target)["status"] == "suspended"

    reactivated = change(
        admin,
        administrator,
        target,
        command(
            Action.REACTIVATE,
            Reason.INCIDENT_RESOLVED,
            transition.json()["event"]["id"],
        ),
    )
    assert reactivated.status_code == 200, reactivated.json()
    assert untouched.cookies["sessionid"].value == old_cookie
    fallback_key = settings.SECRET_KEY
    settings.SECRET_KEY = "nueva-clave-ficticia-de-sesión"
    settings.SECRET_KEY_FALLBACKS = [fallback_key]
    assert untouched.get("/api/auth/me/").status_code == 403

    active = authenticated(target, "target ficticio")
    settings.SECRET_KEY = "otra-clave-ficticia-rotada"
    settings.SECRET_KEY_FALLBACKS = ["nueva-clave-ficticia-de-sesión"]
    assert active.get("/api/auth/me/").status_code == 200
    target.refresh_from_db()
    assert target.is_active and target.session_generation == 1


def test_legacy_inactive_and_django_privileges_are_protected(
    admin, administrator, target
):
    administrative_state = detail(admin, administrator, administrator)
    assert administrative_state["actions"] == []
    assert (
        change(admin, administrator, administrator).json()["code"]
        == "action_unavailable"
    )

    target.user_permissions.add(Permission.objects.first())
    assert detail(admin, administrator, target)["actions"] == []
    assert change(admin, administrator, target).json()["code"] == "action_unavailable"
    target.user_permissions.clear()
    target.is_active = False
    target.save(update_fields=["is_active"])
    assert detail(admin, administrator, target)["status"] == "inactive"
    assert (
        change(
            admin,
            administrator,
            target,
            command(Action.REACTIVATE, Reason.INCIDENT_RESOLVED),
        ).json()["code"]
        == "action_unavailable"
    )
    assert not AdministrativeEvent.objects.exists()


def test_staff_grant_revoke_and_audit_reconciliation(
    admin, administrator, target, groups
):
    new_grant = command(Action.GRANT_SUPPORT, Reason.STAFF_CHANGE)
    response = change(admin, administrator, target, new_grant)
    assert response.status_code == 200, response.json()
    event = response.json()["event"]
    assert target.groups.filter(pk=groups[1].pk).exists()
    assert read(admin, administrator, "staff/").json()["items"][-1]["role"] == "support"

    assert (
        change(
            admin,
            administrator,
            target,
            command(Action.REVOKE_SUPPORT, Reason.STAFF_CHANGE, event["id"]),
        ).status_code
        == 200
    )
    assert not target.groups.filter(pk=groups[1].pk).exists()
    assert change(admin, administrator, target, new_grant).json() == {
        "event": event,
        "replayed": True,
    }
    forbidden_reuse = change(
        admin,
        administrator,
        target,
        {
            **new_grant,
            "revision": "1",
        },
    )
    assert forbidden_reuse.json()["code"] == "confirmation_conflict"
    path = "audit/?request_id=" + new_grant["request_id"]
    assert read(admin, administrator, path).json() == {"event": event}
    other = User.objects.create_user("otro-admin@example.test", "otro")
    other.groups.add(groups[0])
    assert read(authenticated(other, "otro"), other, path).json() == {"event": None}
    assert AdministrativeEvent.objects.count() == 2
    administrator.groups.remove(groups[0])
    assert read(admin, administrator, path).json()["code"] == "administration_required"


def test_audit_rollback_and_revision_independent_of_clock(
    admin, administrator, target, monkeypatch
):
    original_create = AdministrativeEvent.objects.create

    def fail_audit(**fields):
        raise OperationalError("fallo ficticio")

    monkeypatch.setattr(AdministrativeEvent.objects, "create", fail_audit)
    assert change(admin, administrator, target).status_code == 503
    target.refresh_from_db()
    assert target.is_active and target.session_generation == 0

    now = timezone.now()
    monkeypatch.setattr(
        AdministrativeEvent.objects,
        "create",
        lambda **fields: original_create(occurred_at=now, **fields),
    )
    first = change(admin, administrator, target).json()["event"]
    monkeypatch.setattr(
        AdministrativeEvent.objects,
        "create",
        lambda **fields: original_create(occurred_at=now - timedelta(days=1), **fields),
    )
    later = change(
        admin,
        administrator,
        target,
        command(Action.REACTIVATE, Reason.INCIDENT_RESOLVED, first["id"]),
    ).json()["event"]

    assert detail(admin, administrator, target)["revision"] == later["id"]
    assert read(admin, administrator, "audit/").json()["items"][0]["id"] == first["id"]
    stale = change(admin, administrator, target, command(revision=first["id"]))
    assert stale.json()["code"] == "account_revision_changed"
    assert AdministrativeEvent.objects.count() == 2


def test_command_requires_controlled_authorization_and_protects_last_admin(
    groups, monkeypatch, target
):
    operator = pwd.getpwuid(os.getuid()).pw_name
    public = client()
    assert register(public, "pretendido-admin@example.test").status_code == 201
    pre_registered = User.objects.get(email="pretendido-admin@example.test")
    monkeypatch.setenv(
        AUTHORIZATIONS_VARIABLE,
        json.dumps(
            {
                "fixture-prerregistro": {
                    "operator": operator,
                    "operation": "grant",
                    "account_id": pre_registered.pk,
                },
                "fixture-alta": {
                    "operator": operator,
                    "operation": "grant",
                    "account_id": target.pk,
                    "control": "controlled_enrollment",
                },
                "fixture-retiro": {
                    "operator": operator,
                    "operation": "revoke",
                    "account_id": target.pk,
                },
            }
        ),
    )
    for account, reference in (
        (pre_registered, "fixture-prerregistro"),
        (pre_registered, "fixture-alta"),
        (target, "fixture-desconocida"),
    ):
        with pytest.raises(CommandError, match="No hay autorización"):
            call_command(
                "manage_medlink_administrator", "grant", str(account.pk), reference
            )
    call_command(
        "manage_medlink_administrator", "grant", str(target.pk), "fixture-alta"
    )
    assert target.groups.filter(pk=groups[0].pk).exists()
    with pytest.raises(CommandError, match="último|Habilita antes"):
        call_command(
            "manage_medlink_administrator", "revoke", str(target.pk), "fixture-retiro"
        )
    event = AdministrativeEvent.objects.get()
    assert (
        event.origin == "operator" and event.authorization_reference == "fixture-alta"
    )
    with pytest.raises(CommandError, match="ya se utilizó"):
        call_command(
            "manage_medlink_administrator", "grant", str(target.pk), "fixture-alta"
        )


def test_shared_original_is_preserved_and_revocations_survive(
    admin, administrator, target, settings, tmp_path
):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    recipient = User.objects.create_user(
        "destinatario@example.test", "destino ficticio"
    )
    viewer = authenticated(recipient, "destino ficticio")
    now = timezone.now()
    documents = []
    for state in ("granted", "revoked"):
        raw = b"original ficticio de prueba " + state.encode()
        key = private_storage().save(f"ficticio/{state}.pdf", ContentFile(raw))
        doc = Document.objects.create(
            owner=target,
            state="saved",
            digest=hashlib.sha256(raw).hexdigest(),
            title="Documento ficticio",
            category="otro",
            original_name="ficticio.pdf",
            format="PDF",
            size=len(raw),
            storage_key=key,
            uploaded_at=now,
        )
        permission = DocumentAccess.objects.create(
            document=doc,
            recipient=recipient,
            state=state,
            owner_reference={},
            recipient_reference={},
            granted_at=now,
            updated_at=now,
            revoked_at=now if state == "revoked" else None,
        )
        documents.append((key, permission.pk, state, raw))

    active_access = f"/api/sharing/received/{documents[0][1]}/download/"
    revoked_access = f"/api/sharing/received/{documents[1][1]}/download/"
    assert b"".join(viewer.get(active_access).streaming_content) == documents[0][3]
    assert admin.get(active_access).status_code == 404
    suspended = change(admin, administrator, target).json()["event"]
    assert viewer.get(active_access).status_code == 404
    assert viewer.get("/api/sharing/received/").json()["count"] == 0
    assert (
        change(
            admin,
            administrator,
            target,
            command(Action.REACTIVATE, Reason.INCIDENT_RESOLVED, suspended["id"]),
        ).status_code
        == 200
    )
    assert b"".join(viewer.get(active_access).streaming_content) == documents[0][3]
    assert viewer.get(revoked_access).status_code == 404
    for key, access_id, state, raw in documents:
        assert DocumentAccess.objects.get(pk=access_id).state == state
        with private_storage().open(key) as preserved:
            assert preserved.read() == raw


@pytest.mark.django_db(transaction=True)
def test_concurrent_login_cannot_reissue_session_from_before_suspension(
    admin, administrator, target, monkeypatch
):
    verified = Event()
    resume = Event()
    normal_authentication = views.authenticate

    def delayed_authentication(*args, **kwargs):
        account = normal_authentication(*args, **kwargs)
        if kwargs.get("email") == target.email:
            verified.set()
            assert resume.wait(10)
        return account

    monkeypatch.setattr(views, "authenticate", delayed_authentication)

    def delayed_login():
        try:
            browser = client()
            response = login(browser, target.email, "target ficticio")
            assert response.status_code == 400
            return browser.get("/api/auth/me/").status_code
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=1) as pool:
        pending = pool.submit(delayed_login)
        try:
            assert verified.wait(10)
            suspended = change(admin, administrator, target).json()["event"]
            assert (
                change(
                    admin,
                    administrator,
                    target,
                    command(
                        Action.REACTIVATE, Reason.INCIDENT_RESOLVED, suspended["id"]
                    ),
                ).status_code
                == 200
            )
        finally:
            resume.set()
        assert pending.result(timeout=10) == 403


@pytest.mark.django_db(transaction=True)
def test_concurrent_confirmations_apply_one_event(administrator, target):
    payloads = [command(), command()]

    def apply(payload):
        try:
            browser = authenticated(administrator, "admin ficticio")
            response = change(browser, administrator, target, payload)
            return response.status_code
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(apply, payloads)) == [200, 409]
    assert AdministrativeEvent.objects.count() == 1
    target.refresh_from_db()
    assert target.session_generation == 1 and not target.is_active
