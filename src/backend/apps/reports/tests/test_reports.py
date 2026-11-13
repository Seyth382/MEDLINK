import copy
import uuid
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.db import DatabaseError, IntegrityError, connection, transaction
from django.db.models.deletion import ProtectedError
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient

from apps.documents.storage import private_storage
from apps.health.tests.history_data import make_confirmed
from apps.profiles.discovery import save_username
from apps.reports.models import Report, ReportOperation
from apps.sharing.models import AccessOperation, DocumentAccess
from apps.sharing.tests.test_sharing import (
    RAW,
    api,
    grant,
    make_document,
    revoke,
    threaded,
    values,
)

pytestmark = pytest.mark.django_db


def contribute(owner, access_id, version=1, enable=True, **changes):
    body = (
        values(version, **changes)
        if enable
        else {
            "version": version,
            "operation_id": str(uuid.uuid4()),
            **changes,
        }
    )
    action = "grant" if enable else "revoke"
    return api(owner).post(
        f"/api/sharing/accesses/{access_id}/contribution/{action}/",
        body,
        format="json",
    )


@pytest.fixture
def permission(people, document):
    access_id = grant(document, people[0])["access"]["id"]
    response = contribute(people[0], access_id)
    assert response.status_code == 200, response.data
    return access_id


def creation(permission, action="save", **changes):
    return {
        "access_id": str(permission),
        "version": 0,
        "operation_id": str(uuid.uuid4()),
        "correction_of": None,
        "action": action,
        "title": "Informe ficticio",
        "content": "Primer párrafo ficticio.\n\nSegundo párrafo <b>como texto</b>.",
        "report_date": None,
        **changes,
    }


def create(people, permission, action="save", **changes):
    response = api(people[1]).post(
        "/api/reports/own/", creation(permission, action, **changes), format="json"
    )
    assert response.status_code == 200, response.data
    return response.data["report"]


def command(user, report, action, **changes):
    body = {"version": report["version"], "operation_id": str(uuid.uuid4()), **changes}
    if action in ["save", "submit"]:
        body = {
            "title": report["title"],
            "content": report["content"],
            "report_date": report["report_date"],
            **body,
        }
    group = "received" if action in ["accept", "reject"] else "own"
    return api(user).post(
        f"/api/reports/{group}/{report['id']}/{action}/", body, format="json"
    )


def test_contribution_separate_replay_withdraw_revoke_regrant(people, document):
    owner, author, _ = people
    initial = grant(document, owner)
    access_id = initial["access"]["id"]
    assert not initial["access"]["contribution_enabled"]
    assert (
        api(author)
        .post("/api/reports/own/", creation(access_id), format="json")
        .status_code
        == 404
    )
    original = copy.deepcopy(initial["access"])
    enabled = contribute(owner, access_id)
    assert enabled.status_code == 200
    current = enabled.data["access"]
    assert current["version"] == 2 and current["contribution_enabled"]
    for key in ["granted_at", "owner_reference", "recipient_reference"]:
        assert original[key] == current[key]
    assert contribute(owner, access_id, 1).status_code == 409
    removed = contribute(owner, access_id, 2, False)
    assert removed.status_code == 200 and removed.data["access"]["state"] == "granted"
    replay = contribute(owner, access_id, operation_id=enabled.data["operation_id"])
    assert (
        replay.status_code == 200 and not replay.data["access"]["contribution_enabled"]
    )
    assert contribute(owner, access_id, 3).status_code == 200
    assert revoke(owner, access_id, 4).status_code == 200
    assert not DocumentAccess.objects.get().contribution_enabled
    result = grant(document, owner, values(5))
    assert (
        result["access"]["version"] == 6
        and not result["access"]["contribution_enabled"]
    )


