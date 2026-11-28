import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import close_old_connections, connection
from rest_framework.test import APIClient

from apps.health.models import (
    VISIBILITY_SECTIONS,
    BloodGroup,
    HealthEntry,
    HealthSection,
)
from apps.health.visibility import save_visibility
from apps.profiles.discovery import save_username
from apps.profiles.models import Profile, StepRevision
from apps.profiles.serializers import PAYLOAD_SERIALIZERS
from apps.profiles.services import (
    VersionConflict,
    change_journey,
    offer_profile,
    read_profile,
    save_profession,
    save_step,
)

pytestmark = pytest.mark.django_db


@pytest.fixture
def owner():
    return get_user_model().objects.create_user(
        "perfil@example.test", "clave ficticia segura 74"
    )


def save(owner, step, data, version=0, operation_id=None, *, advance_journey=True):
    payload = PAYLOAD_SERIALIZERS[step](data=data)
    payload.is_valid(raise_exception=True)
    return save_step(
        owner,
        step,
        version,
        operation_id or uuid.uuid4(),
        payload.validated_data,
        advance_journey=advance_journey,
    )


def section(state="provided", *texts):
    return {"state": state, "entries": [{"text": text} for text in texts]}


def test_reads_do_not_initialize_or_invent_responses(owner):
    result = read_profile(owner)
    assert not result["initialized"]
    assert result["steps"]["name"]["data"]["display_name"] == ""
    assert result["steps"]["birth"]["data"]["birth_date"] is None
    assert result["journey"]["status"] == "pending"
    assert result["offered_at"] is None
    assert all(
        step["version"] == 0 and step["source"] is None
        for step in result["steps"].values()
    )
    assert (
        Profile.objects.count()
        == StepRevision.objects.count()
        == HealthSection.objects.count()
        == BloodGroup.objects.count()
        == 0
    )


@pytest.mark.parametrize(
    "step,data",
    [
        ("name", {"display_name": "ñ" * 80}),
        ("conditions", section("provided", *["x" * 200] * 20)),
        ("name", {"display_name": " Ñandú de prueba 🌿 "}),
        ("birth", {"birth_date": "2000-02-29"}),
        ("birth", {"birth_date": None}),
        ("blood", {"state": "unknown", "value": ""}),
        *[
            ("blood", {"state": "provided", "value": value})
            for value in ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
        ],
        *[("allergies", section(state)) for state in ["unanswered", "unknown", "none"]],
        ("conditions", section("provided", "Condición ficticia")),
        ("medications", section("provided", "Medicamento ficticio")),
        ("therapies", section("none")),
    ],
)
def test_valid_data_persists_with_provenance_and_revision(owner, step, data):
    result = save(owner, step, data)
    assert result == read_profile(owner)
    assert result["steps"][step]["version"] == 1
    assert result["steps"][step]["source"] == "self_declared"
    assert result["steps"][step]["updated_at"]
    assert result["journey"]["last_saved_step"] == step
    assert result["journey"]["status"] == "in_progress"
    assert result["offered_at"] is None


@pytest.mark.parametrize(
    "step,data",
    [
        ("name", {"display_name": "a" * 81}),
        ("name", {"display_name": None}),
        ("birth", {"birth_date": "2001-02-29"}),
        ("birth", {"birth_date": "2025-04-31"}),
        ("birth", {"birth_date": "2999-01-01"}),
        ("allergies", section("provided")),
        ("allergies", section("provided", "   ")),
        ("allergies", section("provided", "a" * 201)),
        ("allergies", section("provided", *["x"] * 21)),
        ("allergies", section("none", "contradicción")),
        ("allergies", section("invalid")),
        ("blood", {"state": "none", "value": ""}),
        ("blood", {"state": "unknown", "value": "O+"}),
        ("blood", {"state": "provided", "value": ""}),
        ("blood", {"state": "provided", "value": "C+"}),
        ("name", {"display_name": "texto", "owner": 100}),
    ],
)
def test_invalid_data_does_not_change_saved_profile(owner, step, data):
    before = save(owner, "name", {"display_name": "Nombre ficticio"})
    serializer = PAYLOAD_SERIALIZERS[step](data=data)
    assert not serializer.is_valid()
    assert read_profile(owner) == before


