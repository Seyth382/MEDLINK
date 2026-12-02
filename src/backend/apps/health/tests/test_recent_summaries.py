import uuid
from datetime import datetime, timedelta
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import OperationalError
from django.utils import timezone
from rest_framework.test import APIClient

from apps.documents.models import Document
from apps.health.models import HealthSummaryVisibility, LaboratoryRecord
from apps.profiles.discovery import save_username
from apps.reports.tests.test_reports import command, contribute, create
from apps.sharing.tests.test_sharing import grant, values

from .history_data import make_confirmed, make_document, make_draft

pytestmark = pytest.mark.django_db
EXAMS = "/api/history/exams/summary/"
ACTIVITY = "/api/history/activity/summary/"


@pytest.fixture(autouse=True)
def isolated_storage(settings, tmp_path):
    settings.PRIVATE_STORAGE_ROOT = tmp_path


def account(username):
    user = get_user_model().objects.create_user(f"{username}@example.test")
    save_username(user, 0, uuid.uuid4(), username)
    return user


def session(user):
    client = APIClient()
    client.force_login(user)
    return client


def allow_report(document, owner_name, author_name):
    data = grant(
        document,
        document.owner,
        values(owner_username=owner_name, recipient_username=author_name),
    )
    permission = data["access"]["id"]
    response = contribute(
        document.owner,
        permission,
        owner_username=owner_name,
        recipient_username=author_name,
    )
    assert response.status_code == 200, response.data
    return permission


def test_exam_summary_matches_list_with_ties_and_pending_processing():
    owner = account("examenes")
    client = session(owner)
    exams = [
        make_document(owner, "examen", f"Examen ficticio {index}", uuid.UUID(int=index))
        for index in range(1, 6)
    ]
    make_draft(exams[-1])
    uploaded = timezone.now() - timedelta(days=1)
    Document.objects.filter(pk__in=[exam.pk for exam in exams]).update(
        uploaded_at=uploaded
    )
    failed = make_document(owner, "examen")
    Document.objects.filter(pk=failed.pk).update(state="failed")
    make_document(owner, "receta")

    response = client.get(EXAMS)
    assert response.status_code == 200
    rows = response.json()["results"]
    full_rows = client.get("/api/history/exams/").json()["results"]
    assert len(full_rows) == 5
    assert rows == [
        {
            "id": str(exam.pk),
            "title": exam.title,
            "uploaded_at": uploaded.isoformat().replace("+00:00", "Z"),
        }
        for exam in reversed(exams[-3:])
    ]
    assert [row["id"] for row in rows] == [item["id"] for item in full_rows[:3]]


def test_activity_limits_global_order_and_uses_report_acceptance_time():
    owner = account("titular")
    author = account("autora")
    client = session(owner)
    exam = make_confirmed(
        owner, value="2000-09-01", category="examen", doc_id=uuid.UUID(int=1)
    )
    other = make_document(owner, title="Empate ficticio", doc_id=uuid.UUID(int=2))
    older = [make_document(owner) for _ in range(6)]
    past = timezone.now() - timedelta(days=4)
    for index, document in enumerate(older):
        Document.objects.filter(pk=document.pk).update(
            uploaded_at=past + timedelta(minutes=index)
        )
    make_draft(other)
    failed = make_document(owner)
    Document.objects.filter(pk=failed.pk).update(state="failed")

    permission = allow_report(exam, "titular", "autora")
    people = (owner, author)
    report = create(people, permission, "submit", report_date="2000-01-01")
    for action, actor in (("reject", owner), ("withdraw", author)):
        excluded = create(people, permission, "submit", title=f"Ficticio {action}")
        assert command(actor, excluded, action).status_code == 200
    assert all(
        row["kind"] != "report_accepted"
        for row in client.get(ACTIVITY).json()["results"]
    )

    accepted = command(owner, report, "accept")
    assert accepted.status_code == 200
    at = accepted.json()["report"]["decided_at"]
    instant = datetime.fromisoformat(at)
    Document.objects.filter(pk__in=[exam.pk, other.pk]).update(uploaded_at=instant)
    LaboratoryRecord.objects.filter(document=exam).update(confirmed_at=instant)
    rows = client.get(ACTIVITY).json()["results"]
    assert rows[:4] == [
        {"kind": kind, "id": str(resource_id), "title": title, "occurred_at": at}
        for kind, resource_id, title in [
            ("document_saved", other.pk, other.title),
            ("document_saved", exam.pk, exam.title),
            ("report_accepted", report["id"], report["title"]),
            ("results_confirmed", exam.pk, exam.title),
        ]
    ]
    assert len(rows) == 5 and rows[4]["id"] == str(older[-1].pk)


def test_summaries_are_private_with_shares_and_visible_health():
    first = account("primera")
    second = account("segunda")
    first_exam = make_confirmed(first, category="examen", title="Examen de primera")
    second_exam = make_confirmed(second, category="examen", title="Examen de segunda")
    records = []
    for owner, author, exam, owner_name, author_name in [
        (first, second, first_exam, "primera", "segunda"),
        (second, first, second_exam, "segunda", "primera"),
    ]:
        HealthSummaryVisibility.objects.create(owner=owner)
        report = create(
            (owner, author),
            allow_report(exam, owner_name, author_name),
            "submit",
        )
        assert command(owner, report, "accept").status_code == 200
        records.append((owner, author, exam, report["id"]))

    for owner, author, exam, report_id in records:
        client = session(owner)
        query = f"?owner={author.pk}&limit=100&category=receta&kind=other"
        exams = client.get(EXAMS + query)
        activity = client.get(ACTIVITY + query)
        assert exams.status_code == activity.status_code == 200
        assert exams["Cache-Control"] == activity["Cache-Control"] == "no-store"
        assert [row["id"] for row in exams.json()["results"]] == [str(exam.pk)]
        assert {(row["kind"], row["id"]) for row in activity.json()["results"]} == {
            ("document_saved", str(exam.pk)),
            ("results_confirmed", str(exam.pk)),
            ("report_accepted", report_id),
        }


@pytest.mark.parametrize(
    "url,lookup",
    [(EXAMS, "exams_views.recent_exams"), (ACTIVITY, "views.recent_activity")],
)
def test_no_session_empty_and_unavailable(url, lookup):
    owner = account("vacia")
    client = session(owner)
    response = client.get(url)
    assert response.status_code == 200
    assert response.json() == {"results": []}
    assert response["Cache-Control"] == "no-store"
    assert client.post(url, {}, format="json").status_code == 405

    with patch(f"apps.health.{lookup}", side_effect=OperationalError):
        response = client.get(url)
    assert response.status_code == 503
    assert response.json()["code"] == "unavailable"
    assert response["Cache-Control"] == "no-store"

    owner.is_active = False
    owner.save(update_fields=["is_active"])
    for visitor in (APIClient(), client):
        response = visitor.get(url)
        assert response.status_code == 403
        assert response.json()["code"] == "session_required"
        assert response["Cache-Control"] == "no-store"