@pytest.mark.parametrize(
    "mutation",
    [
        "owner_username",
        "recipient_username",
        "inactive_author",
        "inactive_owner",
        "withdraw_owner",
        "withdraw_author",
    ],
)
def test_stale_contribution_selection_cannot_expand(people, document, mutation):
    owner, author, _ = people
    access_id = grant(document, owner)["access"]["id"]
    changes = {}
    if mutation.endswith("username"):
        changes[mutation] = "obsoleto"
    elif mutation.startswith("inactive"):
        get_user_model().objects.filter(
            pk=(author if mutation == "inactive_author" else owner).pk
        ).update(is_active=False)
    else:
        save_username(
            author if mutation == "withdraw_author" else owner, 1, uuid.uuid4(), None
        )
    response = contribute(owner, access_id, **changes)
    assert response.status_code in [404, 409]
    assert not DocumentAccess.objects.get().contribution_enabled
    assert AccessOperation.objects.count() == 1


def test_private_draft_save_after_revocation_and_lost_creation(people, permission):
    body = creation(permission, title="", content="")
    client = api(people[1])
    first = client.post("/api/reports/own/", body, format="json")
    assert first.status_code == 200
    report = first.data["report"]
    assert api(people[0]).get("/api/reports/received/").data["count"] == 0
    for user in [people[0], people[2]]:
        for group in ["own", "received"]:
            response = api(user).get(f"/api/reports/{group}/{report['id']}/")
            absent = api(user).get(f"/api/reports/{group}/{uuid.uuid4()}/")
            assert response.status_code == absent.status_code == 404
            assert response.data == absent.data
    revoke(people[0], permission, 2)
    get_user_model().objects.filter(pk=people[0].pk).update(is_active=False)
    repeated = client.post("/api/reports/own/", body, format="json")
    assert repeated.status_code == 200 and repeated.data["report"]["id"] == report["id"]
    assert Report.objects.count() == ReportOperation.objects.count() == 1
    saved = command(people[1], report, "save", content="Edición conservada")
    assert saved.status_code == 200
    assert (
        command(
            people[1], saved.data["report"], "submit", title="Título ficticio"
        ).status_code
        == 404
    )
    recovered = client.get(f"/api/reports/operations/{first.data['operation_id']}/")
    assert (
        recovered.status_code == 200
        and recovered.data["report"]["content"] == "Edición conservada"
    )
    assert (
        api(people[0])
        .get(f"/api/reports/operations/{first.data['operation_id']}/")
        .status_code
        == 404
    )
    assert command(people[1], report, "save").status_code == 409


@pytest.mark.parametrize(
    "changes",
    [
        {"title": " "},
        {"content": "\n "},
        {"title": "x" * 161},
        {"content": "x" * 10001},
        {"report_date": "2026-02-30"},
        {"report_date": "ayer"},
        {"title": 3},
        {"content": ["texto"]},
        {"author": 1},
        {"owner": 1},
        {"state": "accepted"},
        {"version": True},
        {"version": "0"},
        {"operation_id": "bad"},
    ],
)
def test_submission_strict_validation_no_partial_persistence(
    people, permission, changes
):
    response = api(people[1]).post(
        "/api/reports/own/", creation(permission, "submit", **changes), format="json"
    )
    assert response.status_code == 400
    assert not Report.objects.exists() and not ReportOperation.objects.exists()


def test_limits_trim_plain_text_and_sent_immutable(people, permission):
    report = create(
        people,
        permission,
        "submit",
        title="  " + "x" * 160 + "  ",
        content=" \n" + "y" * 10000 + "\n  ",
        report_date="2026-01-02",
    )
    assert report["title"] == "x" * 160 and report["content"] == "y" * 10000
    assert report["report_date"] == "2026-01-02" and report["state"] == "pending"
    assert command(people[1], report, "save", content="otro").status_code == 409
    assert command(people[1], report, "submit", content="otro").status_code == 409
    assert api(people[0]).get("/api/history/").data["count"] == 0
    listing = api(people[0]).get("/api/reports/received/")
    assert "content" not in listing.data["results"][0]
    assert (
        api(people[0]).get(f"/api/reports/received/{report['id']}/").data["content"]
        == report["content"]
    )