def test_names_optional_non_unique_and_removable(owner):
    other = get_user_model().objects.create_user(
        "otra@example.test", "otra clave ficticia 74"
    )
    save(owner, "name", {"display_name": " Ana ficticia "})
    save(other, "name", {"display_name": "Ana ficticia"})
    assert (
        read_profile(owner)["steps"]["name"]["data"]
        == read_profile(other)["steps"]["name"]["data"]
    )
    assert save(owner, "name", {"display_name": " "}, 1)["steps"]["name"]["data"] == {
        "display_name": ""
    }
    save(owner, "birth", {"birth_date": "2000-02-29"})
    assert (
        save(owner, "birth", {"birth_date": None}, 1)["steps"]["birth"]["data"][
            "birth_date"
        ]
        is None
    )


def test_entries_keep_identity_and_order_and_reject_foreign_ids(owner):
    result = save(
        owner, "allergies", section("provided", "Primera ficticia", "Segunda ficticia")
    )
    entries = result["steps"]["allergies"]["data"]["entries"]
    changed = [
        dict(entries[1], text="Corregida ficticia"),
        entries[0],
        {"text": "Nueva ficticia"},
    ]
    result = save(owner, "allergies", {"state": "provided", "entries": changed}, 1)
    assert result["steps"]["allergies"]["data"]["entries"][:2] == changed[:2]
    with pytest.raises(Exception, match="Confirma"):
        save(owner, "allergies", section("unknown"), 2)
    assert HealthEntry.objects.count() == 3
    with pytest.raises(Exception, match="no corresponde"):
        save(owner, "conditions", {"state": "provided", "entries": [entries[0]]})
    assert not HealthSection.objects.filter(kind="conditions").exists()
    save(owner, "allergies", dict(section("unknown"), discard_entries=True), 2)
    assert not HealthEntry.objects.exists()


def test_treatments_are_independent_and_atomic(owner):
    save(owner, "medications", section("none"))
    before = save(owner, "therapies", section("provided", "Terapia ficticia"))
    from apps.health.services import save_section as real_save

    def fail_after_save(user, kind, content):
        real_save(user, kind, content)
        raise RuntimeError("fallo simulado")

    with (
        patch("apps.profiles.services.save_section", side_effect=fail_after_save),
        pytest.raises(RuntimeError),
    ):
        save(
            owner,
            "medications",
            section("provided", "Medicamento ficticio"),
            1,
        )
    assert read_profile(owner) == before
    assert not HealthEntry.objects.filter(section__kind="medications").exists()
    after = save(owner, "medications", section("provided", "Medicamento ficticio"), 1)
    assert after["steps"]["therapies"] == before["steps"]["therapies"]


def test_treatment_replay_checks_the_command_purpose(owner):
    journey = save(owner, "birth", {"birth_date": None})["journey"]
    operation = uuid.uuid4()
    data = section("provided", "Tratamiento ficticio")
    result = save(
        owner, "therapies", data, operation_id=operation, advance_journey=False
    )
    assert result["journey"] == journey
    assert (
        save(owner, "therapies", data, operation_id=operation, advance_journey=False)
        == result
    )
    with pytest.raises(VersionConflict):
        save(owner, "therapies", data, operation_id=operation)
    with pytest.raises(VersionConflict):
        save(
            owner,
            "therapies",
            section("none"),
            operation_id=operation,
            advance_journey=False,
        )
    assert read_profile(owner) == result


def test_failure_rolls_back_initialization_and_progress(owner):
    with (
        patch.object(StepRevision, "save", side_effect=RuntimeError("fallo")),
        pytest.raises(RuntimeError),
    ):
        save(owner, "name", {"display_name": "Prueba"})
    assert not Profile.objects.exists()
    assert not StepRevision.objects.exists()


