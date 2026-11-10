import copy
import hashlib
import io
import json
import socket
import struct
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management import call_command
from django.db import DatabaseError, close_old_connections, transaction
from django.utils import timezone
from rest_framework.test import APIClient

from apps.documents.models import Document
from apps.documents.storage import private_storage
from apps.health.models import LaboratoryRecord
from apps.processing import artifacts, protocol, services
from apps.processing.errors import ProcessingError
from apps.processing.models import Attempt, Draft, ExecutionSlot

pytestmark = pytest.mark.django_db


def proposal(state="readable"):
    regions = []
    fields = {}
    for index, (name, text) in enumerate(
        (
            ("analyte", "Analito ficticio"),
            ("result", "-0,80"),
            ("unit", None),
            ("reference", "0,5–1,5"),
        )
    ):
        rid = f"p1-t{index}"
        if text is not None:
            regions.append(
                {"id": rid, "text": text, "box": [index * 20, 20, index * 20 + 10, 30]}
            )
        fields[name] = {
            "state": "present" if text else "absent",
            "text": text,
            "normalized": None,
            "region_ids": [rid] if text else [],
            "candidates": [],
        }
    return {
        "schema_version": 1,
        "execution_status": "completed",
        "state": state,
        "pages": [
            {
                "page": 1,
                "width": 200,
                "height": 200,
                "scale": 1,
                "route": "direct",
                "raw_path": "page-1-pdfium.json",
                "regions": regions,
            }
        ],
        "rows": [{"id": "p1-r1", "page": 1, "fields": fields}]
        if state in {"readable", "date_conflict"}
        else [],
        "emission_date": {
            "state": "absent",
            "text": None,
            "normalized": None,
            "region_ids": [],
            "candidates": [],
        },
    }


def output(value):
    data = {
        "prediction.json": json.dumps(value).encode(),
        "page-1-pdfium.json": b'{"private":"contexto ficticio"}',
    }
    files = [
        (
            {"name": name, "size": len(raw), "digest": hashlib.sha256(raw).hexdigest()},
            raw,
        )
        for name, raw in data.items()
    ]
    return {
        "version": 1,
        "status": "completed",
        "identity": {"configuration_id": "ficticia"},
        "duration_seconds": 0.1,
    }, files


@pytest.fixture(autouse=True)
def isolated(settings, tmp_path):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    ExecutionSlot.objects.get_or_create(pk=1)


@pytest.fixture
def owner():
    return get_user_model().objects.create_user(
        "laboratorio@example.test", "clave ficticia 739 Árbol"
    )


@pytest.fixture
def document(owner):
    data = b"original-ficticio"
    key = private_storage().save(f"{uuid.uuid4()}/original.pdf", ContentFile(data))
    return Document.objects.create(
        owner=owner,
        digest=hashlib.sha256(data).hexdigest(),
        state="saved",
        title="Laboratorio ficticio",
        category="otro",
        format="PDF",
        size=len(data),
        storage_key=key,
        uploaded_at=timezone.now(),
    )


@pytest.fixture
def client(owner):
    client = APIClient()
    client.force_authenticate(owner)
    return client


def url(document, command=""):
    return f"/api/documents/{document.pk}/processing/" + (
        command + "/" if command else ""
    )


def start(client, document, **extra):
    version = client.get(url(document)).json()["version"]
    return client.post(
        url(document, "start"),
        {"version": version, "operation_id": str(uuid.uuid4()), **extra},
        format="json",
    )


@pytest.fixture
def extracted(client, document):
    with patch("apps.processing.protocol.exchange", return_value=output(proposal())):
        response = start(client, document)
    assert response.status_code == 200, response.json()
    assert response.json()["draft"] is not None, response.json()
    return response.json()


def command_body(snapshot, **extra):
    return {
        "version": snapshot["version"],
        "draft_id": snapshot["draft"]["id"],
        "draft_version": snapshot["draft"]["version"],
        "attempt_id": snapshot["draft"]["attempt_id"],
        "operation_id": str(uuid.uuid4()),
        "data": copy.deepcopy(snapshot["draft"]["data"]),
        **extra,
    }


