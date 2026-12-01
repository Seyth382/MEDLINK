import hashlib
import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from django.db import (
    IntegrityError,
    OperationalError,
    close_old_connections,
    connection,
    transaction,
)
from django.db.migrations.executor import MigrationExecutor
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework.test import APIClient

from apps.health.models import TreatmentDocument, TreatmentMedication
from apps.health.tests.history_data import make_document
from apps.health.treatments import create_treatment, rename_treatment
from apps.profiles.services import read_profile, read_visibility_preview
from apps.profiles.tests.test_profile import save, section
from apps.sharing.models import DocumentAccess

from .test_treatments import api, user

pytestmark = pytest.mark.django_db
URL = "/api/history/medications/"


def treatment(owner, name="Control ficticio"):
    return create_treatment(owner, name, uuid.uuid4())[0]


def command(group, name="Producto ficticio"):
    return {"name": name, "treatment_id": str(group.pk) if group else None}


def add(client, group, name="Producto ficticio", operation=None):
    return client.post(
        URL,
        {**command(group, name), "operation_id": str(operation or uuid.uuid4())},
        format="json",
    )


def test_create_edit_and_recover_current_name_and_treatment():
    owner = user("medication-owner")
    first = treatment(owner)
    second = treatment(owner, "Otro contexto ficticio")
    client, operation = api(owner), uuid.uuid4()
    created = add(client, first, "\u0085Producto ficticio ", operation)
    assert created.status_code == 201
    assert created["Cache-Control"] == "no-store"
    item = created.json()
    assert item == {
        "id": item["id"],
        "name": "Producto ficticio",
        "version": 1,
        "treatment": {"id": str(first.pk), "name": first.name},
    }
    detail = f"{URL}{item['id']}/"
    receipt = f"{URL}creation/{operation}/"
    assert add(client, first, "Producto ficticio", operation).status_code == 200
    same_name = add(client, second)
    assert same_name.status_code == 201
    equivalent = add(client, first, "PRODUCTO FICTICIO")
    assert equivalent.status_code == 400 and "name" in equivalent.json()["errors"]
    conflicting_key = add(client, second, operation=operation)
    assert conflicting_key.status_code == 409
    assert conflicting_key.json()["code"] == "operation_conflict"
    same = client.post(detail, {**command(first), "version": 1}, format="json")
    assert same.json() == item
    duplicate = client.post(detail, {**command(second), "version": 1}, format="json")
    assert duplicate.status_code == 400 and "name" in duplicate.json()["errors"]
    amended = {**command(second, "\ufeff"), "version": 1}
    changed = client.post(detail, amended, format="json").json()
    assert changed["id"] == item["id"] and changed["version"] == 2
    assert changed["name"] == "\ufeff" and changed["treatment"]["id"] == str(second.pk)
    rejected = client.post(detail, amended, format="json")
    assert rejected.status_code == 409 and rejected.json()["code"] == "version_conflict"
    assert client.get(detail).json() == client.get(receipt).json() == changed
    assert add(client, first, operation=operation).json() == changed
    rename_treatment(owner, second.pk, "Nombre actualizado", second.version)
    assert {m["treatment"]["name"] for m in client.get(URL).json()["results"]} == {
        "Nombre actualizado"
    }
    assert TreatmentMedication.objects.count() == 2