def test_versions_idempotency_and_lost_response_reconciliation(owner):
    operation = uuid.uuid4()
    result = save(owner, "name", {"display_name": "Prueba"}, operation_id=operation)
    assert result["steps"]["name"]["operation_id"] == str(operation)
    assert (
        save(owner, "name", {"display_name": "Prueba"}, operation_id=operation)
        == result
    )
    with pytest.raises(VersionConflict):
        save(owner, "name", {"display_name": "Otra"}, operation_id=operation)
    with pytest.raises(VersionConflict):
        save(owner, "name", {"display_name": "Vieja"})
    save(owner, "birth", {"birth_date": None})
    later = save(owner, "name", {"display_name": "Posterior"}, 1)
    assert later["steps"]["name"]["operation_id"] != str(operation)
    with pytest.raises(VersionConflict):
        save(owner, "name", {"display_name": "Prueba"}, operation_id=operation)


def test_offer_and_journey_are_independent_and_completed_never_reverts(owner):
    operation = uuid.uuid4()
    offer = offer_profile(owner, operation)
    assert offer["granted"]
    assert not offer_profile(owner, operation)["granted"]
    assert not offer_profile(owner, uuid.uuid4())["granted"]
    assert read_profile(owner)["offer_operation_id"] == str(operation)
    assert not StepRevision.objects.exists()
    assert not HealthSection.objects.exists()
    omitted = change_journey(owner, 0, uuid.uuid4(), "omit")
    assert omitted["journey"]["status"] == "omitted"
    saved = save(owner, "blood", {"state": "unknown", "value": ""})
    complete_op = uuid.uuid4()
    completed = change_journey(
        owner, saved["journey"]["version"], complete_op, "complete"
    )
    assert (
        change_journey(owner, saved["journey"]["version"], complete_op, "complete")
        == completed
    )
    with pytest.raises(VersionConflict):
        change_journey(owner, 0, uuid.uuid4(), "omit")
    saved = save(owner, "name", {"display_name": ""})
    assert saved["journey"]["status"] == "completed"
    assert saved["journey"]["operation_id"] is None
    assert (
        change_journey(owner, saved["journey"]["version"], uuid.uuid4(), "omit")[
            "journey"
        ]["status"]
        == "completed"
    )


