import hashlib
import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError, close_old_connections, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from django.utils import timezone
from rest_framework.test import APIClient

from apps.documents.models import Document
from apps.health import treatment_views
from apps.health.models import (
    TREATMENT_COLORS,
    HistoryTreatment,
    LaboratoryRecord,
    TreatmentDocument,
)
from apps.processing.models import Attempt, ExecutionSlot
from apps.reports.models import Report
from apps.sharing.models import DocumentAccess

from .history_data import make_confirmed, make_document, make_draft

pytestmark = pytest.mark.django_db
ROOT = "/api/history/"
GROUPS = ROOT + "treatments/"
UNASSIGNED = ROOT + "unassigned/"


def user(name):
    return get_user_model().objects.create_user(f"{name}@example.test")


def api(owner):
    client = APIClient()
    client.force_authenticate(owner)
    return client


def create(client, name="Rodilla ficticia", operation=None, **extra):
    return client.post(
        GROUPS,
        {"name": name, "operation_id": str(operation or uuid.uuid4()), **extra},
        format="json",
    )


def group_uri(group):
    return f"{GROUPS}{group['id']}/"


def change(client, path, version=1, included=True):
    return client.post(path, {"version": version, "included": included}, format="json")


def add_reports(owner, author, document, states):
    now = timezone.now()
    permission = DocumentAccess.objects.create(
        document=document,
        recipient=author,
        state="granted",
        granted_at=now,
        updated_at=now,
        owner_reference={},
        recipient_reference={},
    )
    author_ref = {"username": "autor", "display_name": "Autor", "profession": ""}
    reports = []
    for state in states:
        reports.append(
            Report.objects.create(
                document=document,
                access=permission,
                author=author,
                author_reference=author_ref,
                owner_reference={},
                contribution_granted_at=now,
                state=state,
                title=f"Informe {state}",
                created_at=now,
                updated_at=now,
                submitted_at=now,
                decided_at=now if state == "accepted" else None,
                decided_by=owner if state == "accepted" else None,
            )
        )
    return reports


@pytest.fixture(autouse=True)
def isolated(settings, tmp_path):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    ExecutionSlot.objects.get_or_create(pk=1)


def test_create_recover_rename_and_compare_names_by_owner():
    a, b = api(user("titular")), api(user("otro"))
    operation = uuid.uuid4()
    response = create(a, "  Único  ", operation)
    assert response.status_code == 201
    assert response["Cache-Control"] == "no-store"
    group = response.json()
    assert group["name"] == "Único" and group["version"] == 1
    assert create(a, "u\N{COMBINING ACUTE ACCENT}NICO").status_code == 400
    assert create(b, "Único", operation).status_code == 201
    assert create(a, "Unico").status_code == 201
    assert create(a, "Distinto", operation).status_code == 409
    assert create(a, 42).status_code == 400
    assert create(a, "x" * 101).status_code == 400
    assert create(a, " ").status_code == 400

    detail = group_uri(group)
    assert (
        a.post(
            detail, {"name": "Renombrado", "version": True}, format="json"
        ).status_code
        == 400
    )
    renamed = a.post(detail, {"name": "Renombrado", "version": 1}, format="json")
    assert renamed.json() == {**group, "name": "Renombrado", "version": 2}
    assert (
        a.post(detail, {"name": "Antiguo", "version": 1}, format="json").status_code
        == 409
    )
    assert create(a, "Único", operation).json() == renamed.json()
    recovery = f"{GROUPS}creation/{operation}/"
    assert a.get(recovery).json() == renamed.json()
    assert b.get(recovery).json()["id"] != group["id"]


