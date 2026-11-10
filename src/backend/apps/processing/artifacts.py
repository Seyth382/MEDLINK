import hashlib
import json
from pathlib import Path

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import FileSystemStorage

from .engine_contract import validate_output
from .protocol import MAX_OUTPUT, ProtocolError


def storage():
    return FileSystemStorage(
        location=Path(settings.PRIVATE_STORAGE_ROOT) / "processing",
        base_url=None,
        file_permissions_mode=0o600,
        directory_permissions_mode=0o700,
        allow_overwrite=False,
    )


def validate_artifacts(reply, artifacts):
    for meta, _ in artifacts:
        name = meta["name"]
        if (
            not isinstance(name, str)
            or not name
            or not name[0].isalnum()
            or len(name) > 100
            or any(c not in "abcdefghijklmnopqrstuvwxyz0123456789-." for c in name)
        ):
            raise ProtocolError("artifact_name")
    if not isinstance(reply.get("identity"), dict) or not reply["identity"]:
        raise ProtocolError("identity")
    if (
        not isinstance(reply.get("duration_seconds"), (int, float))
        or not 0 <= reply["duration_seconds"] <= 30.5
    ):
        raise ProtocolError("duration")
    data = dict((meta["name"], raw) for meta, raw in artifacts)
    if sum(len(raw) for raw in data.values()) > MAX_OUTPUT:
        raise ProtocolError("output_limit")
    proposal = validate_output(json.loads(data["prediction.json"]))
    if len(proposal["pages"]) > 300 or len(proposal["rows"]) > 10000:
        raise ProtocolError("result_limit")
    if (proposal["state"] in {"readable", "date_conflict"}) != bool(proposal["rows"]):
        raise ProtocolError("content_state")
    for row in proposal["rows"]:
        if any(
            row["fields"][name]["state"] != "present" for name in ("analyte", "result")
        ):
            raise ProtocolError("empty_row")
    for page in proposal["pages"]:
        if page["raw_path"] not in data:
            raise ProtocolError("missing_raw")
    return proposal


def persist(attempt, artifacts):
    manifest = []
    store = storage()
    for meta, data in artifacts:
        if (
            len(data) != meta["size"]
            or hashlib.sha256(data).hexdigest() != meta["digest"]
        ):
            raise ProtocolError("artifact_integrity")
        key = attempt.artifact_prefix + meta["name"]
        saved = store.save(key, ContentFile(data))
        if saved != key:
            raise OSError("immutable_key")
        with store.open(saved, "rb") as file:
            raw = file.read(MAX_OUTPUT + 1)
        if (
            len(raw) != meta["size"]
            or hashlib.sha256(raw).hexdigest() != meta["digest"]
        ):
            raise OSError("artifact_integrity")
        manifest.append({**meta, "key": saved})
    return manifest