@pytest.mark.parametrize(
    "decision,state",
    [("accept", "accepted"), ("reject", "rejected"), ("withdraw", "withdrawn")],
)
def test_terminal_decisions_authorization_and_permanence(
    people, permission, decision, state
):
    report = create(people, permission, "submit")
    actor = people[1] if decision == "withdraw" else people[0]
    for other in [people[2], people[0] if actor == people[1] else people[1]]:
        response = command(other, report, decision)
        assert response.status_code == 404
    result = command(actor, report, decision)
    assert result.status_code == 200 and result.data["report"]["state"] == state
    current = result.data["report"]
    for action in ["accept", "reject", "withdraw", "save", "submit"]:
        assert (
            command(
                people[0] if action in ["accept", "reject"] else people[1],
                current,
                action,
            ).status_code
            == 409
        )
    history = api(people[0]).get("/api/history/")
    assert history.data["count"] == (1 if decision == "accept" else 0)
    if decision == "accept":
        entry = history.data["results"][0]
        assert entry["entry_type"] == "report" and entry["entry_id"] == report["id"]
        assert entry["emission_date"] is None and "result_count" not in entry
    repeated = command(
        actor, report, decision, operation_id=result.data["operation_id"]
    )
    assert repeated.status_code == 200 and ReportOperation.objects.count() == 2
    assert (
        command(
            actor, current, decision, operation_id=result.data["operation_id"]
        ).status_code
        == 409
    )


def test_revoked_inactive_author_can_be_resolved_and_source_missing(
    people, document, permission
):
    report = create(people, permission, "submit")
    revoke(people[0], permission, 2)
    get_user_model().objects.filter(pk=people[1].pk).update(is_active=False)
    private_storage().delete(document.storage_key)
    result = command(people[0], report, "accept")
    assert result.status_code == 200
    assert (
        api(people[0]).get(f"/api/reports/received/{report['id']}/").data["content"]
        == report["content"]
    )
    assert (
        api(people[0]).get(f"/api/documents/{document.pk}/download/").status_code == 503
    )
    assert api(people[0]).get("/api/history/").data["count"] == 1
    get_user_model().objects.filter(pk=people[1].pk).update(is_active=True)
    own = api(people[1]).get(f"/api/reports/own/{report['id']}/")
    assert own.status_code == 200 and own.data["state"] == "accepted"
    assert api(people[1]).get(f"/api/sharing/received/{permission}/").status_code == 404


def test_withdraw_without_access_and_inactive_owner(people, permission):
    report = create(people, permission, "submit")
    revoke(people[0], permission, 2)
    get_user_model().objects.filter(pk=people[0].pk).update(is_active=False)
    assert command(people[1], report, "withdraw").status_code == 200
    assert api(people[1]).get("/api/reports/own/").data["count"] == 1


def test_username_withdrawal_keeps_habilitation_and_submission(people, permission):
    for user in people[:2]:
        save_username(user, 1, uuid.uuid4(), None)
    report = create(people, permission, "submit")
    assert report["owner_reference"]["username"] == "titular"
    assert report["author_reference"]["username"] == "destino"
    assert command(people[0], report, "accept").status_code == 200
    assert contribute(people[0], permission, 2, False).status_code == 200


def test_owner_inactivity_suspends_submit_without_reviving_revoked(people, permission):
    report = create(people, permission)
    get_user_model().objects.filter(pk=people[0].pk).update(is_active=False)
    assert command(people[1], report, "submit").status_code == 404
    assert command(people[1], report, "save").status_code == 200
    get_user_model().objects.filter(pk=people[0].pk).update(is_active=True)
    report = api(people[1]).get(f"/api/reports/own/{report['id']}/").data
    assert command(people[1], report, "submit").status_code == 200
    revoke(people[0], permission, 2)
    for active in [False, True]:
        get_user_model().objects.filter(pk=people[0].pk).update(is_active=active)
        assert (
            api(people[1])
            .post("/api/reports/own/", creation(permission, "submit"), format="json")
            .status_code
            == 404
        )


