import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Event

import pytest
from django.db import OperationalError, connection
from django.db.migrations.executor import MigrationExecutor
from rest_framework.test import APIClient

from apps.health import medications
from apps.health.models import MedicationDeletion, TreatmentMedication
from apps.profiles.services import read_profile
from apps.profiles.tests.test_profile import save, section

from .test_medications import URL, add, command, treatment
from .test_treatments import api, user

pytestmark = pytest.mark.django_db


def delete(client, item, **headers):
    return client.post(
        f"{URL}{item['id']}/deletion/",
        {"version": item["version"]},
        format="json",
        **headers,
    )


def test_delete_updates_list_and_summary_without_erasing_other_sources():
    owner = user("medication-delete")
    group = treatment(owner)
    client = api(owner)
    previous = save(owner, "medications", section("provided", "Declaración ficticia"))
    operation = uuid.uuid4()
    linked = add(client, group, "Compartido por nombre", operation).json()
    unlinked = add(client, None, "Compartido por nombre").json()
    declared = add(client, None, "Declaración ficticia").json()
    summary = URL + "summary/"
    path = f"{URL}{linked['id']}/deletion/"
    assert client.get(path).json() == {"deleted": False, "medication": linked}
    assert client.get(URL).json()["count"] == 3
    assert client.get(summary).json()["count"] == 2

    result = delete(client, linked)
    assert result.status_code == 204 and result.content == b""
    assert result["Cache-Control"] == "no-store"
    assert client.get(path).json() == {"deleted": True}
    assert delete(client, linked).status_code == 204
    assert client.get(f"{URL}{linked['id']}/").status_code == 404
    assert client.get(URL).json()["count"] == 2
    assert client.get(summary).json()["count"] == 2
    assert group.__class__.objects.filter(pk=group.pk).exists()
    assert MedicationDeletion.objects.values().get(pk=linked["id"]) == {
        "owner_id": owner.pk,
        "creation_id": operation,
        "medication_id": uuid.UUID(linked["id"]),
    }
    assert not TreatmentMedication.objects.filter(pk=linked["id"]).exists()
    recovery = client.get(f"{URL}creation/{operation}/")
    assert (
        recovery.status_code == 410 and recovery.json()["code"] == "medication_deleted"
    )
    assert add(client, group, "Compartido por nombre", operation).status_code == 410

    assert (
        delete(client, unlinked).status_code
        == delete(client, declared).status_code
        == 204
    )
    assert client.get(URL).json()["count"] == 0
    assert client.get(summary).json() == {
        "count": 1,
        "names": ["Declaración ficticia"],
        "state": "provided",
    }
    assert read_profile(owner) == previous
    replacement = add(client, group, "Compartido por nombre")
    assert replacement.status_code == 201 and replacement.json()["id"] != linked["id"]


def test_delete_requires_current_version_session_and_csrf():
    owner, other = user("delete-owner"), user("delete-other")
    client, stranger = api(owner), api(other)
    operation = uuid.uuid4()
    item = add(client, None, operation=operation).json()
    detail = f"{URL}{item['id']}/"
    path = detail + "deletion/"
    assert APIClient().get(path).json()["code"] == "session_required"
    assert delete(APIClient(), item).status_code == 403
    assert stranger.get(path).status_code == delete(stranger, item).status_code == 404
    assert client.get(URL + "inválida/deletion/").status_code == 404
    assert client.post(path, {"version": True}, format="json").status_code == 400
    assert (
        client.post(path, {"version": 1, "owner": other.pk}, format="json").status_code
        == 400
    )
    changed = client.post(
        detail, {**command(None, "Cambio ficticio"), "version": 1}, format="json"
    ).json()
    stale = delete(client, item)
    assert stale.status_code == 409 and stale.json()["code"] == "version_conflict"
    assert client.get(path).json()["medication"] == changed

    browser = APIClient(enforce_csrf_checks=True)
    browser.force_login(owner)
    assert delete(browser, changed).json()["code"] == "csrf_failed"
    token = browser.get("/api/auth/csrf/").json()["csrf_token"]
    assert delete(browser, changed, HTTP_X_CSRFTOKEN=token).status_code == 204
    assert (
        stranger.get(path).status_code == delete(stranger, changed).status_code == 404
    )
    assert stranger.get(f"{URL}creation/{operation}/").status_code == 404
    assert add(stranger, None, operation=operation).status_code == 201
    owner.is_active = False
    owner.save(update_fields=["is_active"])
    assert browser.get(path).status_code == 403


