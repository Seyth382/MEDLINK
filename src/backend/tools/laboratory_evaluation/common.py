import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2].parent.parent
DATASET = ROOT / "docs/evaluation/laboratory"
FONT = ROOT / "src/frontend/src/shared/assets/K2D-Regular.ttf"
VERSION = "1.0.0"
CASE_IDS = [f"LAB-{number:02}" for number in range(1, 13)]
FIELDS = ("analyte", "result", "unit", "reference")
STATES = {
    **dict.fromkeys(CASE_IDS[:8], "readable"),
    "LAB-09": "no_content",
    "LAB-10": "unreadable",
    "LAB-11": "out_of_scope",
    "LAB-12": "date_conflict",
}


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_json(path: Path):
    if path.stat().st_size > 2 * 1024 * 1024:
        raise ValueError(f"JSON demasiado grande: {path.name}")
    return json.loads(path.read_text(encoding="utf-8"))


def local_path(root: Path, name: str) -> Path:
    path = (root / name).resolve()
    if Path(name).is_absolute() or not path.is_relative_to(root.resolve()):
        raise ValueError(f"Ruta fuera del conjunto: {name}")
    if not path.is_file():
        raise ValueError(f"Falta archivo: {name}")
    return path
