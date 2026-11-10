"""Prepara y contrasta persistencia únicamente en la base ficticia FEAT-012."""

import copy
import hashlib
import json
import os
import sys
import uuid
from datetime import timedelta
from pathlib import Path

sys.path.insert(0, "/app")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")
import django

django.setup()
from apps.documents.models import Document  # noqa: E402
from apps.documents.storage import private_storage  # noqa: E402
from apps.health.models import LaboratoryRecord  # noqa: E402
from apps.processing import services  # noqa: E402
from apps.processing.artifacts import storage  # noqa: E402
from apps.processing.models import Attempt, Draft  # noqa: E402
from django.utils import timezone  # noqa: E402

EVIDENCE = Path("/evidence")
report = json.loads((EVIDENCE / "final/integration.json").read_text())
documents = [Document.objects.get(pk=c["document_id"]) for c in report["cases"]]
owner = documents[0].owner


def body(s):
    d = s["draft"]
    return {
        "version": s["version"],
        "draft_id": uuid.UUID(d["id"]),
        "draft_version": d["version"],
        "attempt_id": uuid.UUID(d["attempt_id"]),
        "operation_id": uuid.uuid4(),
        "data": copy.deepcopy(d["data"]),
    }


def capture():
    originals = []
    artifacts = []
    for d in documents:
        with private_storage().open(d.storage_key, "rb") as f:
            data = f.read()
            assert hashlib.sha256(data).hexdigest() == d.digest
            originals.append({"id": str(d.pk), "digest": d.digest, "size": len(data)})
    for attempt in Attempt.objects.filter(document__in=documents):
        for meta in attempt.manifest:
            with storage().open(meta["key"], "rb") as f:
                assert hashlib.sha256(f.read()).hexdigest() == meta["digest"]
                artifacts.append(meta)
    return {
        "originals": originals,
        "artifacts": artifacts,
        "drafts": list(
            Draft.objects.filter(attempt__document__in=documents)
            .order_by("id")
            .values("id", "state", "data", "version")
        ),
        "confirmed": list(
            LaboratoryRecord.objects.filter(document__in=documents).values(
                "document_id",
                "attempt_id",
                "draft_id",
                "content",
                "confirmed_by_id",
                "confirmed_at",
            )
        ),
    }


if sys.argv[1] == "prepare":
    s = services.snapshot(owner, documents[0].pk)
    b = body(s)
    b["data"]["rows"][0]["result"] = "92 (revisado ficticio)"
    services.review_command(owner, documents[0].pk, "save", b)
    s = services.snapshot(owner, documents[1].pk)
    services.review_command(owner, documents[1].pk, "confirm", body(s))
    s = services.snapshot(owner, documents[2].pk)
    b = body(s)
    b.pop("data")
    services.review_command(owner, documents[2].pk, "discard", b)
    s = services.snapshot(owner, documents[8].pk)
    attempt = services.reserve(
        owner,
        documents[8].pk,
        {"version": s["version"], "operation_id": uuid.uuid4(), "replace_draft": False},
    )
    Attempt.objects.filter(pk=attempt.pk).update(
        expires_at=timezone.now() - timedelta(seconds=1)
    )
    baseline = capture()
    baseline["abandoned_id"] = str(attempt.pk)
    (EVIDENCE / "persistence-before.json").write_text(
        json.dumps(baseline, default=str, ensure_ascii=False, indent=2) + "\n"
    )
    print(
        "Preparados: corrección, confirmado, descarte e intento abandonado ficticios."
    )
else:
    before = json.loads((EVIDENCE / "persistence-before.json").read_text())
    s = services.snapshot(owner, documents[8].pk)
    assert (
        s["attempt"]["id"] == before["abandoned_id"]
        and s["attempt"]["error_code"] == "abandoned"
    )
    after = json.loads(json.dumps(capture(), default=str))
    assert after == {k: v for k, v in before.items() if k != "abandoned_id"}
    d = documents[1]
    source = Path(private_storage().path(d.storage_key))
    held = source.with_suffix(".held")
    source.rename(held)
    try:
        snapshot = services.snapshot(owner, d.pk)
        assert (
            snapshot["confirmed"] is not None
            and snapshot["source_status"] == "original_unavailable"
        )
    finally:
        held.rename(source)
    after["abandoned_reconciled"] = True
    after["confirmed_survives_source_unavailable"] = True
    (EVIDENCE / "persistence-after.json").write_text(
        json.dumps(after, ensure_ascii=False, indent=2) + "\n"
    )
    print(
        "Persistencia íntegra; abandonado recuperado sin extracción; "
        "confirmado conserva consulta sin fuente."
    )
