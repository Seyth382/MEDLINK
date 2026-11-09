"""Comprueba artefactos y vigencia de evidencia; no evalúa un motor."""

import argparse
import datetime
import importlib.metadata
import json
import platform
import subprocess
import sys
from pathlib import Path

from .common import (
    CASE_IDS,
    DATASET,
    FIELDS,
    ROOT,
    STATES,
    VERSION,
    digest,
    local_path,
    read_json,
)

FORMATS = {"JPEG": 10, "PNG": 11, "PDF": 12}
COUNTS = dict(zip(CASE_IDS, [3, 3, 3, 3, 4, 6, 3, 3, 0, 0, 0, 3], strict=True))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def source(value, pages, row=None, column=None):
    require(isinstance(value, dict), "Procedencia inválida")
    require(
        type(value.get("page")) is int and 1 <= value["page"] <= pages,
        "Página inválida",
    )
    require(value.get("section") in {"header", "table", "document"}, "Sección inválida")
    require(
        isinstance(value.get("location"), str) and value["location"].strip(),
        "Falta ubicación",
    )
    if row is not None:
        require(value.get("row") == row, "Fila de procedencia incorrecta")
    if column is not None:
        require(value.get("column") == column, "Columna de procedencia incorrecta")


def field(value, pages, row=None, column=None):
    require(isinstance(value, dict), "Campo inválido")
    state = value.get("state")
    require(state in {"present", "absent", "ambiguous"}, "Estado de campo inválido")
    require(
        set(value) == {"state", "text", "normalized", "source", "candidates"},
        "Esquema de campo inválido",
    )
    source(value["source"], pages, row, column)
    if state == "present":
        require(isinstance(value["text"], str) and value["text"].strip(), "Valor vacío")
        require(value["candidates"] == [], "Candidatos en campo presente")
    else:
        require(
            value["text"] is None and value["normalized"] is None, "Valor sin soporte"
        )
        require(isinstance(value["candidates"], list), "Candidatos inválidos")
        if state == "absent":
            require(value["candidates"] == [], "Candidatos en ausencia")
        else:
            require(len(value["candidates"]) >= 2, "Conflicto sin candidatos")
            for candidate in value["candidates"]:
                require(
                    set(candidate) == {"text", "normalized", "source"},
                    "Candidato inválido",
                )
                require(
                    isinstance(candidate["text"], str) and candidate["text"].strip(),
                    "Candidato vacío",
                )
                datetime.date.fromisoformat(candidate["normalized"])
                source(candidate["source"], pages)
    if value["normalized"] is not None:
        datetime.date.fromisoformat(value["normalized"])


def reference(ref, case):
    require(
        set(ref)
        == {
            "schema_version",
            "dataset_version",
            "case_id",
            "file",
            "state",
            "condition",
            "emission_date",
            "rows",
        },
        "Esquema de referencia inválido",
    )
    require(
        ref["schema_version"] == 1 and ref["dataset_version"] == VERSION,
        "Versión de referencia inválida",
    )
    require(
        ref["case_id"] == case["id"] and ref["file"] == case["file"],
        "Referencia de otro caso",
    )
    require(ref["state"] == STATES[case["id"]], "Estado global incorrecto")
    source(ref["condition"], case["pages"])
    field(ref["emission_date"], case["pages"])
    date_state = (
        "ambiguous"
        if case["id"] == "LAB-12"
        else "absent"
        if case["id"] in CASE_IDS[8:11]
        else "present"
    )
    require(ref["emission_date"]["state"] == date_state, "Estado de fecha incorrecto")
    require(
        isinstance(ref["rows"], list) and len(ref["rows"]) == COUNTS[case["id"]],
        "Cobertura de filas incorrecta",
    )
    ids, positions = set(), set()
    for row in ref["rows"]:
        require(set(row) == {"id", "page", "row", "fields"}, "Esquema de fila inválido")
        require(
            isinstance(row["id"], str) and row["id"] and row["id"] not in ids,
            "Fila repetida",
        )
        require(type(row["row"]) is int and row["row"] > 0, "Número de fila inválido")
        require(
            type(row["page"]) is int and 1 <= row["page"] <= case["pages"],
            "Página de fila inválida",
        )
        position = (row["page"], row["row"])
        require(position not in positions, "Procedencia de fila repetida")
        ids.add(row["id"])
        positions.add(position)
        require(set(row["fields"]) == set(FIELDS), "Campos de fila incompletos")
        for column, name in enumerate(FIELDS, 1):
            value = row["fields"][name]
            field(value, case["pages"], row["row"], column)
            require(
                value["source"]["page"] == row["page"], "Página de campo incorrecta"
            )
            require(
                value["normalized"] is None and value["state"] != "ambiguous",
                "Conversión de dato literal",
            )
            if name in {"analyte", "result"}:
                require(value["state"] == "present", "Falta determinación o resultado")
    if case["id"] == "LAB-05":
        require(
            {page for page, _ in positions} == {1, 2}, "Falta continuación de tabla"
        )