@pytest.mark.parametrize("category", ["examen", "receta", "informe", "otro"])
def test_manual_start_any_category_private_artifacts_and_no_automatic_processing(
    client, document, category
):
    document.category = category
    document.save()
    for endpoint in (url(document), f"/api/documents/{document.pk}/"):
        assert client.get(endpoint).status_code == 200
    assert not Attempt.objects.exists()
    with patch(
        "apps.processing.protocol.exchange", return_value=output(proposal())
    ) as engine:
        result = start(client, document).json()
        assert engine.call_count == 1
        assert engine.call_args.args[4] == b"original-ficticio"
    assert result["draft"]["data"]["rows"][0]["result"] == "-0,80"
    assert result["draft"]["data"]["rows"][0]["unit"] is None
    assert "contexto ficticio" not in json.dumps(result)
    assert "regions" not in json.dumps(result)
    attempt = Attempt.objects.get()
    assert len(attempt.manifest) == 2
    for meta in attempt.manifest:
        with artifacts.storage().open(meta["key"], "rb") as f:
            assert hashlib.sha256(f.read()).hexdigest() == meta["digest"]
    document.refresh_from_db()
    assert document.category == category


@pytest.mark.parametrize("state", ["no_content", "unreadable", "out_of_scope"])
def test_negatives_are_distinct_and_cannot_create_review(client, document, state):
    with patch(
        "apps.processing.protocol.exchange", return_value=output(proposal(state))
    ):
        result = start(client, document).json()
    assert result["attempt"]["content_state"] == state
    assert result["draft"] is None
    assert not LaboratoryRecord.objects.exists()


def test_correct_exclude_add_and_recover_without_changing_engine(
    client, document, extracted
):
    original = copy.deepcopy(Attempt.objects.get().proposal)
    body = command_body(extracted)
    row = body["data"]["rows"][0]
    row.update(result="0.00", unit="mg/L", reference=None, included=False)
    body["data"]["rows"].append(
        {
            "id": str(uuid.uuid4()),
            "source_id": None,
            "included": True,
            "page": 1,
            "location": "Tabla inferior, fila omitida",
            "analyte": "Manual ficticio",
            "result": "No detectado",
            "unit": None,
            "reference": None,
        }
    )
    saved = client.post(url(document, "save"), body, format="json")
    assert saved.status_code == 200, saved.json()
    again = client.post(url(document, "save"), body, format="json")
    assert again.status_code == 200
    result = client.get(url(document)).json()
    assert result["draft"]["data"] == body["data"]
    assert Attempt.objects.get().proposal == original
    assert not LaboratoryRecord.objects.exists()
    assert (
        client.post(
            url(document, "save"), command_body(extracted), format="json"
        ).status_code
        == 409
    )


@pytest.mark.parametrize(
    "mutation",
    [
        "empty_analyte",
        "empty_result",
        "foreign_row",
        "wrong_page",
        "missing_source",
        "unknown_field",
        "date_without_source",
        "all_excluded",
    ],
)
def test_invalid_confirm_keeps_pending(client, document, extracted, mutation):
    body = command_body(extracted)
    row = body["data"]["rows"][0]
    if mutation == "empty_analyte":
        row["analyte"] = " "
    elif mutation == "empty_result":
        row["result"] = ""
    elif mutation == "foreign_row":
        row["source_id"] = "otra-fila"
    elif mutation == "wrong_page":
        row["page"] = 2
    elif mutation == "missing_source":
        body["data"]["rows"] = []
    elif mutation == "unknown_field":
        row["owner_id"] = 999
    elif mutation == "date_without_source":
        body["data"]["emission_date"] = {
            "mode": "corrected",
            "value": "2026-01-01",
            "page": None,
            "location": "",
        }
    elif mutation == "all_excluded":
        row["included"] = False
    response = client.post(url(document, "confirm"), body, format="json")
    assert response.status_code == 400, response.json()
    assert Draft.objects.get().state == "pending"
    assert not LaboratoryRecord.objects.exists()


