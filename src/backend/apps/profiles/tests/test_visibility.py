import copy
import itertools
import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import close_old_connections, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from rest_framework.test import APIClient

from apps.documents.models import Document
from apps.health.models import (
    VISIBILITY_SECTIONS,
    HealthSummaryVisibility,
    LaboratoryRecord,
)
from apps.health.tests.history_data import make_confirmed
from apps.health.visibility import VisibilityConflict, read_visibility, save_visibility
from apps.processing.models import Attempt, Draft, ExecutionSlot, ProcessingState
from apps.profiles.models import Profile, StepRevision
from apps.profiles.serializers import VisibilitySerializer
from apps.profiles.services import read_profile, read_visibility_preview

from .test_profile import login_client, save, section

pytestmark = pytest.mark.django_db


@pytest.fixture
def owner():
    return get_user_model().objects.create_user(
        "visibilidad@example.test", "clave ficticia segura 74"
    )


def selection(**changes):
    return dict.fromkeys(VISIBILITY_SECTIONS, True) | changes


def write(owner, data=None, version=0, operation=None):
    return save_visibility(
        owner, version, operation or uuid.uuid4(), data or selection()
    )


@pytest.mark.parametrize("status", ["pending", "in_progress", "omitted", "completed"])
def test_reads_initial_defaults_without_side_effects_for_existing_and_new(
    owner, status
):
    before = read_profile(owner)
    for existing in [False, True]:
        if existing:
            Profile.objects.create(owner=owner, status=status)
            before = read_profile(owner)
        assert read_visibility(owner) == {
            "initialized": False,
            "data": selection(),
            "version": 0,
            "operation_id": None,
            "updated_at": None,
        }
        preview = read_visibility_preview(owner)
        assert set(preview["sections"]) == set(VISIBILITY_SECTIONS)
        assert all(s["state"] == "unanswered" for s in preview["sections"].values())
        assert not HealthSummaryVisibility.objects.exists()
        assert read_profile(owner) == before
        assert not StepRevision.objects.exists()


@pytest.mark.parametrize("key", VISIBILITY_SECTIONS)
@pytest.mark.parametrize("invalid", [None, 0, 1, "true", "false", [], {}])
def test_boolean_commands_are_strict(owner, key, invalid):
    payload = {"version": 0, "operation_id": str(uuid.uuid4()), "data": selection()}
    payload["data"][key] = invalid
    assert not VisibilitySerializer(data=payload).is_valid()
    assert not HealthSummaryVisibility.objects.exists()


@pytest.mark.parametrize(
    "case", ["missing", "extra", "owner", "envelope", "uuid", "version"]
)
def test_rejects_incomplete_or_extended_commands(owner, case):
    payload = {"version": 0, "operation_id": str(uuid.uuid4()), "data": selection()}
    if case == "missing":
        del payload["data"]["blood"]
    elif case in ["extra", "owner"]:
        payload["data"][case] = 999
    elif case == "envelope":
        payload["owner"] = 999
    elif case == "uuid":
        payload["operation_id"] = "invalid"
    else:
        payload["version"] = -1
    assert not VisibilitySerializer(data=payload).is_valid()


def test_repeat_conflict_and_persistence(owner):
    operation = uuid.uuid4()
    first = write(owner, selection(medications=False), operation=operation)
    assert first["initialized"] and first["version"] == 1
    assert first["updated_at"] and first["operation_id"] == str(operation)
    assert write(owner, selection(medications=False), operation=operation) == first
    for data, version, op in [
        (selection(), 0, operation),
        (selection(medications=False), 1, operation),
        (selection(), 0, uuid.uuid4()),
    ]:
        with pytest.raises(VisibilityConflict):
            write(owner, data, version, op)
        assert read_visibility(owner) == first
    second = write(owner, selection(therapies=False), 1)
    assert second["data"]["medications"] is True
    assert second["data"]["therapies"] is False
    assert HealthSummaryVisibility.objects.count() == 1


@pytest.mark.parametrize("existing", [False, True])
def test_rollback_entire_selection_and_revision(owner, existing):
    if existing:
        write(owner)
    before = read_visibility(owner)
    real_save = HealthSummaryVisibility.save

    def fail_after_save(row, *args, **kwargs):
        real_save(row, *args, **kwargs)
        if row.version:
            raise RuntimeError("fallo simulado después de escribir")

    with patch.object(HealthSummaryVisibility, "save", fail_after_save):
        with pytest.raises(RuntimeError):
            write(owner, selection(allergies=False, blood=False), int(existing))
    assert read_visibility(owner) == before