def test_membership_only_uses_own_saved_documents_and_preserves_sources():
    owner, other = user("titular"), user("otra")
    a, b = api(owner), api(other)
    document = make_document(owner, title="Examen anterior")
    foreign = make_document(other)
    reserved = Document.objects.create(owner=owner, digest="r" * 64)
    g1, g2 = [group_uri(create(a, name).json()) for name in ["Rodilla", "Control"]]

    def link(path):
        return f"{path}documents/{document.pk}/"

    foreign_link = f"{g1}documents/{foreign.pk}/"
    malformed = f"{g1}documents/no-es-uuid/"
    saved = document.storage_key

    assert a.get(UNASSIGNED).json()["count"] == 1
    assert a.get(g1 + "candidates/").json()["count"] == 1
    assert a.get(link(g1)).json()["included"] is False
    assert change(a, link(g1)).json()["version"] == 2
    assert change(a, link(g1), version=2).json()["version"] == 2
    assert change(a, link(g2)).status_code == 200
    assert change(a, link(g1), version=1, included=False).status_code == 409
    assert (
        a.post(link(g1), {"version": 2, "included": "false"}, format="json").status_code
        == 400
    )
    assert a.get(UNASSIGNED).json()["count"] == 0
    assert a.get(g1 + "candidates/").json()["count"] == 0
    assert [group["document_count"] for group in a.get(GROUPS).json()["results"]] == [
        1,
        1,
    ]
    assert not b.get(GROUPS).json()["results"]

    missing = a.get(malformed)
    for response in (
        a.get(foreign_link),
        change(a, foreign_link),
        b.get(g1),
        b.get(g1 + "candidates/"),
        b.get(link(g1)),
        change(b, link(g1)),
        a.get(f"{g1}documents/{reserved.pk}/"),
        b.get(f"{ROOT}documents/{document.pk}/accepted-reports/"),
    ):
        assert response.status_code == missing.status_code == 404
        assert response.json() == missing.json()
        assert response["Cache-Control"] == "no-store"

    assert change(a, link(g1), version=2, included=False).json()["version"] == 3
    assert a.get(UNASSIGNED).json()["count"] == 0
    assert change(a, link(g2), version=2, included=False).json()["version"] == 3
    assert a.get(UNASSIGNED).json()["results"][0]["id"] == str(document.pk)
    document.refresh_from_db()
    assert document.storage_key == saved
    assert a.get(f"/api/documents/{document.pk}/download/").status_code == 200


def test_projection_of_processing_reports_dates_and_page_boundaries():
    owner, author = user("titular"), user("autor")
    client = api(owner)
    confirmed = make_confirmed(owner, title="Confirmado")
    pending = make_document(owner, title="Por confirmar")
    make_draft(pending)
    Attempt.objects.create(
        document=pending,
        operation_id=uuid.uuid4(),
        expires_at=timezone.now(),
        state="failed",
        artifact_prefix="ficticio",
        source_digest=pending.digest,
    )
    document = make_document(owner, title="Guardado")
    Document.objects.filter(pk=document.pk).update(document_date=None)
    add_reports(owner, author, confirmed, ("accepted", "accepted", "pending"))
    for index in range(20):
        make_document(owner, title=f"Examen ficticio {index}")
    first = client.get(UNASSIGNED).json()
    second = client.get(UNASSIGNED + "?page=2").json()
    entries = first["results"] + second["results"]
    assert first["count"] == second["count"] == len(entries) == 23
    assert len({item["id"] for item in entries}) == 23
    assert entries[-1]["document_date"] is None
    assert client.get(UNASSIGNED + "?page=3").json()["code"] == "invalid_page"
    assert client.get(UNASSIGNED + "?page=1&page=2").json()["code"] == "invalid_page"
    by_id = {row["id"]: row for row in entries}
    assert by_id[str(confirmed.pk)]["confirmed"] is True
    assert by_id[str(confirmed.pk)]["accepted_report_count"] == 2
    assert by_id[str(pending.pk)]["draft_state"] == "pending"
    assert by_id[str(pending.pk)]["attempt_state"] == "failed"
    assert "storage_key" not in entries[0] and "content" not in entries[0]
    reports = client.get(f"{ROOT}documents/{confirmed.pk}/accepted-reports/").json()
    assert reports["count"] == 2
    assert all(
        report["author_reference"]["username"] == "autor"
        for report in reports["results"]
    )
    assert client.get(ROOT).json()["count"] == 3


def test_unavailable_original_keeps_group_and_confirmed_result(settings, tmp_path):
    owner = user("titular")
    client = api(owner)
    document = make_confirmed(owner)
    group = group_uri(create(client).json())
    path = f"{group}documents/{document.pk}/"
    assert change(client, path).json()["included"] is True
    settings.PRIVATE_STORAGE_ROOT = tmp_path / "sin-originales"
    download = client.get(f"/api/documents/{document.pk}/download/")
    assert download.status_code == 503
    assert download.json()["code"] == "original_unavailable"
    detail = client.get(group).json()
    assert detail["count"] == 1 and detail["results"][0]["confirmed"] is True
    assert client.get(path).json()["included"] is True
    assert client.get(ROOT).json()["count"] == 1


def test_session_and_csrf_on_writes():
    owner = user("titular")
    guest = APIClient()
    assert guest.get(GROUPS).status_code == 403
    authenticated = APIClient(enforce_csrf_checks=True)
    authenticated.force_login(owner)
    assert create(authenticated).status_code == 403
    token = authenticated.get("/api/auth/csrf/").json()["csrf_token"]
    response = authenticated.post(
        GROUPS,
        {"name": "Rodilla ficticia", "operation_id": str(uuid.uuid4())},
        format="json",
        HTTP_X_CSRFTOKEN=token,
    )
    assert response.status_code == 201


