import copy
import uuid
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import OperationalError, connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework.test import APIClient

from apps.documents.models import Document
from apps.health.history import own_history
from apps.health.models import LaboratoryRecord
from apps.processing.models import Attempt, Draft, ExecutionSlot, ProcessingState

from .history_data import confirm_draft, make_confirmed, make_document, make_draft

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def isolated(settings, tmp_path):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    ExecutionSlot.objects.get_or_create(pk=1)


@pytest.fixture
def owner():
    return get_user_model().objects.create_user("historial@example.test")


@pytest.fixture
def client(owner):
    client = APIClient()
    client.force_authenticate(owner)
    return client


def test_summary_categories_exclusions_and_dates(client, owner):
    documents = [
        make_confirmed(owner, mode, value, category=category)
        for category, mode, value in [
            ("examen", "extracted", "2026-11-01"),
            ("receta", "corrected", "2026-10-01"),
            ("informe", "absent", None),
            ("otro", "unresolved", None),
        ]
    ]
    # Documentos, negativos, borradores e intentos no generan antecedentes.
    make_document(owner)
    pending = make_document(owner)
    make_draft(pending)
    discarded = make_document(owner)
    draft = make_draft(discarded)
    draft.state = "discarded"
    draft.save()
    failed = make_document(owner)
    attempt = make_draft(failed).attempt
    attempt.state = "failed"
    attempt.proposal = None
    attempt.save()
    response = client.get("/api/history/")
    assert response.status_code == 200
    assert response["Cache-Control"] == "no-store"
    data = response.json()
    assert data["count"] == 4
    entries = data["results"]
    assert [e["document_id"] for e in entries[:2]] == [str(d.pk) for d in documents[:2]]
    assert {e["date_mode"] for e in entries} == {
        "extracted",
        "corrected",
        "absent",
        "unresolved",
    }
    for entry in entries:
        assert set(entry) == {
            "entry_type",
            "entry_id",
            "document_id",
            "title",
            "emission_date",
            "date_mode",
            "result_count",
            "confirmed_at",
        }
        assert entry["result_count"] == 1
        assert entry["emission_date"] != "2001-01-01"


@pytest.mark.parametrize("dated_count", [19, 21])
def test_global_order_and_page_boundaries(client, owner, dated_count):
    timestamp = timezone.now() - timedelta(days=1)
    expected = []
    # Empates en emisión y confirmación fuerzan desempate UUID en fronteras.
    for index in range(45):
        doc = make_confirmed(
            owner,
            "extracted"
            if index < dated_count
            else "absent"
            if index % 2
            else "unresolved",
            "2026-10-01",
            doc_id=uuid.UUID(int=index + 1),
        )
        LaboratoryRecord.objects.filter(pk=doc.pk).update(confirmed_at=timestamp)
        expected.append(str(doc.pk))
    # El desempate por confirmación tiene precedencia sobre el UUID.
    LaboratoryRecord.objects.filter(pk=uuid.UUID(int=1)).update(
        confirmed_at=timestamp + timedelta(hours=1)
    )
    expected = [
        expected[0],
        *reversed(expected[1:dated_count]),
        *reversed(expected[dated_count:]),
    ]
    collected = []
    for page in (1, 2, 3):
        data = client.get(f"/api/history/?page={page}").json()
        assert data["count"] == 45
        assert len(data["results"]) == (5 if page == 3 else 20)
        assert bool(data["previous"]) == (page > 1)
        assert bool(data["next"]) == (page < 3)
        collected.extend(e["document_id"] for e in data["results"])
    assert collected == expected
    assert len(set(collected)) == 45


@pytest.mark.parametrize(
    "page", ["0", "-1", "1.2", "last", "", "abc", "2", "1&page=2", "9" * 5000]
)
def test_invalid_page_is_not_empty(client, page):
    response = client.get(f"/api/history/?page={page}")
    assert response.status_code == 404
    assert response.json()["code"] == "invalid_page"
    assert response["Cache-Control"] == "no-store"


def test_empty_unavailable_methods_and_health_probe(client):
    assert client.get("/api/history/").json() == {
        "count": 0,
        "next": None,
        "previous": None,
        "results": [],
    }
    with patch("apps.health.views.own_history", side_effect=OperationalError):
        response = client.get("/api/history/")
    assert response.status_code == 503
    assert response.json()["code"] == "unavailable"
    assert response["Cache-Control"] == "no-store"
    for method in ("post", "put", "patch", "delete"):
        assert (
            getattr(client, method)("/api/history/", {}, format="json").status_code
            == 405
        )
    assert client.get("/api/health/").status_code == 200
    assert not LaboratoryRecord.objects.exists()