@pytest.mark.parametrize("flags", list(itertools.product([False, True], repeat=5)))
def test_projection_omits_hidden_content_and_private_fields(owner, flags):
    save(
        owner,
        "allergies",
        section("provided", *[f"Alergia ficticia {i}" for i in range(20)]),
    )
    save(owner, "conditions", section("none"))
    save(
        owner,
        "treatments",
        {
            "medications": section("unknown"),
            "therapies": section("provided", "Terapia ficticia"),
        },
    )
    save(owner, "blood", {"state": "provided", "value": "AB-"})
    private = read_profile(owner)
    write(owner, dict(zip(VISIBILITY_SECTIONS, flags, strict=True)))
    result = read_visibility_preview(owner)
    assert set(result) == {"sections"}
    assert set(result["sections"]) == {
        key for key, flag in zip(VISIBILITY_SECTIONS, flags, strict=True) if flag
    }
    for key, projected in result["sections"].items():
        step = "treatments" if key in ["medications", "therapies"] else key
        saved = private["steps"][step]
        data = saved["data"][key] if step == "treatments" else saved["data"]
        assert projected == {
            "state": data["state"],
            "source": saved["source"],
            "updated_at": saved["updated_at"],
            **(
                {"value": data["value"]}
                if key == "blood"
                else {"entries": [entry["text"] for entry in data["entries"]]}
            ),
        }
    assert read_profile(owner) == private


def test_health_edits_keep_visibility_and_projection_uses_current_saved_data(owner):
    preferences = write(owner, selection(allergies=False, therapies=False))
    assert (
        read_visibility_preview(owner)["sections"]["conditions"]["state"]
        == "unanswered"
    )
    save(owner, "conditions", section("provided", "Primera respuesta ficticia"))
    assert read_visibility_preview(owner)["sections"]["conditions"]["entries"] == [
        "Primera respuesta ficticia"
    ]
    save(owner, "allergies", section("provided", "Alergia oculta ficticia"))
    save(
        owner,
        "conditions",
        section("provided", "Corrección ficticia", "Alta ficticia"),
        1,
    )
    save(
        owner,
        "conditions",
        {"state": "unknown", "entries": [], "discard_entries": True},
        2,
    )
    save(
        owner,
        "treatments",
        {
            "medications": section("none"),
            "therapies": section("provided", "Oculta ficticia"),
        },
    )
    assert read_visibility(owner) == preferences
    preview = read_visibility_preview(owner)["sections"]
    assert "allergies" not in preview and "therapies" not in preview
    assert (
        preview["conditions"]["state"] == "unknown"
        and preview["conditions"]["entries"] == []
    )
    assert preview["medications"]["state"] == "none"
    assert (
        read_profile(owner)["steps"]["allergies"]["data"]["entries"][0]["text"]
        == "Alergia oculta ficticia"
    )


def test_visibility_preserves_profile_documents_processing_and_confirmed(
    owner, settings, tmp_path
):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    ExecutionSlot.objects.get_or_create(pk=1)
    make_confirmed(owner)
    save(owner, "conditions", section("provided", "Antecedente ficticio"))
    models = [
        Profile,
        StepRevision,
        Document,
        Attempt,
        Draft,
        ProcessingState,
        ExecutionSlot,
        LaboratoryRecord,
    ]
    before = [copy.deepcopy(list(model.objects.values())) for model in models]
    private = read_profile(owner)
    write(owner, dict.fromkeys(VISIBILITY_SECTIONS, False))
    assert read_visibility_preview(owner) == {"sections": {}}
    assert read_profile(owner) == private
    assert [list(model.objects.values()) for model in models] == before