def test_corrections_independent_same_author_document_and_no_draft_links(
    people, permission
):
    draft = create(people, permission)
    assert (
        api(people[1])
        .post(
            "/api/reports/own/",
            creation(permission, correction_of=draft["id"]),
            format="json",
        )
        .status_code
        == 404
    )
    first = command(people[1], draft, "submit").data["report"]
    assert command(people[0], first, "accept").status_code == 200
    second = create(
        people,
        permission,
        "submit",
        correction_of=first["id"],
        content="Corrección ficticia",
    )
    assert command(people[0], second, "accept").status_code == 200
    assert Report.objects.filter(state="accepted").count() == 2
    assert api(people[0]).get("/api/history/").data["count"] == 2
    other_doc = make_document(people[0], RAW + b"otro")
    other_access = grant(other_doc, people[0])["access"]["id"]
    contribute(people[0], other_access)
    assert (
        api(people[1])
        .post(
            "/api/reports/own/",
            creation(other_access, correction_of=first["id"]),
            format="json",
        )
        .status_code
        == 404
    )
    assert second["correction_of_id"] == first["id"]


@pytest.mark.parametrize(
    "target", ["apps.reports.services.record", "apps.reports.models.Report.save"]
)
def test_atomic_failure_and_recovery_of_absent_creation(people, permission, target):
    with patch(target, side_effect=DatabaseError("fallo ficticio")):
        result = api(people[1]).post(
            "/api/reports/own/", creation(permission), format="json"
        )
    assert result.status_code == 503
    assert not Report.objects.exists() and not ReportOperation.objects.exists()


def test_accept_rollback_does_not_enter_history(people, permission):
    report = create(people, permission, "submit")
    with patch(
        "apps.reports.services.record", side_effect=DatabaseError("fallo ficticio")
    ):
        assert command(people[0], report, "accept").status_code == 503
    assert Report.objects.get().state == "pending"
    assert api(people[0]).get("/api/history/").data["count"] == 0


def test_report_constraints_and_protect(people, document, permission):
    report = create(people, permission)
    for changes in [
        {"version": 0},
        {"state": "otro"},
        {"state": "pending"},
        {"decided_at": "2026-11-01T00:00Z"},
        {"correction_of_id": report["id"]},
    ]:
        with pytest.raises(IntegrityError), transaction.atomic():
            Report.objects.update(**changes)
    for resource in [document, people[1], DocumentAccess.objects.get()]:
        with pytest.raises(ProtectedError):
            resource.delete()
    with pytest.raises(IntegrityError), transaction.atomic():
        ReportOperation.objects.update(resulting_version=80)
    with pytest.raises(IntegrityError), transaction.atomic():
        DocumentAccess.objects.update(state="revoked", revoked_at="2026-11-20T00:00Z")


def test_real_login_csrf_session_inactive_and_private_headers(people, permission):
    client = APIClient(enforce_csrf_checks=True)
    assert client.get("/api/reports/own/").status_code == 403
    token = client.get("/api/auth/csrf/").data["csrf_token"]
    login = client.post(
        "/api/auth/login/",
        {"email": people[1].email, "password": "clave ficticia Compartir 738 Árbol"},
        format="json",
        HTTP_X_CSRFTOKEN=token,
    )
    assert login.status_code == 204
    token = client.get("/api/auth/csrf/").data["csrf_token"]
    body = creation(permission, "submit")
    assert client.post("/api/reports/own/", body, format="json").status_code == 403
    sent = client.post("/api/reports/own/", body, format="json", HTTP_X_CSRFTOKEN=token)
    assert sent.status_code == 200 and sent["Cache-Control"] == "no-store"
    get_user_model().objects.filter(pk=people[1].pk).update(is_active=False)
    assert client.get("/api/reports/own/").status_code == 403
    assert (
        client.post(
            "/api/reports/own/", body, format="json", HTTP_X_CSRFTOKEN=token
        ).status_code
        == 403
    )


@pytest.mark.parametrize("role", ["other", "staff", "superuser"])
def test_privilege_never_exposes_reports(people, permission, role):
    report = create(people, permission, "submit")
    if role != "other":
        get_user_model().objects.filter(pk=people[2].pk).update(
            is_staff=True, is_superuser=role == "superuser"
        )
        people[2].refresh_from_db()
    client = api(people[2])
    for group in ["own", "received"]:
        assert client.get(f"/api/reports/{group}/").data["count"] == 0
        assert client.get(f"/api/reports/{group}/{report['id']}/").status_code == 404
    assert command(people[2], report, "accept").status_code == 404