def login_client(user, *, profile_contract="2"):
    client = APIClient(enforce_csrf_checks=True)
    if profile_contract is not None:
        client.defaults["HTTP_X_MEDLINK_PROFILE_CONTRACT"] = profile_contract
    csrf = client.get("/api/auth/csrf/").json()["csrf_token"]
    result = client.post(
        "/api/auth/login/",
        {"email": user.email, "password": "clave ficticia segura 74"},
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert result.status_code == 204
    return client, client.get("/api/auth/csrf/").json()["csrf_token"]


def test_real_api_session_csrf_staff_isolation_and_manipulated_identifiers(owner):
    other = get_user_model().objects.create_user(
        "personal@example.test",
        "clave ficticia segura 74",
        is_staff=True,
        is_superuser=True,
    )
    secret = save(
        owner, "allergies", section("provided", "Antecedente ficticio privado")
    )
    anon = APIClient(enforce_csrf_checks=True)
    assert anon.get("/api/profile/").status_code == 403
    assert (
        anon.post(
            "/api/profile/offer/", {"operation_id": str(uuid.uuid4())}, format="json"
        ).status_code
        == 403
    )
    client, csrf = login_client(other)
    assert (
        client.get("/api/profile/").json()["steps"]["allergies"]["data"]["entries"]
        == []
    )
    assert (
        client.post(
            "/api/profile/offer/", {"operation_id": str(uuid.uuid4())}, format="json"
        ).status_code
        == 403
    )
    body = {
        "version": 0,
        "operation_id": str(uuid.uuid4()),
        "data": {"display_name": "Prueba"},
    }
    result = client.post(
        "/api/profile/steps/name/",
        dict(body, owner=owner.pk),
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert result.status_code == 400
    foreign = secret["steps"]["allergies"]["data"]
    result = client.post(
        "/api/profile/steps/allergies/",
        dict(body, data=foreign),
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert result.status_code == 400
    result = client.get(f"/api/profile/{owner.pk}/")
    assert result.status_code == 404
    assert read_profile(owner) == secret
    result = client.post(
        "/api/profile/steps/name/", body, format="json", HTTP_X_CSRFTOKEN=csrf
    )
    assert result.status_code == 200
    assert result["Cache-Control"] == "no-store"
    result = client.post(
        "/api/profile/steps/name/",
        dict(body, operation_id=str(uuid.uuid4())),
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert result.status_code == 409
    assert result.json()["code"] == "version_conflict"
    assert result["Cache-Control"] == "no-store"
    assert "Antecedente" not in str(result.content)
    client.post("/api/auth/logout/", {}, format="json", HTTP_X_CSRFTOKEN=csrf)
    assert client.get("/api/profile/").status_code == 403


def test_old_client_must_reload_before_profile_reads_and_writes(owner):
    old, csrf = login_client(owner, profile_contract=None)
    current, token = login_client(owner)
    before = read_profile(owner)
    operation = {"operation_id": str(uuid.uuid4())}
    command = {**operation, "version": 0}
    combined = {
        **command,
        "data": {"medications": section("none"), "therapies": section("none")},
    }
    requests = {
        "offer/": operation,
        "steps/blood/": {**command, "data": {"state": "unknown", "value": ""}},
        "steps/treatments/": combined,
        "sections/medications/": {**command, "data": section("none")},
        "profession/": {**command, "data": {"profession": "Ficticia"}},
        "avatar/": {**command, "data": {"avatar": "woman"}},
        "journey/": {**command, "action": "omit"},
    }
    replies = [
        old.get("/api/profile/"),
        old.get("/api/profile/", HTTP_X_MEDLINK_PROFILE_CONTRACT="1"),
    ]
    for suffix, body in requests.items():
        replies.append(
            old.post(
                f"/api/profile/{suffix}", body, format="json", HTTP_X_CSRFTOKEN=csrf
            )
        )
    replies.append(
        current.post(
            "/api/profile/steps/treatments/",
            combined,
            format="json",
            HTTP_X_CSRFTOKEN=token,
        )
    )
    for reply in replies:
        assert reply.status_code == 409
        assert reply.json()["code"] == "profile_refresh_required"
        assert "Recarga" in reply.json()["message"]
        assert reply["Cache-Control"] == "no-store"
    assert read_profile(owner) == before == current.get("/api/profile/").json()
    assert not Profile.objects.exists()
    assert not StepRevision.objects.exists()


def test_category_editors_and_visibility_are_private(owner):
    client, csrf = login_client(owner)
    visitor = get_user_model().objects.create_user(
        "otra-feat023@example.test", "clave ficticia segura 74"
    )
    other, token = login_client(visitor)
    save_username(owner, 0, uuid.uuid4(), "titular_023")
    questionnaire = save(owner, "birth", {"birth_date": None})["journey"]
    before = read_profile(owner)

    for category, text in [
        ("medications", "Medicamento ficticio"),
        ("therapies", "Terapia ficticia"),
    ]:
        path = f"/api/profile/sections/{category}/"
        body = {
            "version": 0,
            "operation_id": str(uuid.uuid4()),
            "data": section("provided", text),
        }
        assert client.post(path, body, format="json").status_code == 403
        assert (
            client.post(
                path, dict(body, owner=visitor.pk), format="json", HTTP_X_CSRFTOKEN=csrf
            ).status_code
            == 400
        )
        valid = client.post(path, body, format="json", HTTP_X_CSRFTOKEN=csrf)
        assert valid.status_code == 200 and valid["Cache-Control"] == "no-store"
        snapshot = valid.json()
        assert snapshot["journey"] == questionnaire
        entries = snapshot["steps"][category]["data"]["entries"]
        assert [item["text"] for item in entries] == [text]
        assert (
            other.get("/api/profile/").json()["steps"][category]["data"]["entries"]
            == []
        )
        rejected = other.post(
            path,
            {**body, "data": {"state": "provided", "entries": entries}},
            format="json",
            HTTP_X_CSRFTOKEN=token,
        )
        assert rejected.status_code == 400
        sibling = "therapies" if category == "medications" else "medications"
        assert snapshot["steps"][sibling] == before["steps"][sibling]
        before = snapshot
    for version, visible in enumerate(["medications", "therapies"]):
        flags = {key: key == visible for key in VISIBILITY_SECTIONS}
        save_visibility(owner, version, uuid.uuid4(), flags)
        preview = client.get("/api/profile/visibility/preview/").json()["sections"]
        detail = other.get("/api/profiles/by-username/titular_023/").json()["sections"]
        assert preview == detail
        assert set(detail) == {visible}
        assert detail[visible]["updated_at"] == before["steps"][visible]["updated_at"]
    assert read_profile(owner) == before


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize(
    "scenario",
    [
        "same_step",
        "different_steps",
        "offer",
        "complete_omit",
        "profession",
        "profession_name",
        "same_category",
        "different_categories",
    ],
)
def test_concurrent_initialization_and_writes_overlap_with_independent_connections(
    owner, scenario
):
    from apps.profiles.services import lock_owner as real_lock

    first_locked = Event()
    second_waiting = Event()
    release = Event()
    pids = []

    def controlled_lock(user):
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_backend_pid()")
            pids.append(cursor.fetchone()[0])
        if not first_locked.is_set():
            real_lock(user)
            first_locked.set()
            assert release.wait(10)
        else:
            second_waiting.set()
            real_lock(user)

    def command(second=False):
        close_old_connections()
        try:
            user = get_user_model().objects.get(pk=owner.pk)
            if scenario == "offer":
                return offer_profile(user, uuid.uuid4())
            if scenario == "complete_omit":
                return change_journey(
                    user, 0, uuid.uuid4(), "omit" if second else "complete"
                )
            if scenario in ("same_category", "different_categories"):
                step = (
                    "therapies"
                    if second and scenario == "different_categories"
                    else "medications"
                )
                return save(
                    user,
                    step,
                    section("provided", "Segunda" if second else "Primera"),
                    advance_journey=False,
                )
            if scenario == "profession" or (
                scenario == "profession_name" and not second
            ):
                try:
                    return save_profession(
                        user, 0, uuid.uuid4(), {"profession": "Ficticia"}
                    )
                except VersionConflict:
                    return "conflict"
            step = "birth" if second and scenario == "different_steps" else "name"
            data = (
                {"birth_date": None}
                if step == "birth"
                else {"display_name": "Segunda" if second else "Primera"}
            )
            try:
                return save(user, step, data)
            except VersionConflict:
                return "conflict"
        except VersionConflict:
            return "conflict"
        finally:
            connection.close()

    with (
        patch("apps.profiles.services.lock_owner", side_effect=controlled_lock),
        ThreadPoolExecutor(max_workers=2) as pool,
    ):
        first = pool.submit(command)
        assert first_locked.wait(10)
        second = pool.submit(command, True)
        try:
            assert second_waiting.wait(10)
            assert not second.done()
        finally:
            release.set()
        results = [first.result(timeout=10), second.result(timeout=10)]
    assert len(set(pids)) == 2
    assert Profile.objects.count() == 1
    if scenario == "same_step":
        assert results[1] == "conflict"
        assert read_profile(owner)["steps"]["name"]["data"]["display_name"] == "Primera"
    elif scenario == "different_steps":
        assert all(isinstance(result, dict) for result in results)
        assert StepRevision.objects.count() == 2
        assert read_profile(owner)["journey"]["last_saved_step"] == "birth"
    elif scenario in ("same_category", "different_categories"):
        result = read_profile(owner)
        assert result["journey"]["version"] == 0
        assert result["steps"]["medications"]["data"]["entries"][0]["text"] == "Primera"
        if scenario == "same_category":
            assert results[1] == "conflict"
            assert result["steps"]["therapies"]["version"] == 0
        else:
            assert all(isinstance(item, dict) for item in results)
            assert (
                result["steps"]["therapies"]["data"]["entries"][0]["text"] == "Segunda"
            )
    elif scenario in ["profession", "profession_name"]:
        result = read_profile(owner)
        assert result["profession"]["version"] == 1
        if scenario == "profession":
            assert results[1] == "conflict"
            assert result["journey"]["version"] == 0
        else:
            assert all(isinstance(item, dict) for item in results)
            assert result["steps"]["name"]["version"] == 1
            assert result["journey"]["last_saved_step"] == "name"
    elif scenario == "offer":
        assert sum(result["granted"] for result in results) == 1
        assert not StepRevision.objects.exists()
    else:
        assert results[1] == "conflict"
        assert read_profile(owner)["journey"]["status"] == "completed"