def test_api_session_csrf_isolation_manipulation_logout_and_relogin(owner):
    anon = APIClient(enforce_csrf_checks=True)
    routes = ["/api/profile/visibility/", "/api/profile/visibility/preview/"]
    body = {
        "version": 0,
        "operation_id": str(uuid.uuid4()),
        "data": selection(blood=False),
    }
    for route in routes:
        response = anon.get(route)
        assert response.status_code == 403 and response["Cache-Control"] == "no-store"
    client, csrf = login_client(owner)
    assert client.post(routes[0], body, format="json").status_code == 403
    response = client.post(routes[0], body, format="json", HTTP_X_CSRFTOKEN=csrf)
    assert response.status_code == 200 and response["Cache-Control"] == "no-store"
    expected = response.json()
    for route in routes:
        response = client.get(route)
        assert response.status_code == 200 and response["Cache-Control"] == "no-store"
    other = get_user_model().objects.create_user(
        "personal@example.test",
        "clave ficticia segura 74",
        is_staff=True,
        is_superuser=True,
    )
    second, token = login_client(other)
    assert second.get(routes[0], {"owner": owner.pk}).json()["data"] == selection()
    assert "blood" in second.get(routes[1], {"owner": owner.pk}).json()["sections"]
    for invalid in [
        dict(body, owner=owner.pk),
        dict(body, data=selection(owner=owner.pk)),
    ]:
        assert (
            second.post(
                routes[0], invalid, format="json", HTTP_X_CSRFTOKEN=token
            ).status_code
            == 400
        )
    assert second.get(f"/api/profile/{owner.pk}/visibility/").status_code == 404
    assert read_visibility(owner) == expected
    conflict = client.post(
        routes[0],
        dict(body, operation_id=str(uuid.uuid4())),
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert conflict.status_code == 409 and conflict.json()["code"] == "version_conflict"
    client.post("/api/auth/logout/", {}, format="json", HTTP_X_CSRFTOKEN=csrf)
    assert client.get(routes[0]).status_code == 403
    again, _ = login_client(owner)
    assert again.get(routes[0]).json() == expected


@pytest.mark.django_db(transaction=True)
def test_concurrent_first_writes_do_not_overwrite(owner):
    locked, waiting, release = Event(), Event(), Event()

    def command(first):
        close_old_connections()
        try:
            if first:
                with transaction.atomic():
                    result = write(owner, selection(allergies=False))
                    locked.set()
                    assert release.wait(10)
                    return result
            waiting.set()
            try:
                return write(owner, selection(therapies=False))
            except VisibilityConflict:
                return "conflict"
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(command, True)
        assert locked.wait(10)
        second = pool.submit(command, False)
        try:
            assert waiting.wait(10)
            assert not second.done()
        finally:
            release.set()
        assert first.result(timeout=10)["version"] == 1
        assert second.result(timeout=10) == "conflict"
    assert HealthSummaryVisibility.objects.count() == 1
    assert read_visibility(owner)["data"] == selection(allergies=False)


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("kind", ["preferences", "health", "treatments"])
def test_preview_waits_for_committed_selection_content_and_revision(owner, kind):
    locked, reading, release = Event(), Event(), Event()

    def writer():
        close_old_connections()
        try:
            with transaction.atomic():
                if kind == "preferences":
                    write(owner, selection(allergies=False))
                elif kind == "health":
                    save(
                        owner,
                        "allergies",
                        section("provided", "Dato concurrente ficticio"),
                    )
                else:
                    save(
                        owner,
                        "treatments",
                        {
                            "medications": section("provided", "Medicamento ficticio"),
                            "therapies": section("none"),
                        },
                    )
                locked.set()
                assert release.wait(10)
        finally:
            connection.close()

    from apps.profiles.services import lock_owner as real_lock

    def observed_lock(user):
        reading.set()
        real_lock(user)

    def reader():
        close_old_connections()
        try:
            return read_visibility_preview(owner)
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(writer)
        assert locked.wait(10)
        with patch("apps.profiles.services.lock_owner", side_effect=observed_lock):
            second = pool.submit(reader)
            try:
                assert reading.wait(10)
                assert not second.done()
            finally:
                release.set()
            first.result(timeout=10)
            result = second.result(timeout=10)["sections"]
    if kind == "preferences":
        assert "allergies" not in result
    elif kind == "health":
        assert result["allergies"]["entries"] == ["Dato concurrente ficticio"]
        assert (
            result["allergies"]["updated_at"]
            == read_profile(owner)["steps"]["allergies"]["updated_at"]
        )
    else:
        assert result["medications"]["entries"] == ["Medicamento ficticio"]
        assert result["therapies"]["state"] == "none"
        assert result["therapies"]["updated_at"] == result["medications"]["updated_at"]
        assert result["therapies"]["updated_at"] is not None


@pytest.mark.django_db(transaction=True)
def test_additive_migration_preserves_previous_data():
    executor = MigrationExecutor(connection)
    leaves = executor.loader.graph.leaf_nodes()
    previous = [
        ("health", "0003_laboratoryrecord_attempt_and_more"),
        ("profiles", "0002_remove_steprevision_profile_valid_step_and_more"),
    ]
    executor.migrate(previous)
    try:
        apps = executor.loader.project_state(previous).apps
        user = apps.get_model("accounts", "User").objects.create(
            email="migracion-visibilidad@example.test"
        )
        profile = apps.get_model("profiles", "Profile")
        profile.objects.create(
            owner_id=user.pk,
            display_name="Titular anterior ficticio",
            profession="Prueba",
            status="omitted",
            journey_version=5,
        )
        revision = apps.get_model("profiles", "StepRevision")
        revision.objects.create(owner_id=user.pk, step="allergies", version=3)
        section_model = apps.get_model("health", "HealthSection")
        section_model.objects.create(owner_id=user.pk, kind="allergies", state="none")
        before = [
            list(model.objects.values()) for model in [profile, revision, section_model]
        ]
        executor = MigrationExecutor(connection)
        executor.migrate(leaves)
        apps = executor.loader.project_state(leaves).apps
        assert [
            list(apps.get_model(app, model).objects.values(*before[index][0].keys()))
            for index, (app, model) in enumerate(
                [
                    ("profiles", "Profile"),
                    ("profiles", "StepRevision"),
                    ("health", "HealthSection"),
                ]
            )
        ] == before
        assert not HealthSummaryVisibility.objects.exists()
        assert (
            read_visibility(get_user_model().objects.get(pk=user.pk))["data"]
            == selection()
        )
    finally:
        MigrationExecutor(connection).migrate(leaves)
