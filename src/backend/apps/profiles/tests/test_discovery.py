import copy
import itertools
import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Event
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import (
    DataError,
    IntegrityError,
    close_old_connections,
    connection,
    transaction,
)
from django.db.migrations.executor import MigrationExecutor
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.test import APIClient

from apps.health.models import VISIBILITY_SECTIONS, HealthSummaryVisibility
from apps.health.visibility import save_visibility
from apps.profiles.discovery import (
    UsernameUnavailable,
    read_username,
    read_visible_profile,
    save_username,
    search_profiles,
)
from apps.profiles.models import (
    Profile,
    ProfileUsername,
    StepRevision,
    UsernameRevision,
)
from apps.profiles.serializers import UsernameSerializer
from apps.profiles.services import (
    VersionConflict,
    read_profile,
    read_visibility_preview,
)

from .test_profile import login_client, save, section

pytestmark = pytest.mark.django_db


@pytest.fixture
def owner():
    return get_user_model().objects.create_user(
        "descubrimiento@example.test", "clave ficticia segura 74"
    )


@pytest.fixture
def visitor():
    return get_user_model().objects.create_user(
        "visitante-busqueda@example.test",
        "clave ficticia segura 74",
        is_staff=True,
        is_superuser=True,
    )


def write(owner, username="ficticio_01", version=0, operation=None):
    return save_username(owner, version, operation or uuid.uuid4(), username)


def test_initial_read_has_no_effect_and_cycle_preserves_private_resources(owner):
    private = read_profile(owner)
    assert read_username(owner) == {
        "username": None,
        "version": 0,
        "operation_id": None,
        "updated_at": None,
    }
    assert not UsernameRevision.objects.exists()
    assert not ProfileUsername.objects.exists()
    first = write(owner, "Ficticio_01")
    assert first["username"] == "ficticio_01" and first["version"] == 1
    second = write(owner, "ficticio_02", 1)
    assert second["username"] == "ficticio_02"
    assert write(owner, None, 2)["username"] is None
    assert write(owner, "FICTICIO_01", 3)["username"] == "ficticio_01"
    assert ProfileUsername.objects.filter(owner=owner).count() == 2
    assert ProfileUsername.objects.filter(owner=owner, current=True).count() == 1
    assert read_profile(owner) == private
    assert not Profile.objects.exists()
    assert not HealthSummaryVisibility.objects.exists()


def test_reservations_repeat_and_conflicts(owner, visitor):
    operation = uuid.uuid4()
    first = write(owner, operation=operation)
    assert write(owner, "FICTICIO_01", operation=operation) == first
    for username, version, op in [
        ("otro_01", 0, operation),
        ("ficticio_01", 1, operation),
        ("otro_01", 0, uuid.uuid4()),
    ]:
        with pytest.raises(VersionConflict):
            write(owner, username, version, op)
        assert read_username(owner) == first
    write(owner, None, 1)
    with pytest.raises(UsernameUnavailable):
        write(visitor, "FICTICIO_01")
    assert not UsernameRevision.objects.filter(owner=visitor).exists()
    with pytest.raises(NotFound):
        read_visible_profile(visitor, "ficticio_01")
    assert search_profiles(visitor, "username", "ficticio_01")["count"] == 0


@pytest.mark.parametrize("existing", [False, True])
def test_rollback_including_reservations_revision_and_other_resources(owner, existing):
    from apps.documents.models import Document
    from apps.health.models import LaboratoryRecord
    from apps.health.tests.history_data import make_confirmed
    from apps.processing.models import Attempt, Draft, ExecutionSlot, ProcessingState

    ExecutionSlot.objects.get_or_create(pk=1)
    make_confirmed(owner)
    save(owner, "name", {"display_name": "María Ficticia"})
    save(owner, "allergies", section("provided", "Alergia ficticia"))
    save_visibility(owner, 0, uuid.uuid4(), dict.fromkeys(VISIBILITY_SECTIONS, False))
    if existing:
        write(owner)
    models = [
        ProfileUsername,
        UsernameRevision,
        Profile,
        StepRevision,
        HealthSummaryVisibility,
        Document,
        Attempt,
        Draft,
        ExecutionSlot,
        ProcessingState,
        LaboratoryRecord,
    ]
    before = [copy.deepcopy(list(model.objects.values())) for model in models]
    original = UsernameRevision.save

    def fail(row, *args, **kwargs):
        original(row, *args, **kwargs)
        if row.version:
            raise RuntimeError("fallo simulado")

    with patch.object(UsernameRevision, "save", fail):
        with pytest.raises(RuntimeError):
            write(owner, "nuevo_01", int(existing))
    assert [list(model.objects.values()) for model in models] == before
    write(owner, "nuevo_01", int(existing))
    assert [list(model.objects.values()) for model in models[2:]] == before[2:]