def test_failure_rolls_back_the_receipt_and_preserves_the_medication(monkeypatch):
    client = api(user("delete-failure"))
    item = add(client, None).json()

    def fail(_medication):
        raise OperationalError("Fallo ficticio")

    with monkeypatch.context() as patch:
        patch.setattr(TreatmentMedication, "delete", fail)
        response = delete(client, item)
    assert response.status_code == 503 and response.json()["code"] == "unavailable"
    assert not MedicationDeletion.objects.exists()
    assert client.get(f"{URL}{item['id']}/deletion/").json() == {
        "deleted": False,
        "medication": item,
    }
    assert delete(client, item).status_code == 204


@pytest.mark.django_db(transaction=True)
def test_creation_recovery_observes_the_live_row_or_the_receipt(monkeypatch):
    owner = user("delete-interleaved")
    client = api(owner)
    operation = uuid.uuid4()
    item = add(client, None, operation=operation).json()
    read_receipt = Event()
    resume_recovery = Event()
    attempted_delete_lock = Event()
    original = medications.check_creation_not_deleted

    def pause_after_check(*args):
        original(*args)
        read_receipt.set()
        assert resume_recovery.wait(10)

    def recover():
        try:
            return api(owner).get(f"{URL}creation/{operation}/")
        finally:
            connection.close()

    def remove():
        def observe(execute, sql, params, many, context):
            if "FOR UPDATE" in sql:
                attempted_delete_lock.set()
            return execute(sql, params, many, context)

        try:
            with connection.execute_wrapper(observe):
                return delete(api(owner), item)
        finally:
            connection.close()

    with monkeypatch.context() as patch, ThreadPoolExecutor(2) as pool:
        patch.setattr(medications, "check_creation_not_deleted", pause_after_check)
        lookup = pool.submit(recover)
        try:
            assert read_receipt.wait(10)
            deletion = pool.submit(remove)
            assert attempted_delete_lock.wait(10)
        finally:
            resume_recovery.set()
        assert lookup.result(timeout=10).json() == item
        assert deletion.result(timeout=10).status_code == 204
    assert client.get(f"{URL}creation/{operation}/").status_code == 410


@pytest.mark.django_db(transaction=True)
def test_concurrent_edit_and_creation_replay_do_not_revive_a_deletion():
    owner = user("delete-concurrent")
    client = api(owner)
    operation = uuid.uuid4()
    item = add(client, None, operation=operation).json()
    detail = f"{URL}{item['id']}/"
    barrier = Barrier(3)

    def run(action):
        try:
            barrier.wait(timeout=10)
            return action(api(owner)).status_code
        finally:
            connection.close()

    with ThreadPoolExecutor(3) as pool:
        outcomes = list(
            pool.map(
                run,
                [
                    lambda client: delete(client, item),
                    lambda client: client.post(
                        detail,
                        {**command(None, "Actualizada"), "version": 1},
                        format="json",
                    ),
                    lambda client: add(client, None, operation=operation),
                ],
            )
        )
    assert tuple(outcomes[:2]) in {(204, 404), (409, 200)}
    assert outcomes[2] in {200, 410}
    if outcomes[0] == 409:
        assert delete(client, client.get(detail).json()).status_code == 204
    assert add(client, None, operation=operation).status_code == 410
    assert client.get(URL).json()["count"] == 0


@pytest.mark.django_db(transaction=True)
def test_deletion_migration_preserves_existing_linked_and_unlinked_rows():
    executor = MigrationExecutor(connection)
    current = executor.loader.graph.leaf_nodes()
    executor.migrate([("health", "0008_optional_medication_treatment")])
    try:
        owner = user("delete-migration")
        group = treatment(owner)
        # Sembrar con el modelo histórico antes de crear la tabla de comprobantes.
        historical = executor.loader.project_state(
            [("health", "0008_optional_medication_treatment")]
        ).apps
        model = historical.get_model("health", "TreatmentMedication")
        for treatment_id in [group.pk, None]:
            model.objects.create(
                owner_id=owner.pk,
                treatment_id=treatment_id,
                name="Ficticio",
                name_key="ficticio",
                creation_id=uuid.uuid4(),
                creation_digest="a" * 64,
            )
        previous = list(model.objects.order_by("id").values())
        MigrationExecutor(connection).migrate(current)
        assert list(TreatmentMedication.objects.order_by("id").values()) == previous
        assert not MedicationDeletion.objects.exists()
        client = api(owner)
        assert delete(client, client.get(URL).json()["results"][0]).status_code == 204
        assert client.get(URL).json()["count"] == 1
    finally:
        MigrationExecutor(connection).migrate(current)