@pytest.mark.django_db(transaction=True)
def test_concurrent_writes_and_interleaved_detail_read(monkeypatch):
    owner = user("titular")
    client = api(owner)
    first, second = make_document(owner), make_document(owner)
    group = create(client).json()
    detail = group_uri(group)
    paths = [f"{detail}documents/{document.pk}/" for document in [first, second]]
    barrier = Barrier(2)

    def worker(path):
        close_old_connections()
        try:
            barrier.wait(timeout=10)
            return change(api(owner), path).status_code
        finally:
            connection.close()

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(worker, paths)) == [200, 409]
    initial = client.get(detail).json()
    assert initial["treatment"]["version"] == 2 and initial["count"] == 1
    included = initial["results"][0]["id"]
    missing = next(path for path in paths if included not in path)
    read_page = treatment_views.document_page
    updated = False

    def add_remaining():
        close_old_connections()
        try:
            return change(api(owner), missing, 2)
        finally:
            connection.close()

    def interleave(request, query):
        nonlocal updated
        response = read_page(request, query)
        if not updated:
            updated = True
            with ThreadPoolExecutor(1) as pool:
                result = pool.submit(add_remaining).result(timeout=10)
                assert result.status_code == 200
        return response

    monkeypatch.setattr(treatment_views, "document_page", interleave)
    latest = client.get(detail).json()
    assert latest["treatment"]["version"] == 3
    assert latest["count"] == len(latest["results"]) == 2


@pytest.mark.django_db(transaction=True)
def test_additive_migration_preserves_document_and_laboratory():
    owner = user("titular")
    document = make_confirmed(owner)
    prior = LaboratoryRecord.objects.get(document=document).content
    [report] = add_reports(owner, user("autora"), document, ("accepted",))
    executor = MigrationExecutor(connection)
    old = ("health", "0004_healthsummaryvisibility")
    new = [node for node in executor.loader.graph.leaf_nodes() if node[0] == "health"]
    try:
        executor.migrate([old])
        executor = MigrationExecutor(connection)
        executor.migrate(new)
        assert (
            not HistoryTreatment.objects.exists()
            and not TreatmentDocument.objects.exists()
        )
        assert Document.objects.get(pk=document.pk).storage_key == document.storage_key
        assert LaboratoryRecord.objects.get(document=document).content == prior
        persisted_report = Report.objects.get(pk=report.pk)
        assert persisted_report.document_id == document.pk
        assert persisted_report.author_id == report.author_id
        assert persisted_report.state == "accepted"
        client = api(owner)
        group = create(client).json()
        treatment = HistoryTreatment.objects.get(pk=group["id"])
        with pytest.raises(IntegrityError), transaction.atomic():
            HistoryTreatment.objects.create(
                owner=owner,
                name=treatment.name,
                name_key=treatment.name_key,
                creation_id=uuid.uuid4(),
                creation_digest="0" * 64,
            )
        TreatmentDocument.objects.create(treatment=treatment, document=document)
        with pytest.raises(IntegrityError), transaction.atomic():
            TreatmentDocument.objects.create(treatment=treatment, document=document)
    finally:
        MigrationExecutor(connection).migrate(new)


@pytest.mark.django_db(transaction=True)
def test_unassigned_page_does_not_mix_count_and_rows_after_concurrent_association():
    owner = user("titular")
    client = api(owner)
    documents = [make_document(owner) for _ in range(21)]
    group = group_uri(create(client).json())
    path = f"{group}documents/{documents[0].pk}/"
    interleaved = False

    def associate():
        close_old_connections()
        try:
            return change(api(owner), path).status_code
        finally:
            connection.close()

    def before_page(execute, sql, params, many, context):
        nonlocal interleaved
        if not interleaved and "accepted_report_count" in sql and "LIMIT" in sql:
            interleaved = True
            with ThreadPoolExecutor(1) as pool:
                assert pool.submit(associate).result(timeout=10) == 200
        return execute(sql, params, many, context)

    with connection.execute_wrapper(before_page):
        response = client.get(UNASSIGNED + "?page=2")
    assert interleaved
    assert response.status_code == 404 and response.json()["code"] == "invalid_page"
    page = client.get(UNASSIGNED).json()
    assert page["count"] == len(page["results"]) == 20
    assert page["next"] is None


def set_color(client, detail, color, version):
    return client.post(
        f"{detail}color/", {"color": color, "version": version}, format="json"
    )