@pytest.mark.parametrize(
    "username",
    [
        "",
        "ab",
        "a" * 31,
        "@alias",
        "álïas",
        " usuario",
        "a-b",
        "ab\n",
        123,
        True,
        [],
        {},
    ],
)
def test_username_contract_rejects_invalid(owner, username):
    payload = {"username": username, "version": 0, "operation_id": str(uuid.uuid4())}
    assert not UsernameSerializer(data=payload).is_valid()
    assert not ProfileUsername.objects.exists()


@pytest.mark.parametrize(
    "change",
    [
        {"owner": 1},
        {"version": True},
        {"version": "0"},
        {"version": -1},
        {"operation_id": "x"},
    ],
)
def test_command_rejects_manipulation(change):
    payload = {
        "username": "ficticio",
        "version": 0,
        "operation_id": str(uuid.uuid4()),
    } | change
    assert not UsernameSerializer(data=payload).is_valid()


@pytest.mark.parametrize("value", ["UPPER", "aa", "a" * 31, "abc-", "abc\n"])
def test_database_rejects_noncanonical_username(owner, value):
    with pytest.raises((IntegrityError, DataError)), transaction.atomic():
        ProfileUsername.objects.create(owner=owner, username=value)


def test_database_unique_name_and_current_owner(owner, visitor):
    ProfileUsername.objects.create(owner=owner, username="nombre_01")
    for user, name in [(owner, "nombre_02"), (visitor, "nombre_01")]:
        with pytest.raises(IntegrityError), transaction.atomic():
            ProfileUsername.objects.create(owner=user, username=name)


@pytest.mark.parametrize(
    "criterion", ["maría", "MARIA", "Mari\u0301a", "ARÍ", "  maria  "]
)
def test_name_equivalence_and_current_copy(owner, visitor, criterion):
    save(owner, "name", {"display_name": "María Ficticia"})
    write(owner)
    assert search_profiles(visitor, "name", criterion)["results"] == [
        {
            "username": "ficticio_01",
            "display_name": "María Ficticia",
            "profession": "",
        }
    ]
    assert Profile.objects.get(owner=owner).search_name == "maria ficticia"
    save(owner, "name", {"display_name": ""}, 1)
    assert search_profiles(visitor, "name", criterion)["count"] == 0
    assert search_profiles(visitor, "username", "@FICTICIO_01")["count"] == 1


def test_literal_substring_filters_counts_and_pagination(owner, visitor):
    for index in reversed(range(23)):
        user = get_user_model().objects.create_user(
            f"candidato{index}@example.test", "clave ficticia segura 74"
        )
        save(user, "name", {"display_name": "Persona %_ Ficticia"})
        write(user, f"persona_{index:02}")
    save(owner, "name", {"display_name": "Persona Ficticia"})
    # Nombre coincidente sin usuario no participa en resultados ni conteos.
    first = search_profiles(visitor, "name", "%_")
    assert (
        first["count"] == 23
        and first["next_page"] == 2
        and first["previous_page"] is None
    )
    assert [item["username"] for item in first["results"]] == [
        f"persona_{i:02}" for i in range(20)
    ]
    second = search_profiles(visitor, "name", "%_", 2)
    assert (
        second["previous_page"] == 1
        and second["next_page"] is None
        and len(second["results"]) == 3
    )
    assert search_profiles(visitor, "name", "%_", 3)["results"] == []
    assert search_profiles(visitor, "username", "persona_")["count"] == 0
    inactive = get_user_model().objects.get(email="candidato0@example.test")
    inactive.is_active = False
    inactive.save(update_fields=["is_active"])
    assert search_profiles(visitor, "name", "persona")["count"] == 22
    with pytest.raises(NotFound):
        read_visible_profile(visitor, "persona_00")


