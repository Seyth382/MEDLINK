"""Prepara únicamente los modelos ya verificados de FEAT-011, antes del build."""

import hashlib
import json
import shutil
from pathlib import Path

root = Path(__file__).resolve().parent
assets = json.loads((root / "assets.lock.json").read_text())["assets"]
(root / "models").mkdir(exist_ok=True)
for name, item in assets.items():
    source = root.parent / "laboratory_extraction" / "models" / name
    data = source.read_bytes()
    if len(data) != item["bytes"] or hashlib.sha256(data).hexdigest() != item["sha256"]:
        raise SystemExit("Artefacto de evaluación no íntegro: " + name)
    shutil.copyfile(source, root / "models" / name)
print("Cinco artefactos íntegros preparados localmente.")
