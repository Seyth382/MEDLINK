"""Huella reproducible de datos ficticios antes/después de recrear servicios."""
import hashlib
import json
import sys
from pathlib import Path

import django

sys.path.insert(0, "/app")
django.setup()

from apps.documents.models import Document  # noqa: E402
from apps.documents.storage import private_storage  # noqa: E402
from apps.profiles.models import Profile, ProfileUsername  # noqa: E402
from apps.sharing.models import AccessOperation, DocumentAccess  # noqa: E402
from apps.reports.models import Report, ReportOperation  # noqa: E402
from apps.health.models import LaboratoryRecord  # noqa: E402

result = {}
for model in [Document, DocumentAccess, AccessOperation, Report, ReportOperation, LaboratoryRecord, Profile, ProfileUsername]:
    rows = list(model.objects.order_by("pk").values())
    result[model.__name__] = {"count": len(rows), "sha256": hashlib.sha256(json.dumps(rows, default=str, sort_keys=True).encode()).hexdigest()}
result["originals"] = {}
for document in Document.objects.all():
    with private_storage().open(document.storage_key, "rb") as file:
        digest = hashlib.sha256(file.read()).hexdigest()
    assert digest == document.digest
    result["originals"][str(document.pk)] = digest
file = Path("/evidence/persistence.json")
if sys.argv[1] == "capture":
    file.write_text(json.dumps({"before": result}, indent=2) + "\n")
else:
    saved = json.loads(file.read_text())
    assert saved["before"] == result, "La recreación cambió datos u originales."
    saved.update(after=result, identical=True)
    file.write_text(json.dumps(saved, indent=2) + "\n")
print(json.dumps({name: data["count"] for name,data in result.items() if name != "originals"}))
