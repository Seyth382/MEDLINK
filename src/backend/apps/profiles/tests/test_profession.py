import uuid
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction

from apps.profiles.models import Profile, StepRevision
from apps.profiles.serializers import ProfessionSerializer
from apps.profiles.services import (
    VersionConflict,
    change_journey,
    offer_profile,
    read_profile,
    save_profession,
    save_step,
)

from .test_profile import login_client

pytestmark = pytest.mark.django_db


@pytest.fixture
def owner():
    return get_user_model().objects.create_user(
        "profesion@example.test", "clave ficticia segura 74"
    )


def save(owner, text, version=0, operation_id=None):
    serializer = ProfessionSerializer(data={"profession": text})
    serializer.is_valid(raise_exception=True)
    return save_profession(
        owner, version, operation_id or uuid.uuid4(), serializer.validated_data
    )


def test_absent_profession_read_does_not_initialize(owner):
    result = read_profile(owner)
    assert result["profession"] == {
        "data": {"profession": ""},
        "version": 0,
        "operation_id": None,
        "updated_at": None,
        "source": None,
    }
    assert not Profile.objects.exists()
    assert not StepRevision.objects.exists()


@pytest.mark.parametrize(
    "text", [" Médica ficticia 🌿 ", "ñ" * 100, "🌿" * 100, "", "   "]
)
def test_persists_trimmed_unicode_with_provenance(owner, text):
    before = read_profile(owner)
    result = save(owner, text)
    assert result["profession"]["data"] == {"profession": text.strip()}
    assert result["profession"]["version"] == 1
    assert result["profession"]["updated_at"]
    assert result["profession"]["source"] == "self_declared"
    assert result["journey"] == before["journey"]
    assert result["steps"] == before["steps"]
    assert result["offered_at"] is None
    assert result == read_profile(owner)


@pytest.mark.parametrize("text", ["x" * 101, None, 123, True, [], {}])
def test_rejects_invalid_profession_without_changes(owner, text):
    before = save(owner, "Profesión ficticia")
    serializer = ProfessionSerializer(data={"profession": text})
    assert not serializer.is_valid()
    assert read_profile(owner) == before


@pytest.mark.parametrize("status", ["pending", "in_progress", "omitted", "completed"])
def test_edits_and_removal_preserve_journey_offer_and_other_data(owner, status):
    offer_profile(owner, uuid.uuid4())
    if status != "pending":
        save_step(owner, "name", 0, uuid.uuid4(), {"display_name": "Titular ficticio"})
    if status in ["omitted", "completed"]:
        current = read_profile(owner)
        change_journey(
            owner,
            current["journey"]["version"],
            uuid.uuid4(),
            "omit" if status == "omitted" else "complete",
        )
    before = read_profile(owner)
    save(owner, "Profesión inicial ficticia")
    save(owner, "Profesión corregida ficticia", 1)
    result = save(owner, " ", 2)
    for field in ["journey", "steps", "offered_at", "offer_operation_id"]:
        assert result[field] == before[field]
    assert result["profession"]["data"]["profession"] == ""
    assert result["profession"]["version"] == 3


def test_profession_revision_conflicts_and_reconciliation(owner):
    operation = uuid.uuid4()
    first = save(owner, "Prueba", operation_id=operation)
    assert save(owner, " Prueba ", operation_id=operation) == first
    for text, version, op in [
        ("Otra", 0, operation),
        ("Prueba", 1, operation),
        ("Vieja", 0, uuid.uuid4()),
    ]:
        with pytest.raises(VersionConflict):
            save(owner, text, version, op)
        assert read_profile(owner) == first
    # Other sections have independent versions and do not invalidate this operation.
    save_step(owner, "birth", 0, uuid.uuid4(), {"birth_date": None})
    assert (
        save(owner, "Prueba", operation_id=operation)["profession"]
        == first["profession"]
    )
    later = save(owner, "Posterior", 1)
    assert later["profession"]["operation_id"] != str(operation)
    with pytest.raises(VersionConflict):
        save(owner, "Prueba", operation_id=operation)
    assert read_profile(owner) == later


@pytest.mark.parametrize("existing", [False, True])
@pytest.mark.parametrize("model", [Profile, StepRevision])
def test_failure_rolls_back_value_revision_and_initialization(owner, existing, model):
    if existing:
        save(owner, "Original")
    before = read_profile(owner)
    with patch.object(model, "save", side_effect=RuntimeError("fallo simulado")):
        with pytest.raises(RuntimeError):
            save(owner, "Cambio", int(existing))
    assert read_profile(owner) == before


def test_profession_not_valid_as_last_saved_step(owner):
    save(owner, "Profesión ficticia")
    with pytest.raises(IntegrityError), transaction.atomic():
        Profile.objects.filter(owner=owner).update(last_saved_step="profession")
    with pytest.raises(ValueError):
        save_step(owner, "profession", 1, uuid.uuid4(), {"profession": "Cambio"})


def test_profession_api_requires_session_csrf_and_owner_without_privileges(owner):
    from rest_framework.test import APIClient

    anon = APIClient(enforce_csrf_checks=True)
    body = {
        "version": 0,
        "operation_id": str(uuid.uuid4()),
        "data": {"profession": "Médica ficticia"},
    }
    assert anon.post("/api/profile/profession/", body, format="json").status_code == 403
    client, csrf = login_client(owner)
    assert (
        client.post("/api/profile/profession/", body, format="json").status_code == 403
    )
    assert not Profile.objects.exists()
    result = client.post(
        "/api/profile/profession/", body, format="json", HTTP_X_CSRFTOKEN=csrf
    )
    assert result.status_code == 200
    assert result["Cache-Control"] == "no-store"
    before = result.json()
    owner.refresh_from_db()
    assert not owner.is_staff and not owner.is_superuser
    for invalid in [
        dict(body, owner=999),
        dict(body, data={"profession": "x" * 101}),
        dict(body, data={"profession": "A", "owner": 999}),
    ]:
        assert (
            client.post(
                "/api/profile/profession/",
                invalid,
                format="json",
                HTTP_X_CSRFTOKEN=csrf,
            ).status_code
            == 400
        )
        assert read_profile(owner) == before
    assert (
        client.post(
            "/api/profile/steps/profession/", body, format="json", HTTP_X_CSRFTOKEN=csrf
        ).status_code
        == 404
    )
    other = get_user_model().objects.create_user(
        "otra-profesion@example.test",
        "clave ficticia segura 74",
        is_staff=True,
        is_superuser=True,
    )
    second, token = login_client(other)
    assert second.get("/api/profile/").json()["profession"]["data"]["profession"] == ""
    assert (
        second.post(
            "/api/profile/profession/",
            dict(body, owner=owner.pk),
            format="json",
            HTTP_X_CSRFTOKEN=token,
        ).status_code
        == 400
    )
    assert (
        second.post(
            "/api/profile/profession/",
            dict(body, data={"profession": "Otra ficticia"}),
            format="json",
            HTTP_X_CSRFTOKEN=token,
        ).status_code
        == 200
    )
    assert read_profile(owner) == before
    conflict = client.post(
        "/api/profile/profession/",
        dict(body, operation_id=str(uuid.uuid4())),
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert conflict.status_code == 409
    assert conflict["Cache-Control"] == "no-store"
    assert (
        client.post(
            "/api/auth/logout/", {}, format="json", HTTP_X_CSRFTOKEN=csrf
        ).status_code
        == 204
    )
    assert client.get("/api/profile/").status_code == 403