def test_confirm_idempotent_immutable_and_available_without_original(
    client, document, extracted
):
    body = command_body(extracted)
    result = client.post(url(document, "confirm"), body, format="json")
    assert result.status_code == 200, result.json()
    assert client.post(url(document, "confirm"), body, format="json").status_code == 200
    confirmed = result.json()["confirmed"]
    assert confirmed["content"]["emission_date"]["value"] is None
    assert LaboratoryRecord.objects.count() == 1
    for command in ("save", "discard", "confirm"):
        fresh = command_body(result.json())
        if command == "discard":
            fresh.pop("data")
        assert (
            client.post(url(document, command), fresh, format="json").status_code == 409
        )
    assert start(client, document, replace_draft=True).status_code == 409
    private_storage().delete(document.storage_key)
    fetched = client.get(url(document)).json()
    assert fetched["confirmed"] == confirmed
    assert fetched["source_status"] == "original_unavailable"


@pytest.mark.parametrize("actor", ["other", "staff", "superuser", "guest"])
@pytest.mark.parametrize("command", ["read", "start", "save", "discard", "confirm"])
def test_resource_owner_required(client, document, extracted, actor, command):
    outsider = APIClient()
    if actor != "guest":
        user = get_user_model().objects.create_user(
            f"{actor}@example.test",
            "ficticia larga 739",
            is_staff=actor in {"staff", "superuser"},
            is_superuser=actor == "superuser",
        )
        outsider.force_authenticate(user)
    before = Draft.objects.get().data
    if command == "read":
        response = outsider.get(url(document))
    else:
        response = outsider.post(
            url(document, command), command_body(extracted), format="json"
        )
    assert response.status_code == (403 if actor == "guest" else 404)
    assert "Analito ficticio" not in response.content.decode()
    assert Draft.objects.get().data == before
    assert not LaboratoryRecord.objects.exists()