def test_owner_filter_session_and_staff_have_no_clinical_privilege(client, owner):
    own = make_confirmed(owner)
    other = get_user_model().objects.create_user(
        "otra@example.test", is_staff=True, is_superuser=True
    )
    foreign = make_confirmed(other)
    anonymous = APIClient()
    denied = anonymous.get("/api/history/")
    assert denied.status_code == 403
    assert denied.json()["code"] == "session_required"
    assert denied["Cache-Control"] == "no-store"
    for user, expected, inaccessible in ((owner, own, foreign), (other, foreign, own)):
        client.force_authenticate(user)
        data = client.get(
            f"/api/history/?owner={inaccessible.owner_id}&page_size=500"
        ).json()
        assert data["count"] == 1
        assert data["results"][0]["document_id"] == str(expected.pk)
        missing = uuid.uuid4()
        for suffix in ("", "processing/", "download/"):
            bad = client.get(f"/api/documents/{inaccessible.pk}/{suffix}")
            absent = client.get(f"/api/documents/{missing}/{suffix}")
            assert bad.status_code == absent.status_code == 404
            assert bad.json() == absent.json()


def persisted():
    return {
        model.__name__: list(model.objects.order_by("pk").values())
        for model in (Document, LaboratoryRecord, Attempt, Draft, ProcessingState)
    }


def test_sql_bounded_projection_no_file_or_processing_and_no_mutation(client, owner):
    for _ in range(23):
        make_confirmed(owner)
    before = copy.deepcopy(persisted())
    with (
        patch("apps.processing.services.snapshot", side_effect=AssertionError),
        patch("apps.processing.services.reconcile", side_effect=AssertionError),
        patch("apps.documents.storage.private_storage", side_effect=AssertionError),
        CaptureQueriesContext(connection) as queries,
    ):
        response = client.get("/api/history/?page=2")
    assert response.status_code == 200
    assert len(response.json()["results"]) == 3
    assert len(queries) == 3  # disponibilidad, count y una proyección paginada
    sql = queries[-1]["sql"]
    assert "LIMIT 3 OFFSET 20" in sql
    assert "NULLS LAST" in sql
    assert "jsonb_path_query_array" in sql and "jsonb_array_length" in sql
    assert "UNION ALL" in sql
    assert set(own_history(owner).query.selected) == {
        "entry_type",
        "entry_id",
        "author_reference",
        "document_id",
        "title",
        "emission_date",
        "date_mode",
        "result_count",
        "confirmed_at",
    }
    assert list(own_history(owner).query.values_select) == [
        "document_id",
        "confirmed_at",
    ]
    assert persisted() == before


def test_confirmed_source_unavailable_readonly_and_new_confirmation(client, owner):
    doc = make_confirmed(owner, "corrected", "2026-11-10")
    initial = persisted()
    first = client.get("/api/history/").json()
    with patch("apps.processing.services.source_bytes", side_effect=OSError):
        # El historial ni siquiera intenta consultar la fuente.
        assert client.get("/api/history/").json() == first
    from apps.documents.storage import private_storage

    storage = private_storage()
    path = storage.path(doc.storage_key)
    path = Path(path)
    original = path.read_bytes()
    path.rename(path.with_suffix(".unavailable"))
    try:
        snapshot = client.get(f"/api/documents/{doc.pk}/processing/").json()
        assert (
            snapshot["confirmed"]["content"]["emission_date"]["value"] == "2026-11-10"
        )
        assert snapshot["source_status"] == "original_unavailable"
        assert client.get(f"/api/documents/{doc.pk}/download/").status_code == 503
        assert client.get("/api/history/").json() == first
    finally:
        path.with_suffix(".unavailable").rename(path)
    download = client.get(f"/api/documents/{doc.pk}/download/")
    assert b"".join(download.streaming_content) == original
    assert persisted() == initial
    pending = make_document(owner)
    draft = make_draft(pending, "extracted", "2026-11-11")
    assert client.get("/api/history/").json()["count"] == 1
    confirm_draft(pending, draft)
    updated = client.get("/api/history/").json()
    assert updated["count"] == 2
    assert updated["results"][0]["document_id"] == str(pending.pk)