@pytest.mark.parametrize(
    "mode,criterion,page",
    [
        ("name", "", 1),
        ("name", "  ", 1),
        ("name", "\u0301", 1),
        ("name", "a" * 81, 1),
        ("username", "ab", 1),
        ("username", "@@alias", 1),
        ("email", "x", 1),
        ("name", "a", 0),
        ("name", "a", True),
    ],
)
def test_search_rejects_directory_and_invalid_criteria(visitor, mode, criterion, page):
    with pytest.raises(ValidationError):
        search_profiles(visitor, mode, criterion, page)
    assert not ProfileUsername.objects.exists()


@pytest.mark.parametrize("flags", list(itertools.product([False, True], repeat=5)))
def test_detail_matches_projection_and_only_allowed_identity(owner, visitor, flags):
    save(owner, "name", {"display_name": "Titular Ficticio"})
    save(owner, "birth", {"birth_date": "2000-01-01"})
    save(
        owner,
        "allergies",
        section("provided", *[f"Entrada ficticia {i}" for i in range(20)]),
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
    write(owner)
    save_visibility(
        owner, 0, uuid.uuid4(), dict(zip(VISIBILITY_SECTIONS, flags, strict=True))
    )
    before = read_profile(owner)
    detail = read_visible_profile(visitor, "FICTICIO_01")
    assert detail == {
        "username": "ficticio_01",
        "display_name": "Titular Ficticio",
        "profession": "",
        **read_visibility_preview(owner),
    }
    assert set(detail) == {"username", "display_name", "profession", "sections"}
    assert read_profile(owner) == before
    assert not Profile.objects.filter(owner=visitor).exists()


def test_api_real_session_csrf_whitelists_and_uniform_absence(owner, visitor):
    client, csrf = login_client(visitor)
    anon = APIClient(enforce_csrf_checks=True)
    command = {
        "username": "ficticio_01",
        "version": 0,
        "operation_id": str(uuid.uuid4()),
    }
    for path in ["/api/profile/username/", "/api/profiles/by-username/ficticio_01/"]:
        response = anon.get(path)
        assert response.status_code == 403 and response["Cache-Control"] == "no-store"
    response = anon.post(
        "/api/profiles/search/", {"mode": "name", "criterion": "persona"}, format="json"
    )
    assert response.status_code == 403 and response["Cache-Control"] == "no-store"
    assert (
        client.post("/api/profile/username/", command, format="json").status_code == 403
    )
    assert (
        client.post(
            "/api/profiles/search/",
            {"mode": "name", "criterion": "persona"},
            format="json",
        ).status_code
        == 403
    )
    response = client.post(
        "/api/profile/username/", command, format="json", HTTP_X_CSRFTOKEN=csrf
    )
    assert response.status_code == 200 and response["Cache-Control"] == "no-store"
    assert read_username(owner)["username"] is None
    assert read_username(visitor)["username"] == "ficticio_01"
    initial = client.get("/api/profiles/by-username/inexistente/").json()
    write(owner, "titular_01")
    write(owner, None, 1)
    for name in ["titular_01", "inexistente", str(owner.pk), "a-b"]:
        response = client.get(f"/api/profiles/by-username/{name}/")
        assert (
            response.status_code == 404
            and response.json() == initial
            and response["Cache-Control"] == "no-store"
        )
    write(owner, "titular_01", 2)
    response = client.get("/api/profiles/by-username/titular_01/")
    assert response.status_code == 200 and response["Cache-Control"] == "no-store"
    for path in [f"/api/profile/{owner.pk}/", f"/api/documents/{uuid.uuid4()}/"]:
        assert client.get(path).status_code == 404
    response = client.post(
        "/api/profiles/search/",
        {"mode": "username", "criterion": "@TITULAR_01", "page": 1},
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert response.status_code == 200 and response["Cache-Control"] == "no-store"
    assert set(response.json()["results"][0]) == {
        "username",
        "display_name",
        "profession",
    }
    assert client.get("/api/profiles/search/").status_code == 405
    assert (
        client.post(
            "/api/profiles/search/",
            {"mode": "name", "criterion": "x", "owner": owner.pk},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/api/profiles/by-username/titular_01/",
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        ).status_code
        == 405
    )
    client.post("/api/auth/logout/", {}, format="json", HTTP_X_CSRFTOKEN=csrf)
    assert client.get("/api/profile/username/").status_code == 403
    again, _ = login_client(visitor)
    assert again.get("/api/profile/username/").json()["username"] == "ficticio_01"


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("same_owner", [True, False])
def test_concurrent_commands_use_database_connections(owner, visitor, same_owner):
    ready = Barrier(2)

    def command(user, username):
        close_old_connections()
        try:
            ready.wait(timeout=10)
            try:
                return write(user, username)
            except (VersionConflict, UsernameUnavailable) as error:
                return error.default_code
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(command, owner, "Concurrente_01")
        second = pool.submit(
            command,
            owner if same_owner else visitor,
            "concurrente_02" if same_owner else "CONCURRENTE_01",
        )
        results = [first.result(timeout=15), second.result(timeout=15)]
    assert sum(isinstance(result, dict) for result in results) == 1
    assert ("version_conflict" if same_owner else "username_unavailable") in results
    assert ProfileUsername.objects.count() == 1
    assert UsernameRevision.objects.count() == 1


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize(
    "change", ["rename", "withdraw", "inactive", "visibility", "health"]
)
def test_detail_revalidates_after_waiting_for_destination_lock(owner, visitor, change):
    write(owner)
    locked, reading, release = Event(), Event(), Event()
    from apps.profiles.discovery import lock_owner as real_lock

    def writer():
        close_old_connections()
        try:
            with transaction.atomic():
                real_lock(owner)
                if change == "rename":
                    write(owner, "nuevo_01", 1)
                elif change == "withdraw":
                    write(owner, None, 1)
                elif change == "inactive":
                    get_user_model().objects.filter(pk=owner.pk).update(is_active=False)
                elif change == "visibility":
                    save_visibility(
                        owner,
                        0,
                        uuid.uuid4(),
                        dict.fromkeys(VISIBILITY_SECTIONS, False),
                    )
                else:
                    save(
                        owner,
                        "allergies",
                        section("provided", "Dato concurrente ficticio"),
                    )
                locked.set()
                assert release.wait(10)
        finally:
            connection.close()

    def observed_lock(user):
        reading.set()
        return real_lock(user)

    def reader():
        close_old_connections()
        try:
            try:
                return read_visible_profile(visitor, "ficticio_01")
            except NotFound:
                return "not_found"
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(writer)
        assert locked.wait(10)
        with patch("apps.profiles.discovery.lock_owner", side_effect=observed_lock):
            second = pool.submit(reader)
            try:
                assert reading.wait(10)
                assert not second.done()
            finally:
                release.set()
            first.result(timeout=10)
            result = second.result(timeout=10)
    if change in ["rename", "withdraw", "inactive"]:
        assert result == "not_found"
    elif change == "visibility":
        assert result["sections"] == {}
    else:
        assert result["sections"]["allergies"]["entries"] == [
            "Dato concurrente ficticio"
        ]
        assert result["sections"]["allergies"]["updated_at"] is not None


@pytest.mark.django_db(transaction=True)
def test_additive_migration_backfills_only_derived_field():
    previous = [("profiles", "0002_remove_steprevision_profile_valid_step_and_more")]
    executor = MigrationExecutor(connection)
    leaves = executor.loader.graph.leaf_nodes()
    executor.migrate(previous)
    try:
        apps = executor.loader.project_state(previous).apps
        user = apps.get_model("accounts", "User").objects.create(
            email="migracion-usuario@example.test"
        )
        profile = apps.get_model("profiles", "Profile").objects.create(
            owner_id=user.pk,
            display_name="Mari\u0301a FICTICIA",
            profession="Prueba",
            status="completed",
            journey_version=5,
        )
        before = (
            apps.get_model("profiles", "Profile").objects.values().get(pk=profile.pk)
        )
        executor = MigrationExecutor(connection)
        executor.migrate(leaves)
        apps = executor.loader.project_state(leaves).apps
        after = (
            apps.get_model("profiles", "Profile").objects.values().get(pk=profile.pk)
        )
        assert after.pop("avatar") == "default"
        assert after.pop("search_name") == "maria ficticia"
        assert after == before
        assert (
            not ProfileUsername.objects.exists()
            and not UsernameRevision.objects.exists()
        )
    finally:
        MigrationExecutor(connection).migrate(leaves)