def test_session_csrf_validation_and_account_boundaries(settings, tmp_path):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    owner, other = user("medication-private"), user("medication-other")
    owned, foreign = treatment(owner), treatment(other)
    client, other_client = api(owner), api(other)
    assert APIClient().get(URL).json()["code"] == "session_required"
    assert client.get(URL).json() == {
        "count": 0,
        "next": None,
        "previous": None,
        "results": [],
    }
    document = make_document(owner)
    TreatmentDocument.objects.create(document=document, treatment=owned)
    DocumentAccess.objects.create(
        document=document,
        recipient=other,
        state="granted",
        granted_at=timezone.now(),
        updated_at=timezone.now(),
        owner_reference={},
        recipient_reference={},
    )
    session = APIClient(enforce_csrf_checks=True)
    session.force_login(owner)
    assert add(session, owned).json()["code"] == "csrf_failed"
    token = session.get("/api/auth/csrf/").json()["csrf_token"]
    operation = uuid.uuid4()
    created = session.post(
        URL,
        {**command(owned), "operation_id": str(operation)},
        format="json",
        HTTP_X_CSRFTOKEN=token,
    )
    assert created.status_code == 201
    detail = f"{URL}{created.json()['id']}/"
    receipt = f"{URL}creation/{operation}/"
    assert session.post(detail, {}, format="json").json()["code"] == "csrf_failed"
    assert other_client.get(URL + f"?owner={owner.pk}").json()["count"] == 0
    assert other_client.get(detail).json()["code"] == "not_found"
    assert other_client.get(receipt).json()["code"] == "not_found"
    assert (
        other_client.post(
            detail, {**command(foreign), "version": 1}, format="json"
        ).json()["code"]
        == "not_found"
    )
    foreign_selection = add(other_client, owned).json()
    assert (
        foreign_selection
        == other_client.post(
            URL,
            {
                **command(owned),
                "treatment_id": str(uuid.uuid4()),
                "operation_id": str(uuid.uuid4()),
            },
            format="json",
        ).json()
    )
    assert "treatment_id" in foreign_selection["errors"]
    assert (
        client.post(
            detail, {**command(foreign), "version": 1}, format="json"
        ).status_code
        == 400
    )

    other_item = add(other_client, foreign, operation=operation).json()
    assert other_client.get(receipt).json() == other_item
    assert client.get(receipt).json() == created.json()
    for bad_path in (f"{URL}invalido/", f"{URL}creation/invalido/"):
        assert client.get(bad_path).json()["code"] == "not_found"
    for overrides in [
        {"name": " "},
        {"name": "x" * 101},
        {"name": "nombre\x00inválido"},
        {"name": 1},
        {"treatment_id": 1},
        {"operation_id": 1},
        {"owner": other.pk},
    ]:
        response = client.post(
            URL,
            {**command(owned), "operation_id": str(uuid.uuid4()), **overrides},
            format="json",
        )
        assert (
            response.status_code == 400
            and response.json()["code"] == "validation_error"
        )
    missing_treatment = client.post(
        detail, {"name": "Ficticio", "version": 1}, format="json"
    )
    assert missing_treatment.status_code == 400
    assert "treatment_id" in missing_treatment.json()["errors"]
    assert (
        client.post(
            detail, {**command(owned), "version": True}, format="json"
        ).status_code
        == 400
    )


def test_list_paginates_in_one_query_and_fails_distinctly(monkeypatch):
    owner, other = user("medication-pages"), user("medication-foreign-page")
    group, foreign = treatment(owner), treatment(other)
    client = api(owner)
    add(client, group)
    with CaptureQueriesContext(connection) as small:
        assert client.get(URL).json()["count"] == 1
    for number in range(21):
        assert add(client, group, f"Ficticio {number}").status_code == 201
    add(api(other), foreign)
    # Una fila inconsistente tampoco se proyecta por alguno de sus titulares.
    hidden = TreatmentMedication.objects.create(
        owner=owner,
        treatment=foreign,
        name="Interno",
        name_key="interno",
        creation_id=uuid.uuid4(),
        creation_digest="a" * 64,
    )
    own = TreatmentMedication.objects.filter(owner=owner, treatment=group)
    own.update(created_at=timezone.now())
    expected_ids = sorted((str(row.pk) for row in own), reverse=True)
    with CaptureQueriesContext(connection) as large:
        result = client.get(URL + "?page=1")
    assert len(small) == len(large)
    first = result.json()
    second = client.get(URL + "?page=2").json()
    assert first["count"] == second["count"] == 22
    assert len(first["results"]) == 20 and len(second["results"]) == 2
    assert [row["id"] for row in first["results"] + second["results"]] == expected_ids
    assert client.get(f"{URL}{hidden.pk}/").status_code == 404
    for query in [
        "page=0",
        "page=x",
        "page=3",
        "page=1&page=2",
        "page=9007199254740992",
    ]:
        assert client.get(f"{URL}?{query}").json()["code"] == "invalid_page"

    def bad_query(_owner):
        raise OperationalError("Fallo ficticio")

    monkeypatch.setattr("apps.health.medications.own_medications", bad_query)
    failed = client.get(URL)
    assert failed.status_code == 503 and failed.json()["code"] == "unavailable"
    assert "results" not in failed.json()


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("linked", [True, False])
def test_concurrent_create_and_edit_are_serialized_by_owner(linked):
    owner = user("medication-concurrent")
    group = treatment(owner) if linked else None
    operation = uuid.uuid4()

    def submit_concurrently(url, payloads):
        barrier = Barrier(2)

        def post(payload):
            close_old_connections()
            try:
                barrier.wait(timeout=10)
                return api(owner).post(url, payload, format="json")
            finally:
                connection.close()

        with ThreadPoolExecutor(max_workers=2) as pool:
            return list(pool.map(post, payloads))

    payload = {**command(group), "operation_id": str(operation)}
    responses = submit_concurrently(URL, [payload, payload])
    assert sorted(response.status_code for response in responses) == [200, 201]
    assert responses[0].json() == responses[1].json()
    item = responses[0].json()
    responses = submit_concurrently(
        URL,
        [
            {**command(group, "Otro producto"), "operation_id": str(uuid.uuid4())}
            for _ in range(2)
        ],
    )
    assert sorted(response.status_code for response in responses) == [201, 400]
    detail = f"{URL}{item['id']}/"
    responses = submit_concurrently(
        detail,
        [{**command(group, name), "version": 1} for name in ("Primero", "Segundo")],
    )
    assert sorted(response.status_code for response in responses) == [200, 409]
    saved = next(
        response.json() for response in responses if response.status_code == 200
    )
    client = api(owner)
    assert client.get(detail).json() == saved
    assert client.get(f"{URL}creation/{operation}/").json() == saved
    assert TreatmentMedication.objects.count() == 2


