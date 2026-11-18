import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError, close_old_connections, connection, transaction
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.profiles.discovery import read_visible_profile, save_username, search_profiles
from apps.profiles.models import AVATARS, Profile, StepRevision
from apps.profiles.serializers import AvatarSerializer
from apps.profiles.services import (
    VersionConflict,
    read_profile,
    read_visibility_preview,
    save_avatar,
    save_profession,
    save_step,
)

from .test_profile import login_client

pytestmark = pytest.mark.django_db


@pytest.fixture
def owner():
    return get_user_model().objects.create_user(
        "avatar@example.test", "clave ficticia segura 74"
    )


def save(owner, avatar="doctor_woman", version=0, operation=None):
    return save_avatar(owner, version, operation or uuid.uuid4(), {"avatar": avatar})


def body(avatar="man", **changes):
    return (
        dict(version=0, operation_id=str(uuid.uuid4()), data={"avatar": avatar})
        | changes
    )


def test_read_default_without_initializing(owner):
    assert read_profile(owner)["avatar"] == {
        "data": {"avatar": "default"},
        "version": 0,
        "operation_id": None,
        "updated_at": None,
        "source": None,
    }
    assert not Profile.objects.exists() and not StepRevision.objects.exists()


@pytest.mark.parametrize("avatar", AVATARS)
@pytest.mark.parametrize("status", ["pending", "in_progress", "omitted", "completed"])
def test_catalog_preserves_journey_profession_and_health(owner, avatar, status):
    save_profession(owner, 0, uuid.uuid4(), {"profession": "Profesión ficticia"})
    save_step(owner, "blood", 0, uuid.uuid4(), {"state": "provided", "value": "A+"})
    Profile.objects.filter(owner=owner).update(status=status)
    before = read_profile(owner)
    result = save(owner, avatar)
    assert result["avatar"]["data"] == {"avatar": avatar}
    assert result["avatar"]["version"] == 1
    assert result["avatar"]["source"] == "self_declared"
    assert result["avatar"]["updated_at"]
    for field in ("journey", "profession", "steps", "offered_at", "offer_operation_id"):
        assert result[field] == before[field]
    assert result == read_profile(owner)
    reset = save(owner, "default", 1)
    assert reset["avatar"]["data"]["avatar"] == "default"


@pytest.mark.parametrize(
    "avatar", ["", " man", "MAN", "doctor", "https://test", None, 1, True, [], {}]
)
def test_strict_catalog_in_api_and_service_without_writes(owner, avatar):
    assert not AvatarSerializer(data=body(avatar)).is_valid()
    with pytest.raises(ValidationError):
        save(owner, avatar)
    assert not Profile.objects.exists() and not StepRevision.objects.exists()


@pytest.mark.parametrize("version", [True, False, "0", 0.0, -1, None])
def test_strict_integer_version(version):
    assert not AvatarSerializer(data=body(version=version)).is_valid()


def test_rejects_extended_missing_or_malformed_commands():
    for command in [
        {},
        body(owner=99),
        body(operation_id="invalid"),
        body(data={}),
        body(data={"avatar": "man", "owner": 99}),
        body(data=None),
    ]:
        assert not AvatarSerializer(data=command).is_valid()


def test_idempotence_independent_versions_and_conflict(owner):
    operation = uuid.uuid4()
    first = save(owner, operation=operation)
    assert save(owner, operation=operation) == first
    for avatar, version, op in [
        ("man", 0, operation),
        ("doctor_woman", 1, operation),
        ("woman", 0, uuid.uuid4()),
    ]:
        with pytest.raises(VersionConflict):
            save(owner, avatar, version, op)
    other = save_profession(owner, 0, uuid.uuid4(), {"profession": "Otra ficticia"})
    assert other["avatar"] == first["avatar"]
    assert save(owner, operation=operation)["avatar"] == first["avatar"]
    second = save(owner, "man", 1)
    assert second["profession"] == other["profession"]
    with pytest.raises(VersionConflict):
        save(owner, operation=operation)
    assert read_profile(owner) == second


@pytest.mark.parametrize("existing", [False, True])
@pytest.mark.parametrize("model", [Profile, StepRevision])
def test_failure_rolls_back_initialization_value_and_revision(owner, existing, model):
    if existing:
        save(owner)
    before = read_profile(owner)
    with patch.object(model, "save", side_effect=RuntimeError("fallo ficticio")):
        with pytest.raises(RuntimeError):
            save(owner, "woman", int(existing))
    assert read_profile(owner) == before


def test_database_catalog_and_questionnaire_constraint(owner):
    save(owner)
    for values in [{"avatar": "invalid"}, {"last_saved_step": "avatar"}]:
        with pytest.raises(IntegrityError), transaction.atomic():
            Profile.objects.filter(owner=owner).update(**values)
    with pytest.raises(ValueError):
        save_step(owner, "avatar", 1, uuid.uuid4(), {"avatar": "man"})


def test_api_session_csrf_isolation_and_private_projection(owner):
    command = body()
    route = "/api/profile/avatar/"
    assert (
        APIClient(enforce_csrf_checks=True)
        .post(route, command, format="json")
        .status_code
        == 403
    )
    client, csrf = login_client(owner)
    assert client.post(route, command, format="json").status_code == 403
    assert not Profile.objects.exists()
    result = client.post(route, command, format="json", HTTP_X_CSRFTOKEN=csrf)
    assert result.status_code == 200 and result["Cache-Control"] == "no-store"
    assert client.get("/api/profile/").json() == result.json()
    for invalid in [body(owner=999), body(data={"avatar": "woman", "owner": 999})]:
        rejected = client.post(route, invalid, format="json", HTTP_X_CSRFTOKEN=csrf)
        assert rejected.status_code == 400 and rejected["Cache-Control"] == "no-store"
    assert (
        client.post(
            "/api/profile/steps/avatar/", command, format="json", HTTP_X_CSRFTOKEN=csrf
        ).status_code
        == 404
    )
    assert (
        client.post(route, body(), format="json", HTTP_X_CSRFTOKEN=csrf).status_code
        == 409
    )
    second = get_user_model().objects.create_user(
        "otro-avatar@example.test", "clave ficticia segura 74"
    )
    other, token = login_client(second)
    assert other.get("/api/profile/").json()["avatar"]["data"]["avatar"] == "default"
    assert (
        other.post(
            route, body("woman"), format="json", HTTP_X_CSRFTOKEN=token
        ).status_code
        == 200
    )
    assert client.get("/api/profile/").json() == result.json()
    save_username(owner, 0, uuid.uuid4(), "avatar_ficticio")
    assert "avatar" not in read_visible_profile(second, "avatar_ficticio")
    assert "avatar" not in read_visibility_preview(owner)
    found = search_profiles(second, "username", "avatar_ficticio", 1)
    assert set(found["results"][0]) == {"username", "display_name", "profession"}
    assert (
        client.post(
            "/api/auth/logout/", {}, format="json", HTTP_X_CSRFTOKEN=csrf
        ).status_code
        == 204
    )
    assert client.get("/api/profile/").status_code == 403


@pytest.mark.django_db(transaction=True)
def test_concurrent_avatar_writes_accept_only_one_version(owner):
    barrier = Barrier(2)

    def write(avatar):
        close_old_connections()
        try:
            barrier.wait(timeout=10)
            try:
                save(owner, avatar)
                return "saved"
            except VersionConflict:
                return "conflict"
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(write, ["man", "woman"])) == ["conflict", "saved"]
    assert read_profile(owner)["avatar"]["version"] == 1
    assert StepRevision.objects.filter(owner=owner, step="avatar").count() == 1