def child(script, path):
    process = subprocess.Popen(
        [sys.executable, "-I", str(script), str(path)],
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        close_fds=True,
    )
    try:
        output, _ = process.communicate(timeout=15)
    except subprocess.TimeoutExpired as exc:
        process.kill()
        process.communicate()
        raise ValueError("Inspección agotó 15 segundos") from exc
    finally:
        if process.poll() is None:
            process.kill()
            process.wait()
    return process.returncode, output


def verify(root: Path, artifact_dir: Path | None = None):
    catalog = read_json(root / "catalog.json")
    require(
        catalog["dataset_version"] == VERSION and catalog["schema_version"] == 1,
        "Versión de catálogo inválida",
    )
    require(
        catalog["tools"]["python"] == platform.python_version(),
        "Versión Python distinta",
    )
    for name in ("pillow", "pypdf", "reportlab"):
        require(
            importlib.metadata.version(name) == catalog["tools"][name],
            f"Versión distinta: {name}",
        )
    for item in catalog["inputs"]:
        require(
            digest(local_path(ROOT, item["path"])) == item["sha256"],
            f"Entrada modificada: {item['path']}",
        )
    definitions = read_json(root / "definitions.json")
    require(
        definitions["dataset_version"] == VERSION, "Versión de definiciones inválida"
    )
    require(
        digest(root / "definitions.json") == catalog["definitions_sha256"],
        "Definiciones modificadas",
    )
    cases = catalog["cases"]
    require(
        [c["id"] for c in cases] == CASE_IDS,
        "Casos faltantes, repetidos o desordenados",
    )
    require(
        [c["id"] for c in definitions["cases"]] == CASE_IDS, "Definiciones incompletas"
    )
    review = read_json(root / "review/visual-review.json")
    require(
        review["catalog_sha256"] == digest(root / "catalog.json")
        and review["dataset_version"] == VERSION,
        "Revisión visual invalidada",
    )
    require(
        review["reviewer"] and review["reviewed_at"] and review["method"],
        "Falta revisor, fecha o método",
    )
    datetime.date.fromisoformat(review["reviewed_at"])
    require(
        [r["case_id"] for r in review["cases"]] == CASE_IDS,
        "Revisión visual incompleta",
    )
    files, refs = set(), set()
    family_references = []
    for case, definition, reviewed in zip(
        cases, definitions["cases"], review["cases"], strict=True
    ):
        cid = case["id"]
        expected_format = (
            "PNG"
            if cid in {"LAB-02", "LAB-07", "LAB-10"}
            else "JPEG"
            if cid == "LAB-03"
            else "PDF"
        )
        require(case["format"] == expected_format, "Formato incorrecto")
        require(
            case["version"] == VERSION and definition["version"] == VERSION,
            "Versión de caso inválida",
        )
        require(case["pages"] == (2 if cid == "LAB-05" else 1), "Páginas incorrectas")
        require(
            case["family"] == ("FAM-01" if cid in CASE_IDS[:4] else f"FAM-{cid[-2:]}"),
            "Familia incorrecta",
        )
        for key in ("family", "format", "transformations", "version"):
            require(case[key] == definition[key], f"Definición discordante: {key}")
        require(
            case["file"] == f"files/{definition['filename']}", "Archivo discordante"
        )
        require(
            case["origin"] == "generated_from_scratch" and case["purpose"],
            "Falta origen o propósito",
        )
        require(
            case["file"] not in files and case["reference"] not in refs,
            "Archivo o referencia repetidos",
        )
        files.add(case["file"])
        refs.add(case["reference"])
        path = (
            local_path(artifact_dir, definition["filename"])
            if artifact_dir
            else local_path(root, case["file"])
        )
        ref_path = local_path(root, case["reference"])
        require(0 < path.stat().st_size <= 10 * 1024 * 1024, "Tamaño fuera de límites")
        require(digest(path) == case["sha256"], f"Archivo modificado: {cid}")
        require(
            digest(ref_path) == case["reference_sha256"],
            f"Referencia modificada: {cid}",
        )
        ref = read_json(ref_path)
        reference(ref, case)
        if cid in CASE_IDS[:4]:
            family_references.append((ref["emission_date"], ref["rows"]))
        require(
            reviewed["file_sha256"] == case["sha256"]
            and reviewed["reference_sha256"] == case["reference_sha256"],
            "Revisión de otro contenido",
        )
        require(
            reviewed["result"] == "matches_reference" and reviewed["notes"],
            "Revisión no conforme",
        )
        require(len(reviewed["captures"]) == case["pages"], "Falta captura de página")
        for page, capture in enumerate(reviewed["captures"], 1):
            require(capture["page"] == page, "Página de captura incorrecta")
            require(
                digest(local_path(root, capture["path"])) == capture["sha256"],
                "Captura modificada",
            )
        code, _ = child(ROOT / "src/backend/apps/documents/inspect_file.py", path)
        require(
            code == FORMATS[case["format"]], f"Inspector FEAT-009 rechazó {cid}: {code}"
        )
        if case["format"] == "PDF":
            code, output = child(Path(__file__).with_name("structure.py"), path)
            require(code == 0, f"Estructura PDF inválida: {cid}")
            pages = json.loads(output)
            require(len(pages) == case["pages"], "Cantidad de páginas incorrecta")
            for page in pages:
                if cid == "LAB-04":
                    require(
                        page["text_operations"] == 0 and page["images"] > 0,
                        "PDF rasterizado con texto o sin imagen",
                    )
                else:
                    require(page["text_operations"] > 0, "PDF sin texto previsto")
    require(
        all(value == family_references[0] for value in family_references),
        "Familia con referencias semánticas distintas",
    )
    require(
        {p.name for p in (artifact_dir or root / "files").iterdir()}
        == {Path(f).name for f in files},
        "Archivos adicionales o faltantes",
    )
    require(
        {p.name for p in (root / "references").iterdir()}
        == {Path(f).name for f in refs},
        "Referencias adicionales o faltantes",
    )
    template = read_json(root / "report-template.json")
    require(
        template["catalog_sha256"] == digest(root / "catalog.json")
        and template["dataset_version"] == VERSION,
        "Plantilla de otra versión",
    )
    require(
        template["execution_status"] == "not_run" and template["tool"] is None,
        "Plantilla simula ejecución",
    )
    require(
        [c["case_id"] for c in template["cases"]] == CASE_IDS, "Plantilla incompleta"
    )
    for result, case in zip(template["cases"], cases, strict=True):
        require(
            result["format"] == case["format"] and result["family"] == case["family"],
            "Agrupación de plantilla incorrecta",
        )
        require(
            all(
                result[key] is None
                for key in (
                    "status",
                    "duration_seconds",
                    "error",
                    "rows",
                    "fields",
                    "precision",
                    "recall",
                    "provenance",
                    "absence_fidelity",
                    "ambiguity_fidelity",
                    "strict_match",
                )
            ),
            "Resultados fingidos",
        )
    print(
        "12 casos válidos; hashes, referencias, revisión visual y plantilla vigentes."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=DATASET)
    parser.add_argument(
        "--artifact-dir", type=Path, help="Contrastar una regeneración temporal"
    )
    args = parser.parse_args()
    try:
        verify(args.dataset, args.artifact_dir)
    except (ValueError, KeyError, TypeError, OSError) as exc:
        sys.exit(f"Verificación fallida: {exc}")