@pytest.mark.django_db(transaction=True)
def test_additive_migration_and_profile_views_preserve_previous_data(
    settings, tmp_path
):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    executor = MigrationExecutor(connection)
    current = executor.loader.graph.leaf_nodes()
    executor.migrate([("health", "0006_history_treatment_color")])
    try:
        owner = user("medication-migration")
        previous = save(owner, "medications", section("provided", "Declarado ficticio"))
        visible = read_visibility_preview(owner)
        group = treatment(owner)
        link = TreatmentDocument.objects.create(
            document=make_document(owner), treatment=group
        )
        MigrationExecutor(connection).migrate(current)
        assert TreatmentMedication.objects.count() == 0
        client = api(owner)
        item = add(client, group, "Registro ficticio").json()
        assert item["name"] == "Registro ficticio"
        assert read_profile(owner) == previous
        assert read_visibility_preview(owner) == visible
        assert visible["sections"]["medications"]["entries"] == ["Declarado ficticio"]
        assert TreatmentDocument.objects.filter(pk=link.pk).exists()
        entry_id = previous["steps"]["medications"]["data"]["entries"][0]["id"]
        edited = save(
            owner,
            "medications",
            {
                "state": "provided",
                "entries": [{"id": entry_id, "text": "Declaración corregida ficticia"}],
            },
            version=1,
            advance_journey=False,
        )
        assert edited["steps"]["medications"]["data"]["entries"][0]["text"] == (
            "Declaración corregida ficticia"
        )
        assert client.get(URL).json()["results"] == [item]
    finally:
        MigrationExecutor(connection).migrate(current)


def test_optional_treatment_keeps_uniqueness_versions_and_privacy():
    owner, other = user("optional-medication"), user("optional-other")
    client, other_client = api(owner), api(other)
    operation = uuid.uuid4()
    created = client.post(
        URL, {"name": "Fármaco ficticio", "operation_id": str(operation)}, format="json"
    )
    assert created.status_code == 201
    item = created.json()
    assert item["treatment"] is None and client.get(URL).json()["count"] == 1
    detail = f"{URL}{item['id']}/"
    receipt = f"{URL}creation/{operation}/"
    assert client.get(receipt).json() == item
    assert add(client, None, "Fármaco ficticio", operation).status_code == 200
    assert add(client, None, "FÁRMACO FICTICIO").status_code == 400
    with pytest.raises(IntegrityError), transaction.atomic():
        TreatmentMedication.objects.create(
            owner=owner,
            name=item["name"],
            name_key="fármaco ficticio",
            creation_id=uuid.uuid4(),
            creation_digest="a" * 64,
        )
    assert other_client.get(URL).json()["count"] == 0
    assert (
        other_client.get(detail).status_code
        == other_client.get(receipt).status_code
        == 404
    )
    assert add(other_client, None, "Fármaco ficticio", operation).status_code == 201

    group = treatment(owner)
    assert (
        add(client, group, "Fármaco ficticio", operation).json()["code"]
        == "operation_conflict"
    )
    linked = client.post(
        detail, {**command(group, item["name"]), "version": 1}, format="json"
    )
    assert linked.status_code == 200
    assert linked.json()["treatment"] == {"id": str(group.pk), "name": group.name}
    assert add(client, None, item["name"]).status_code == 201
    fields = {**command(None, item["name"]), "version": 2}
    rejected = client.post(detail, fields, format="json")
    assert rejected.status_code == 400 and "name" in rejected.json()["errors"]
    assert client.get(detail).json() == linked.json()
    fields["name"] = "Fármaco corregido"
    unlinked = client.post(detail, fields, format="json")
    assert unlinked.status_code == 200
    assert unlinked.json()["treatment"] is None and unlinked.json()["version"] == 3
    assert client.get(receipt).json() == unlinked.json()
    assert client.get(URL).json()["count"] == 2


