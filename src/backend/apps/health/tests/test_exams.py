import uuid

import pytest
from django.contrib.auth import get_user_model
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework.test import APIClient

from apps.documents.models import Document
from apps.health.exams import own_exams
from apps.health.models import HistoryTreatment, TreatmentDocument
from apps.health.tests.history_data import make_confirmed, make_document
from apps.sharing.models import DocumentAccess

pytestmark = pytest.mark.django_db
URL = "/api/history/exams/"


@pytest.fixture(autouse=True)
def isolated(settings, tmp_path):
    settings.PRIVATE_STORAGE_ROOT = tmp_path


def account(name):
    return get_user_model().objects.create_user(f"{name}@example.test")


def group(owner, name):
    return HistoryTreatment.objects.create(
        owner=owner,
        name=name,
        name_key=name.casefold(),
        creation_id=uuid.uuid4(),
        creation_digest="a" * 64,
    )


def api(owner):
    client = APIClient()
    client.force_authenticate(owner)
    return client


def test_selection_associations_and_processing():
    owner, other = account("owner"), account("other")
    exam = make_confirmed(owner, category="examen")
    exam.document_date = None
    exam.save(update_fields=["document_date"])
    for category in ["receta", "informe", "otro"]:
        make_document(owner, category)
    for state in ["reserved", "failed"]:
        doc = make_document(owner, "examen")
        doc.state = state
        doc.save(update_fields=["state"])
    foreign = make_document(other, "examen")
    DocumentAccess.objects.create(
        document=foreign,
        recipient=owner,
        state="granted",
        granted_at=timezone.now(),
        updated_at=timezone.now(),
        owner_reference={},
        recipient_reference={},
    )
    groups = [group(owner, "B control"), group(owner, "A control")]
    for treatment in groups:
        TreatmentDocument.objects.create(document=exam, treatment=treatment)
    TreatmentDocument.objects.create(document=exam, treatment=group(other, "Privado"))
    response = api(owner).get(URL)
    assert response.status_code == 200
    assert response["Cache-Control"] == "no-store"
    assert response.data["count"] == 1
    row = response.data["results"][0]
    assert row["confirmed"] is True and row["document_date"] is None
    assert [x["name"] for x in row["treatments"]] == ["A control", "B control"]
    assert "storage_key" not in row and "original_name" not in row
    groups[0].name = "Nuevo nombre"
    groups[0].save(update_fields=["name"])
    assert any(
        t["name"] == "Nuevo nombre"
        for t in api(owner).get(URL).data["results"][0]["treatments"]
    )
    TreatmentDocument.objects.filter(document=exam, treatment__owner=owner).delete()
    assert api(owner).get(URL).data["results"][0]["treatments"] == []


def test_pagination_contract_and_order():
    owner = account("pages")
    docs = [make_document(owner, "examen") for _ in range(22)]
    Document.objects.filter(owner=owner).update(uploaded_at=docs[0].uploaded_at)
    expected = sorted([str(d.pk) for d in docs], reverse=True)
    client = api(owner)
    first = client.get(URL).data
    second = client.get(URL + "?page=2").data
    assert first["count"] == second["count"] == 22
    assert [r["id"] for r in first["results"] + second["results"]] == expected
    for query in [
        "page=0",
        "page=-1",
        "page=x",
        "page=3",
        "page=1&page=2",
        "page=9007199254740992",
    ]:
        response = client.get(URL + "?" + query)
        assert response.status_code == 404 and response.data["code"] == "invalid_page"
    assert (
        client.get(URL + "?owner=other&category=otro&page_size=1").data["count"] == 22
    )
    for method in ["post", "put", "patch", "delete"]:
        assert getattr(client, method)(URL, {}, format="json").status_code == 405
    assert Document.objects.filter(owner=owner).count() == 22


def test_empty_session_and_storage_independence(monkeypatch):
    owner = account("empty")
    client = api(owner)
    assert client.get(URL).data == {
        "count": 0,
        "next": None,
        "previous": None,
        "results": [],
    }
    assert APIClient().get(URL).status_code == 403
    exam = make_document(owner, "examen")
    monkeypatch.setattr(
        "apps.documents.delivery.open_original",
        lambda *args: (_ for _ in ()).throw(OSError()),
    )
    with CaptureQueriesContext(connection) as queries:
        rows = list(own_exams(owner))
    assert len(queries) == 1
    assert len(rows) == 1 and rows[0]["id"] == exam.pk
    assert rows[0]["treatments"] == [] and rows[0]["confirmed"] is False


def test_real_session_and_inactive_account():
    owner = account("session")
    owner.set_password("Ficticia-larga-2026")
    owner.save()
    client = APIClient()
    assert client.login(email=owner.email, password="Ficticia-larga-2026")
    assert client.get(URL).status_code == 200
    owner.is_active = False
    owner.save()
    assert client.get(URL).status_code == 403


@pytest.mark.django_db(transaction=True)
def test_page_keeps_associations_from_one_statement_during_concurrent_change():
    from concurrent.futures import ThreadPoolExecutor

    from django.db import close_old_connections, transaction

    owner = account("concurrent-exams")
    exam = make_document(owner, "examen")
    first, second = group(owner, "A anterior"), group(owner, "B anterior")
    for treatment in (first, second):
        TreatmentDocument.objects.create(document=exam, treatment=treatment)

    def change():
        close_old_connections()
        try:
            with transaction.atomic():
                HistoryTreatment.objects.filter(pk=first.pk).update(name="A nuevo")
                TreatmentDocument.objects.filter(
                    document=exam, treatment=second
                ).delete()
        finally:
            close_old_connections()

    changed = False

    def interleave(execute, sql, params, many, context):
        nonlocal changed
        result = execute(sql, params, many, context)
        if not changed and "OVER" in sql and "health_historytreatment" in sql:
            changed = True
            with ThreadPoolExecutor(max_workers=1) as pool:
                pool.submit(change).result(timeout=10)
        return result

    with connection.execute_wrapper(interleave):
        response = api(owner).get(URL)
    assert changed and response.status_code == 200
    assert response.data["count"] == 1
    assert [g["name"] for g in response.data["results"][0]["treatments"]] == [
        "A anterior",
        "B anterior",
    ]
    current = api(owner).get(URL).data["results"][0]
    assert [g["name"] for g in current["treatments"]] == ["A nuevo"]


def test_database_failure_is_not_an_empty_collection(monkeypatch):
    from django.db import OperationalError

    def unavailable(*args):
        raise OperationalError("Fallo ficticio")

    monkeypatch.setattr("apps.health.exams_views.own_exams", unavailable)
    response = api(account("unavailable")).get(URL)
    assert response.status_code == 503
    assert response.data["code"] == "unavailable"
    assert "results" not in response.data
    assert response["Cache-Control"] == "no-store"