@pytest.mark.parametrize("page", ["0", "-1", "1.2", "last", "1&page=2", "999"])
def test_invalid_list_pages_are_recoverable(people, page):
    response = api(people[0]).get(f"/api/reports/received/?page={page}")
    assert response.status_code == 404 and response.data["code"] == "invalid_page"


def test_mixed_history_global_sql_order_identity_pagination_and_privacy(
    people, permission
):
    owner = people[0]
    labs = [make_confirmed(owner, "extracted", "2026-01-01") for _ in range(12)]
    for i in range(13):
        report = create(
            people, permission, "submit", report_date="2026-01-02" if i < 11 else None
        )
        assert command(owner, report, "accept").status_code == 200
    create(people, permission, "submit")
    create(people, permission)
    with CaptureQueriesContext(connection) as queries:
        first = api(owner).get("/api/history/")
    sql = queries[-1]["sql"]
    assert "UNION ALL" in sql and "LIMIT 20" in sql and "NULLS LAST" in sql
    second = api(owner).get(first.data["next"])
    all_entries = first.data["results"] + second.data["results"]
    assert first.data["count"] == 25 and len(second.data["results"]) == 5
    assert all(e["entry_type"] == "report" for e in all_entries[:11])
    assert all(e["emission_date"] is None for e in all_entries[-2:])
    assert len({(e["entry_type"], e["entry_id"]) for e in all_entries}) == 25
    assert {
        e["document_id"] for e in all_entries if e["entry_type"] == "laboratory"
    } == {str(d.pk) for d in labs}
    assert api(people[1]).get("/api/history/").data["count"] == 0
    assert all("content" not in e for e in all_entries)


def test_lists_filter_before_count_and_get_never_writes(people, permission):
    for _ in range(21):
        create(people, permission, "submit")
    create(people, permission)
    before = (Report.objects.count(), ReportOperation.objects.count())
    client = api(people[0])
    first = client.get("/api/reports/received/")
    second = client.get(first.data["next"])
    assert first.data["count"] == 21 and len(second.data["results"]) == 1
    assert all("content" not in r for r in first.data["results"])
    assert (
        client.get(f"/api/reports/received/?document={uuid.uuid4()}").data["count"] == 0
    )
    assert (Report.objects.count(), ReportOperation.objects.count()) == before


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize(
    "actions",
    [
        ("accept", "reject"),
        ("accept", "withdraw"),
        ("save", "submit"),
        ("save", "save"),
    ],
)
def test_concurrent_same_version_transitions(people, permission, actions):
    report = create(people, permission, "save" if "save" in actions else "submit")
    barrier = Barrier(2)

    def work(action):
        barrier.wait(10)
        user = people[0] if action in ["accept", "reject"] else people[1]
        return threaded(lambda: command(user, report, action).status_code)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(work, actions))
    assert sorted(results) == [200, 409]
    assert ReportOperation.objects.count() == 2
    assert Report.objects.get().version == 2


@pytest.mark.django_db(transaction=True)
def test_concurrent_creation_replay_one_report(people, permission):
    body = creation(permission, "submit")
    barrier = Barrier(2)

    def work(_):
        barrier.wait(10)
        return threaded(
            lambda: api(people[1]).post("/api/reports/own/", body, format="json")
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(work, range(2)))
    assert [r.status_code for r in results] == [200, 200]
    assert results[0].data["report"]["id"] == results[1].data["report"]["id"]
    assert Report.objects.count() == ReportOperation.objects.count() == 1


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("withdraw", [False, True])
def test_concurrent_revocation_and_submission(people, permission, withdraw):
    report = create(people, permission)
    barrier = Barrier(2)

    def work(action):
        barrier.wait(10)
        return threaded(
            lambda: (
                command(people[1], report, "submit")
                if action == "submit"
                else (
                    contribute(people[0], permission, 2, False)
                    if withdraw
                    else revoke(people[0], permission, 2)
                )
            )
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(work, ["submit", "revoke"]))
    assert results[1].status_code == 200
    assert results[0].status_code in [200, 404]
    current = Report.objects.get()
    assert current.state == ("pending" if results[0].status_code == 200 else "draft")
    assert not DocumentAccess.objects.get().contribution_enabled
