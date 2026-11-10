"""Recorrido HTTP con originales ficticios; referencias solo en este verificador."""

import hashlib
import http.cookiejar
import json
import os
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")
sys.path.insert(0, "/app")
import django

django.setup()
from apps.documents.models import Document  # noqa: E402
from apps.documents.storage import identity, private_storage  # noqa: E402
from apps.processing.models import Attempt  # noqa: E402
from django.contrib.auth import get_user_model  # noqa: E402

BASE = "http://127.0.0.1:8000"
ROOT = Path("/corpus")
RUN = sys.argv[1] if len(sys.argv) > 1 else "initial"
EVIDENCE = Path("/evidence") / RUN
EVIDENCE.mkdir(exist_ok=True)


def request(opener, path, body=None, csrf=None, content_type="application/json"):
    headers = {"Accept": "application/json"}
    if csrf:
        headers["X-CSRFToken"] = csrf
    if body is not None:
        headers["Content-Type"] = content_type
        if isinstance(body, dict):
            body = json.dumps(body).encode()
    req = urllib.request.Request(BASE + path, data=body, headers=headers)
    with opener.open(req, timeout=70) as response:
        assert response.headers["Cache-Control"] == "no-store"
        return json.loads(response.read()) if response.status != 204 else None


def upload(opener, path, csrf, category):
    boundary = "medlink-" + uuid.uuid4().hex
    data = bytearray()
    for key, value in {
        "title": "Prueba ficticia " + path.stem,
        "category": category,
    }.items():
        data.extend(
            (
                f"--{boundary}\r\nContent-Disposition: form-data; "
                f'name="{key}"\r\n\r\n{value}\r\n'
            ).encode()
        )
    data.extend(
        (
            f'--{boundary}\r\nContent-Disposition: form-data; name="file"; '
            f'filename="{path.name}"\r\n'
            "Content-Type: application/octet-stream\r\n\r\n"
        ).encode()
    )
    data.extend(path.read_bytes())
    data.extend(f"\r\n--{boundary}--\r\n".encode())
    return request(
        opener,
        "/api/documents/",
        bytes(data),
        csrf,
        f"multipart/form-data; boundary={boundary}",
    )["document"]


def same_field(expected, actual, date=False):
    if expected["state"] != actual["state"]:
        return False
    if expected["state"] == "present":
        if date:
            return expected["normalized"] == actual["normalized"] and bool(
                actual["region_ids"]
            )
        return " ".join(expected["text"].split()) == " ".join(
            actual["text"].split()
        ) and bool(actual["region_ids"])
    if expected["state"] == "ambiguous":
        return sorted(c["normalized"] for c in expected["candidates"]) == sorted(
            c["normalized"] for c in actual["candidates"]
        ) and all(c["region_ids"] for c in actual["candidates"])
    return actual["text"] is None


def compare(reference, prediction):
    reasons = []
    if reference["state"] != prediction["state"]:
        reasons.append("state")
    if len(reference["rows"]) != len(prediction["rows"]):
        reasons.append("rows")
    for expected, actual in zip(reference["rows"], prediction["rows"], strict=False):
        # Emparejar por posición leída, sin usar el nombre clínico.
        if (expected["id"], expected["page"]) != (actual["id"], actual["page"]):
            reasons.append("position")
        for name in ("analyte", "result", "unit", "reference"):
            if not same_field(expected["fields"][name], actual["fields"][name]):
                reasons.append(expected["id"] + "/" + name)
    if not same_field(reference["emission_date"], prediction["emission_date"], True):
        reasons.append("emission_date")
    return reasons


def main():
    User = get_user_model()
    user, created = User.objects.get_or_create(email=f"revision-{RUN}@example.test")
    if created:
        user.set_password("Revisión ficticia 739 Árbol")
        user.save()
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
    )
    csrf = request(opener, "/api/auth/csrf/")["csrf_token"]
    request(
        opener,
        "/api/auth/login/",
        {"email": user.email, "password": "Revisión ficticia 739 Árbol"},
        csrf,
    )
    csrf = request(opener, "/api/auth/csrf/")["csrf_token"]
    report = {"date": "2026-11-09", "transport": "HTTP API + Unix IPC", "cases": []}
    for index, path in enumerate(sorted((ROOT / "files").iterdir())):
        category = "informe" if index % 2 else "otro"
        doc = upload(opener, path, csrf, category)
        endpoint = f"/api/documents/{doc['id']}/processing/"
        before = request(opener, endpoint)
        assert before["attempt"] is None, "Usar volúmenes nuevos para una nueva corrida"
        # Esperar disponibilidad es una lectura del socket, nunca un reenvío de comando.
        until = time.monotonic() + 25
        while not Path("/ipc/laboratory.sock").exists():
            if time.monotonic() > until:
                raise RuntimeError("socket_unavailable")
            time.sleep(0.2)
        started = time.monotonic()
        result = request(
            opener,
            endpoint + "start/",
            {
                "version": before["version"],
                "operation_id": str(uuid.uuid4()),
                "replace_draft": False,
            },
            csrf,
        )
        attempt = Attempt.objects.get(pk=result["attempt"]["id"])
        reference = json.loads(
            (ROOT / "references" / (path.stem + ".json")).read_text()
        )
        reasons = (
            [attempt.error_code]
            if attempt.state != "completed"
            else compare(reference, attempt.proposal)
        )
        document = Document.objects.get(pk=doc["id"])
        with private_storage().open(document.storage_key, "rb") as source:
            assert identity(source) == (
                path.stat().st_size,
                hashlib.sha256(path.read_bytes()).hexdigest(),
            )
        assert document.category == category
        for meta in attempt.manifest:
            from apps.processing.artifacts import storage

            with storage().open(meta["key"], "rb") as f:
                assert hashlib.sha256(f.read()).hexdigest() == meta["digest"]
        case = {
            "id": path.stem,
            "document_id": doc["id"],
            "attempt_id": str(attempt.pk),
            "state": attempt.state,
            "content_state": attempt.proposal["state"] if attempt.proposal else None,
            "error_code": attempt.error_code,
            "duration_seconds": attempt.duration_seconds,
            "http_seconds": time.monotonic() - started,
            "strict_match": not reasons,
            "differences": reasons,
            "original_digest": document.digest,
            "artifact_manifest": attempt.manifest,
            "identity": attempt.engine_identity,
        }
        report["cases"].append(case)
        if attempt.proposal:
            (EVIDENCE / (path.stem + "-prediction.json")).write_text(
                json.dumps(attempt.proposal, ensure_ascii=False, indent=2) + "\n"
            )
        (EVIDENCE / "integration.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n"
        )
        print(
            path.stem,
            case["state"],
            case["content_state"],
            "strict",
            case["strict_match"],
            flush=True,
        )
    assert all(c["strict_match"] for c in report["cases"]), "Comparación fallida"


if __name__ == "__main__":
    main()