def test_real_session_csrf_and_no_store(owner, document):
    client = APIClient(enforce_csrf_checks=True)
    csrf = client.get("/api/auth/csrf/").json()["csrf_token"]
    response = client.post(
        "/api/auth/login/",
        {"email": owner.email, "password": "clave ficticia 739 Árbol"},
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert response.status_code == 204
    body = {"version": 0, "operation_id": str(uuid.uuid4())}
    assert client.post(url(document, "start"), body, format="json").status_code == 403
    csrf = client.get("/api/auth/csrf/").json()["csrf_token"]
    with patch("apps.processing.protocol.exchange", return_value=output(proposal())):
        response = client.post(
            url(document, "start"), body, format="json", HTTP_X_CSRFTOKEN=csrf
        )
    assert response.status_code == 200, response.json()
    assert response["Cache-Control"] == "no-store"


@pytest.mark.parametrize("command", ["save", "discard", "confirm"])
def test_relationships_cannot_be_mixed(client, document, extracted, command):
    body = command_body(extracted, attempt_id=str(uuid.uuid4()))
    if command == "discard":
        body.pop("data")
    assert client.post(url(document, command), body, format="json").status_code == 409
    assert Draft.objects.get().state == "pending"


@pytest.mark.parametrize(
    "outcome", ["failed", "negative", "invalid", "storage_failure"]
)
def test_replacement_failure_retains_previous_and_its_corrections(
    client, document, extracted, outcome
):
    body = command_body(extracted)
    body["data"]["rows"][0]["result"] = "Corregido"
    assert client.post(url(document, "save"), body, format="json").status_code == 200
    with patch("apps.processing.protocol.exchange", return_value=output(proposal())):
        assert start(client, document).status_code == 409
    answer = output(proposal("no_content" if outcome == "negative" else "readable"))
    if outcome == "invalid":
        answer = (answer[0], [(answer[1][0][0], b"invalid")])
    with patch(
        "apps.processing.protocol.exchange",
        side_effect=OSError() if outcome == "failed" else None,
        return_value=answer,
    ):
        with (
            patch("apps.processing.artifacts.persist", side_effect=OSError())
            if outcome == "storage_failure"
            else transaction.atomic()
        ):
            response = start(client, document, replace_draft=True)
    assert response.status_code == 200, response.json()
    result = response.json()
    assert result["draft"]["id"] == extracted["draft"]["id"]
    assert result["draft"]["data"]["rows"][0]["result"] == "Corregido"


def test_valid_replacement_preserves_history_and_blocks_old_writes(
    client, document, extracted
):
    with patch("apps.processing.protocol.exchange", return_value=output(proposal())):
        result = start(client, document, replace_draft=True).json()
    assert result["draft"]["id"] != extracted["draft"]["id"]
    assert len(result["history"]) == 2
    assert (
        client.get(url(document) + "?draft_id=" + extracted["draft"]["id"]).json()[
            "draft"
        ]["current"]
        is False
    )
    assert (
        client.post(
            url(document, "confirm"), command_body(extracted), format="json"
        ).status_code
        == 409
    )


def test_discard_conserves_and_new_attempt_does_not_reactivate(
    client, document, extracted
):
    body = command_body(extracted)
    body.pop("data")
    result = client.post(url(document, "discard"), body, format="json")
    assert result.status_code == 200
    assert client.post(url(document, "discard"), body, format="json").status_code == 200
    with patch(
        "apps.processing.protocol.exchange", return_value=output(proposal("no_content"))
    ):
        result = start(client, document).json()
    assert result["draft"]["state"] == "discarded"
    assert Draft.objects.count() == 1


def test_expiry_releases_slot_without_repeating_or_publishing_late(client, document):
    values = {"version": 0, "operation_id": uuid.uuid4(), "replace_draft": False}
    attempt = services.reserve(document.owner, document.pk, values)
    live = services.snapshot(document.owner, document.pk)
    assert live["attempt"]["state"] == "running"
    Attempt.objects.filter(pk=attempt.pk).update(
        expires_at=timezone.now() - timedelta(seconds=1)
    )
    with patch("apps.processing.protocol.exchange") as engine:
        state = services.snapshot(document.owner, document.pk)
        engine.assert_not_called()
    assert state["attempt"]["error_code"] == "abandoned"
    assert not services.finish(attempt.pk, attempt.token, proposal=proposal())
    assert not Draft.objects.exists()
    assert ExecutionSlot.objects.get().attempt_id is None


def test_diagnostic_does_not_reconcile_unless_explicit(client, document):
    attempt = services.reserve(
        document.owner,
        document.pk,
        {"version": 0, "operation_id": uuid.uuid4(), "replace_draft": False},
    )
    Attempt.objects.filter(pk=attempt.pk).update(
        expires_at=timezone.now() - timedelta(seconds=1)
    )
    capture = io.StringIO()
    call_command("check_processing", stdout=capture)
    attempt.refresh_from_db()
    assert attempt.state == "running"
    call_command("check_processing", reconcile=True, stdout=capture)
    attempt.refresh_from_db()
    assert attempt.state == "failed"
    assert "Analito" not in capture.getvalue()


@pytest.mark.parametrize("error", ["timeout", "limit_exceeded", "engine_failed"])
def test_engine_failures_do_not_publish_partial_results(client, document, error):
    with patch(
        "apps.processing.protocol.exchange", return_value=({"status": error}, [])
    ):
        result = start(client, document).json()
    assert result["attempt"]["error_code"] == error
    assert result["draft"] is None
    assert private_storage().open(document.storage_key).read() == b"original-ficticio"


def test_confirm_transaction_rollback_does_not_close_review(
    client, document, extracted
):
    with patch(
        "apps.processing.services.record_operation",
        side_effect=DatabaseError("controlled"),
    ):
        response = client.post(
            url(document, "confirm"), command_body(extracted), format="json"
        )
    assert response.status_code == 503
    assert not LaboratoryRecord.objects.exists()
    assert Draft.objects.get().state == "pending"


def test_repeat_start_is_a_query_after_lost_response(client, document):
    body = {"version": 0, "operation_id": str(uuid.uuid4())}
    with patch(
        "apps.processing.protocol.exchange", return_value=output(proposal())
    ) as engine:
        assert (
            client.post(url(document, "start"), body, format="json").status_code == 200
        )
        assert (
            client.post(url(document, "start"), body, format="json").status_code == 200
        )
        assert engine.call_count == 1
    assert Attempt.objects.count() == 1


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("same_document", [True, False])
def test_real_concurrent_reservations_respect_single_slot(
    owner, document, same_document
):
    other = document
    if not same_document:
        other = Document.objects.create(
            owner=owner,
            digest="a" * 64,
            state="saved",
            title="Otro ficticio",
            category="informe",
            format="PDF",
            size=10,
            storage_key="other",
            uploaded_at=timezone.now(),
        )
    gate = Barrier(2)

    def work(doc):
        close_old_connections()
        gate.wait()
        try:
            return (
                services.reserve(
                    owner,
                    doc.pk,
                    {
                        "version": 0,
                        "operation_id": uuid.uuid4(),
                        "replace_draft": False,
                    },
                )
                is not None
            )
        except ProcessingError:
            return False
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as pool:
        result = list(pool.map(work, [document, other]))
    assert sum(result) == 1
    assert Attempt.objects.filter(state="running").count() == 1


@pytest.mark.django_db(transaction=True)
def test_real_concurrent_confirmation_has_one_winner(
    owner, document, client, extracted
):
    gate = Barrier(2)

    def work(_):
        close_old_connections()
        gate.wait()
        try:
            services.review_command(
                owner,
                document.pk,
                "confirm",
                {
                    **command_body(extracted),
                    "draft_id": uuid.UUID(extracted["draft"]["id"]),
                    "attempt_id": uuid.UUID(extracted["draft"]["attempt_id"]),
                    "operation_id": uuid.uuid4(),
                },
            )
            return True
        except ProcessingError:
            return False
        finally:
            close_old_connections()

    with ThreadPoolExecutor(max_workers=2) as pool:
        result = list(pool.map(work, [1, 2]))
    assert sum(result) == 1
    assert LaboratoryRecord.objects.count() == 1


@pytest.mark.parametrize(
    "header",
    [b"", struct.pack("!I", protocol.MAX_HEADER + 1), struct.pack("!I", 4) + b"xx"],
)
def test_ipc_rejects_incomplete_or_oversized_headers(header):
    left, right = socket.socketpair()
    with left, right:
        left.sendall(header)
        left.shutdown(socket.SHUT_WR)
        with pytest.raises(protocol.ProtocolError):
            protocol.Channel(right).receive_json()


@pytest.mark.parametrize("missing", [True, False])
def test_unavailable_or_changed_source_never_starts(client, document, missing):
    if missing:
        private_storage().delete(document.storage_key)
    else:
        with private_storage().open(document.storage_key, "wb") as file:
            file.write(b"changed-fictitious")
    with patch("apps.processing.protocol.exchange") as engine:
        response = start(client, document)
    assert response.status_code == 503
    assert response.json()["code"] == (
        "original_unavailable" if missing else "original_integrity"
    )
    assert not Attempt.objects.exists()
    engine.assert_not_called()


def test_incomplete_artifact_write_is_diagnostic_without_publication(client, document):
    store = artifacts.storage()
    original_save = store.save
    count = 0

    def fail_second(*args, **kwargs):
        nonlocal count
        count += 1
        if count == 2:
            raise OSError("controlled")
        return original_save(*args, **kwargs)

    with (
        patch("apps.processing.protocol.exchange", return_value=output(proposal())),
        patch("apps.processing.artifacts.storage", return_value=store),
        patch.object(store, "save", side_effect=fail_second),
    ):
        result = start(client, document).json()
    assert result["draft"] is None
    assert result["attempt"]["error_code"] == "infrastructure"
    assert Attempt.objects.get().manifest == []
    capture = io.StringIO()
    call_command("check_processing", stdout=capture)
    assert "unpublished_artifacts" in capture.getvalue()
    assert "Analito ficticio" not in capture.getvalue()


def test_publication_failure_retains_files_and_recovers_without_reextracting(
    client, document
):
    with (
        patch("apps.processing.protocol.exchange", return_value=output(proposal())),
        patch(
            "apps.processing.services.finish", side_effect=DatabaseError("controlled")
        ),
    ):
        assert start(client, document).status_code == 503
    attempt = Attempt.objects.get()
    assert not Draft.objects.exists()
    assert artifacts.storage().exists(attempt.artifact_prefix + "prediction.json")
    Attempt.objects.filter(pk=attempt.pk).update(
        expires_at=timezone.now() - timedelta(seconds=1)
    )
    with patch("apps.processing.protocol.exchange") as engine:
        result = client.get(url(document)).json()
    assert result["attempt"]["error_code"] == "abandoned"
    engine.assert_not_called()


def test_writes_blocked_during_replacement_but_previous_is_readable(
    client, document, extracted
):
    def engine(*args):
        current = client.get(url(document)).json()
        assert current["draft"]["id"] == extracted["draft"]["id"]
        response = client.post(
            url(document, "save"), command_body(current), format="json"
        )
        assert response.status_code == 409
        return output(proposal())

    with patch("apps.processing.protocol.exchange", side_effect=engine):
        response = start(client, document, replace_draft=True)
    assert response.status_code == 200
    assert response.json()["draft"]["id"] != extracted["draft"]["id"]


@pytest.mark.parametrize("corrected", [True, False])
def test_date_conflict_can_be_corrected_with_provenance_or_left_unresolved(
    client, document, corrected
):
    prediction = proposal("date_conflict")
    candidates = []
    for index, text in enumerate(["14/10/2026", "15/10/2026"]):
        rid = f"date-{index}"
        prediction["pages"][0]["regions"].append(
            {"id": rid, "text": text, "box": [0, index * 10, 30, index * 10 + 5]}
        )
        candidates.append(
            {
                "state": "present",
                "text": text,
                "normalized": f"2026-10-{14 + index}",
                "region_ids": [rid],
                "candidates": [],
            }
        )
    prediction["emission_date"] = {
        "state": "ambiguous",
        "text": None,
        "normalized": None,
        "region_ids": [],
        "candidates": candidates,
    }
    with patch("apps.processing.protocol.exchange", return_value=output(prediction)):
        snapshot = start(client, document).json()
    body = command_body(snapshot)
    if corrected:
        body["data"]["emission_date"] = {
            "mode": "corrected",
            "value": "2026-10-15",
            "page": 1,
            "location": "Encabezado, segunda fecha",
        }
    result = client.post(url(document, "confirm"), body, format="json")
    assert result.status_code == 200, result.json()
    assert result.json()["confirmed"]["content"]["emission_date"]["value"] == (
        "2026-10-15" if corrected else None
    )
    assert Attempt.objects.get().proposal["emission_date"]["state"] == "ambiguous"
    document.refresh_from_db()
    assert document.document_date is None


def test_operation_id_reuse_with_different_payload_is_conflict(
    client, document, extracted
):
    body = command_body(extracted)
    assert client.post(url(document, "save"), body, format="json").status_code == 200
    body["data"]["rows"][0]["result"] = "Diferente"
    assert client.post(url(document, "save"), body, format="json").status_code == 409
    assert Draft.objects.get().data["rows"][0]["result"] == "-0,80"


def test_reserved_artifact_names_rejected_before_storage(client, document):
    reply, files = output(proposal())
    raw = b"fictitious"
    files.append(
        (
            {"name": "..", "size": len(raw), "digest": hashlib.sha256(raw).hexdigest()},
            raw,
        )
    )
    with patch("apps.processing.protocol.exchange", return_value=(reply, files)):
        result = start(client, document).json()
    assert result["attempt"]["error_code"] == "invalid_output"
    assert result["draft"] is None
    assert not artifacts.storage().exists(
        Attempt.objects.get().artifact_prefix + "prediction.json"
    )