@pytest.mark.parametrize("color", TREATMENT_COLORS)
def test_color_creation_edit_and_retry_use_confirmed_state(color):
    owner = user("titular")
    a = api(owner)
    operation = uuid.uuid4()
    created = create(a, operation=operation, color=color)
    assert created.status_code == 201
    group = created.json()
    assert group["color"] == color
    detail = group_uri(group)
    next_color = "neutral" if color != "neutral" else "blue"
    edited = set_color(a, detail, next_color, 1)
    assert edited.json() == {**group, "color": next_color, "version": 2}
    assert edited["Cache-Control"] == "no-store"
    assert set_color(a, detail, next_color, 2).json() == edited.json()
    assert set_color(a, detail, next_color, 1).status_code == 409
    assert create(a, operation=operation, color=next_color).status_code == 409
    assert create(a, operation=operation, color=color).json() == edited.json()
    assert a.get(f"{GROUPS}creation/{operation}/").json() == edited.json()
    assert a.get(detail).json()["treatment"] == edited.json()
    assert a.get(GROUPS).json()["results"] == [{**edited.json(), "document_count": 0}]


def test_color_scope_strict_contract_and_preservation():
    owner, other = user("titular"), user("otra")
    a, b = api(owner), api(other)
    assert create(a, color="#024671").status_code == 400
    first = create(a, color="green").json()
    second = create(a, "Vista", color="yellow").json()
    detail = group_uri(first)
    saved = make_document(owner)
    membership = f"{detail}documents/{saved.pk}/"
    assert change(a, membership).json()["color"] == "green"
    for invalid in (None, True, ["blue"], "BLUE", " green"):
        assert set_color(a, detail, invalid, 2).status_code == 400
    assert b.get(detail).status_code == 404
    missing = set_color(b, detail, "violet", 2)
    assert missing.status_code == 404 and missing.json()["code"] == "not_found"
    assert b.get(GROUPS).json()["results"] == []
    csrf_client = APIClient(enforce_csrf_checks=True)
    password = "Clave-Ficticia-Color-021!"
    owner.set_password(password)
    owner.save(update_fields=["password"])
    token = csrf_client.get("/api/auth/csrf/").json()["csrf_token"]
    login = csrf_client.post(
        "/api/auth/login/",
        {"email": owner.email, "password": password},
        format="json",
        HTTP_X_CSRFTOKEN=token,
    )
    assert login.status_code == 204
    assert csrf_client.get("/api/auth/session/").json() == {"authenticated": True}
    rejected = set_color(csrf_client, detail, "blue", 2)
    assert rejected.status_code == 403 and rejected.json()["code"] == "csrf_failed"
    assert csrf_client.get(detail).json()["treatment"] == {**first, "version": 2}

    assert set_color(a, detail, "violet", 2).json()["version"] == 3
    response = a.post(detail, {"name": "Cambio", "version": 2}, format="json")
    assert response.status_code == 409
    response = a.post(detail, {"name": "Cambio", "version": 3}, format="json")
    assert response.json()["color"] == "violet"
    assert a.get(membership).json()["included"] is True
    assert a.get(group_uri(second)).json()["treatment"] == second
    with pytest.raises(IntegrityError), transaction.atomic():
        HistoryTreatment.objects.filter(pk=first["id"]).update(color="invalid")


@pytest.mark.django_db(transaction=True)
def test_color_migration_preserves_legacy_retry_links_and_version():
    owner = user("titular")
    saved = make_document(owner)
    operation = uuid.uuid4()
    name = "Tratamiento previo"
    executor = MigrationExecutor(connection)
    old = ("health", "0005_historytreatment_treatmentdocument_and_more")
    new = ("health", "0006_history_treatment_color")
    try:
        executor.migrate([old])
        apps = executor.loader.project_state([old]).apps
        previous = apps.get_model("health", "HistoryTreatment").objects.create(
            owner_id=owner.pk,
            name=name,
            name_key=name.casefold(),
            version=4,
            creation_id=operation,
            creation_digest=hashlib.sha256(name.encode()).hexdigest(),
        )
        apps.get_model("health", "TreatmentDocument").objects.create(
            treatment_id=previous.pk,
            document_id=saved.pk,
        )
        MigrationExecutor(connection).migrate([new])
        client = api(owner)
        retry = create(client, name, operation)
        assert retry.status_code == 200
        group = retry.json()
        assert group == {
            "id": str(previous.pk),
            "name": name,
            "color": "neutral",
            "version": 4,
        }
        detail = group_uri(group)
        assert set_color(client, detail, "blue", 4).json()["color"] == "blue"
        assert create(client, name, operation).json()["color"] == "blue"
        assert client.get(detail).json()["results"][0]["id"] == str(saved.pk)
    finally:
        MigrationExecutor(connection).migrate([new])
