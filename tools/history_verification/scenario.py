"""Ejecutar dentro del proyecto Compose aislado medlink-feat013."""

import hashlib
import json
import sys
from datetime import timedelta
from pathlib import Path

import django

sys.path.insert(0, "/app")
django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.db import transaction  # noqa: E402
from django.utils import timezone  # noqa: E402

from apps.documents.models import Document  # noqa: E402
from apps.documents.storage import private_storage  # noqa: E402
from apps.health.models import LaboratoryRecord  # noqa: E402
from apps.health.tests.history_data import (  # noqa: E402
    make_confirmed,
    make_document,
    make_draft,
)
from apps.processing.models import (  # noqa: E402
    Attempt,
    Draft,
    ProcessingOperation,
    ProcessingState,
)

EVIDENCE = Path("/evidence")


def snapshot():
    # Se excluyen sesión, cuotas y último ingreso; se comparan datos del historial.
    result = {
        model.__name__: list(model.objects.order_by("pk").values())
        for model in (
            Document,
            LaboratoryRecord,
            Attempt,
            Draft,
            ProcessingState,
            ProcessingOperation,
        )
    }
    result["originals"] = {}
    for doc in Document.objects.all():
        with private_storage().open(doc.storage_key, "rb") as original:
            result["originals"][str(doc.pk)] = hashlib.sha256(
                original.read()
            ).hexdigest()
    return json.loads(json.dumps(result, default=str))


@transaction.atomic
def seed():
    assert not get_user_model().objects.exists(), "Requiere un entorno nuevo y vacío"
    owner = get_user_model().objects.create_user(
        "historial-a@example.test", "Ensayo ficticio 739 Árbol"
    )
    other = get_user_model().objects.create_user(
        "historial-b@example.test",
        "Ensayo ficticio 739 Árbol",
        is_staff=True,
        is_superuser=True,
    )
    now = timezone.now() - timedelta(days=2)
    for index in range(41):
        mode = (
            ("corrected" if index % 3 == 0 else "extracted")
            if index < 19
            else ("absent" if index % 2 else "unresolved")
        )
        doc = make_confirmed(
            owner,
            mode,
            "2026-11-01" if index < 10 else "2026-10-01",
            category=["examen", "receta", "informe", "otro"][index % 4],
            title=(
                f"Laboratorio ficticio {index + 1:02} · "
                + (
                    "Título extenso para identificar el documento "
                    "en una pantalla pequeña " * 2
                    if index == 0
                    else "Control de prueba"
                )
            )[:160],
        )
        LaboratoryRecord.objects.filter(pk=doc.pk).update(confirmed_at=now)
    foreign = make_confirmed(other)
    empty_document = make_document(owner, title="Documento sin confirmar")
    pending = make_draft(empty_document, "corrected", "2026-11-11")
    records = list(LaboratoryRecord.objects.filter(document__owner=owner))
    records.sort(
        key=lambda r: (
            r.content["emission_date"]["value"] or "",
            r.confirmed_at,
            r.document_id,
        ),
        reverse=True,
    )
    scenario = {
        "expected": [str(r.document_id) for r in records],
        "foreign": str(foreign.pk),
        "unavailable": str(records[20].document_id),
        "pending": str(empty_document.pk),
        "pending_draft": str(pending.pk),
    }
    (EVIDENCE / "scenario.json").write_text(json.dumps(scenario, indent=2) + "\n")
    (EVIDENCE / "persistence-before.json").write_text(
        json.dumps(snapshot(), indent=2) + "\n"
    )
    print("Preparados 41 confirmados propios, 1 ajeno y 1 borrador pendiente.")


command = sys.argv[1]
if command == "seed":
    seed()
elif command in {"hide", "restore"}:
    scenario = json.loads((EVIDENCE / "scenario.json").read_text())
    doc = Document.objects.get(pk=scenario["unavailable"])
    source = Path(private_storage().path(doc.storage_key))
    hidden = source.with_suffix(".unavailable")
    (source if command == "hide" else hidden).rename(
        hidden if command == "hide" else source
    )
    print(
        "Fuente ficticia "
        + ("retirada temporalmente." if command == "hide" else "restaurada.")
    )
elif command == "compare":
    before = json.loads((EVIDENCE / "persistence-before.json").read_text())
    after = snapshot()
    assert before == after, "Las lecturas alteraron la persistencia"
    (EVIDENCE / "persistence-after.json").write_text(json.dumps(after, indent=2) + "\n")
    print("Persistencia idéntica antes y después de las lecturas y pruebas de acceso.")
elif command == "snapshot-final":
    before = json.loads((EVIDENCE / "persistence-after.json").read_text())
    after = snapshot()
    scenario = json.loads((EVIDENCE / "scenario.json").read_text())
    for name in ("Document", "Attempt", "originals"):
        assert before[name] == after[name], name
    previous_records = {r["document_id"]: r for r in before["LaboratoryRecord"]}
    for record in after["LaboratoryRecord"]:
        if record["document_id"] in previous_records:
            assert record == previous_records[record["document_id"]]
        else:
            assert record["document_id"] == scenario["pending"]
    for name, key in (("Draft", "id"), ("ProcessingState", "document_id")):
        previous = {r[key]: r for r in before[name]}
        target = scenario["pending_draft"] if name == "Draft" else scenario["pending"]
        for record in after[name]:
            if record[key] != target:
                assert record == previous[record[key]]
            else:
                assert record["version"] == previous[target]["version"] + 1
    assert len(after["ProcessingOperation"]) == len(before["ProcessingOperation"]) + 1
    assert all(r in after["ProcessingOperation"] for r in before["ProcessingOperation"])
    operation = next(
        r
        for r in after["ProcessingOperation"]
        if r not in before["ProcessingOperation"]
    )
    assert (
        operation["command"] == "confirm"
        and operation["document_id"] == scenario["pending"]
    )
    assert len(after["LaboratoryRecord"]) == 43
    (EVIDENCE / "persistence-final.json").write_text(json.dumps(after, indent=2) + "\n")
    print("Nueva confirmación separada registrada: 42 propias y 1 ajena.")
else:
    raise ValueError(command)