def test_combined_summary_uses_stored_names_and_keeps_profile_scope():
    owner, other = user("summary-medications"), user("summary-other")
    summary = f"{URL}summary/"
    client = api(owner)
    assert APIClient().get(summary).json()["code"] == "session_required"
    assert client.get(summary).json() == {
        "count": 0,
        "names": [],
        "state": "unanswered",
    }
    save(owner, "medications", section("unknown"))
    assert client.get(summary).json() == {"count": 0, "names": [], "state": "unknown"}
    save(owner, "medications", section("none"), version=1)
    assert client.get(summary).json() == {"count": 0, "names": [], "state": "none"}
    add(client, None, "Café ficticio")
    assert client.get(summary).json() == {
        "count": 1,
        "names": ["Café ficticio"],
        "state": "provided",
    }
    multiline = "Anterior\n" + "x" * 150
    declared = save(
        owner,
        "medications",
        section("provided", "CAFÉ FICTICIO", multiline, multiline),
        version=2,
    )
    visible = read_visibility_preview(owner)
    add(api(other), None, "Otra cuenta")
    response = client.get(summary + f"?owner={other.pk}")
    assert response["Cache-Control"] == "no-store"
    assert response.json() == {
        "count": 2,
        "names": ["Café ficticio", multiline],
        "state": "provided",
    }
    add(client, treatment(owner), "CAFÉ FICTICIO")
    assert client.get(summary).json()["names"] == ["CAFÉ FICTICIO", multiline]
    assert client.get(URL).json()["count"] == 2
    assert read_profile(owner) == declared and read_visibility_preview(owner) == visible
    assert api(other).get(summary).json()["names"] == ["Otra cuenta"]


def test_summary_includes_matches_outside_first_page_with_bounded_queries(monkeypatch):
    owner = user("summary-pages")
    client = api(owner)
    url = f"{URL}summary/"
    group = treatment(owner)
    save(owner, "medications", section("provided", "ANTERIOR", "Solo declarada"))
    assert add(client, None, "Anterior").status_code == 201
    with CaptureQueriesContext(connection) as small:
        assert client.get(url).json()["count"] == 2
    for index in range(21):
        assert add(client, None, f"Ficticio {index}").status_code == 201
    assert add(client, group, "FICTICIO 20").status_code == 201
    assert add(client, group, "Último").status_code == 201
    with CaptureQueriesContext(connection) as large:
        result = client.get(url).json()
    assert len(small) == len(large)
    assert result == {
        "count": 24,
        "names": ["Último", "FICTICIO 20", "Ficticio 19"],
        "state": "provided",
    }
    assert client.get(URL).json()["count"] == 24

    def unavailable(_owner):
        raise OperationalError("Fallo ficticio")

    monkeypatch.setattr("apps.health.medications.own_medications", unavailable)
    failed = client.get(url)
    assert failed.status_code == 503 and "count" not in failed.json()
    assert failed["Cache-Control"] == "no-store"


@pytest.mark.django_db(transaction=True)
def test_nullable_migration_preserves_link_and_legacy_creation_receipt():
    executor = MigrationExecutor(connection)
    current = executor.loader.graph.leaf_nodes()
    baseline = [("health", "0007_treatment_medication")]
    executor.migrate(baseline)
    try:
        owner = user("optional-migration")
        group = treatment(owner)
        operation = uuid.uuid4()
        client = api(owner)
        historical = executor.loader.project_state(baseline).apps.get_model(
            "health", "TreatmentMedication"
        )
        name = "Producto ficticio"
        medication = historical.objects.create(
            owner_id=owner.pk,
            treatment_id=group.pk,
            name=name,
            name_key=name.casefold(),
            creation_id=operation,
            creation_digest=hashlib.sha256(f"{group.pk}\0{name}".encode()).hexdigest(),
        )
        item = {
            "id": str(medication.pk),
            "name": name,
            "version": 1,
            "treatment": {"id": str(group.pk), "name": group.name},
        }
        previous = historical.objects.values().get(pk=medication.pk)
        MigrationExecutor(connection).migrate(current)
        assert TreatmentMedication.objects.values().get(pk=item["id"]) == previous
        assert client.get(f"{URL}creation/{operation}/").json() == item
        replay = add(client, group, operation=operation)
        assert replay.status_code == 200 and replay.json() == item
        assert add(client, None, item["name"]).json()["treatment"] is None
    finally:
        MigrationExecutor(connection).migrate(current)
