"""Contrato de evaluación, sin dependencias ni referencias del conjunto."""

import datetime
import json
import math
from pathlib import Path

SCHEMA_VERSION = 1
FIELDS = ("analyte", "result", "unit", "reference")
CONTENT_STATES = {
    "readable",
    "no_content",
    "unreadable",
    "out_of_scope",
    "date_conflict",
}


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def write_json(path, value):
    # El destino exclusivo lo crea el coordinador; jamás sustituir otra salida.
    with Path(path).open("x", encoding="utf-8") as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2, allow_nan=False)
        stream.write("\n")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_output(data):
    require(isinstance(data, dict), "Salida debe ser objeto")
    require(data.get("schema_version") == SCHEMA_VERSION, "Versión inválida")
    require(data.get("execution_status") == "completed", "Ejecución incompleta")
    require(data.get("state") in CONTENT_STATES, "Estado de contenido inválido")
    pages = data.get("pages")
    require(isinstance(pages, list) and bool(pages), "Faltan páginas")
    regions = {}
    for number, page in enumerate(pages, 1):
        require(page.get("page") == number, "Secuencia de páginas inválida")
        require(page.get("route") in {"direct", "ocr"}, "Ruta inválida")
        for name in ("width", "height", "scale"):
            v = page.get(name)
            require(
                isinstance(v, (int, float)) and math.isfinite(v) and v > 0,
                "Dimensión inválida",
            )
        raw = page.get("raw_path")
        require(isinstance(raw, str) and Path(raw).name == raw, "Ruta cruda inválida")
        require(isinstance(page.get("regions"), list), "Faltan regiones")
        for region in page["regions"]:
            rid = region.get("id")
            require(isinstance(rid, str) and rid not in regions, "Región duplicada")
            box = region.get("box")
            require(isinstance(box, list) and len(box) == 4, "Caja inválida")
            require(
                all(isinstance(v, (int, float)) and math.isfinite(v) for v in box),
                "Coordenadas inválidas",
            )
            require(0 <= box[0] <= box[2] <= page["width"] + 1, "Caja fuera de página")
            require(0 <= box[1] <= box[3] <= page["height"] + 1, "Caja fuera de página")
            require(isinstance(region.get("text"), str), "Texto de región inválido")
            regions[rid] = (number, region)

    def field(value, page=None, date=False):
        require(isinstance(value, dict), "Campo inválido")
        require(
            value.get("state") in {"present", "absent", "ambiguous"},
            "Estado de campo inválido",
        )
        ids = value.get("region_ids")
        require(isinstance(ids, list), "Falta procedencia")
        require(len(set(ids)) == len(ids), "Procedencia duplicada")
        require(all(rid in regions for rid in ids), "Procedencia desconocida")
        if page is not None:
            require(all(regions[rid][0] == page for rid in ids), "Página incorrecta")
        if value["state"] == "present":
            require(
                isinstance(value.get("text"), str) and bool(value["text"].strip()),
                "Valor vacío",
            )
            require(bool(ids), "Valor sin región")
            # Se conserva exactamente el texto derivado de las regiones leídas.
            require(
                " ".join(value["text"].split())
                == " ".join(" ".join(regions[rid][1]["text"] for rid in ids).split()),
                "Texto sin respaldo en lectura",
            )
        else:
            require(value.get("text") is None, "Valor en ausencia/ambigüedad")
            require(
                value.get("normalized") is None, "Normalización en ausencia/conflicto"
            )
        if date and value["state"] == "present":
            require(isinstance(value.get("normalized"), str), "Fecha sin normalización")
            datetime.date.fromisoformat(value["normalized"])
        if not date:
            require(value["state"] != "ambiguous", "Ambigüedad de tabla inválida")
            require(value.get("normalized") is None, "Tabla convertida")
        candidates = value.get("candidates")
        require(isinstance(candidates, list), "Candidatos inválidos")
        if value["state"] == "ambiguous":
            require(date and len(candidates) >= 2, "Conflicto sin candidatos")
            for candidate in candidates:
                require(candidate.get("state") == "present", "Candidato sin valor")
                field(candidate, date=True)
        else:
            require(not candidates, "Candidatos fuera de conflicto")

    require(isinstance(data.get("rows"), list), "Faltan filas")
    seen = set()
    for row in data["rows"]:
        require(
            isinstance(row.get("id"), str) and row["id"] not in seen,
            "Identificador de fila repetido",
        )
        seen.add(row["id"])
        require(
            type(row.get("page")) is int and 1 <= row["page"] <= len(pages),
            "Página de fila inválida",
        )
        require(set(row.get("fields", {})) == set(FIELDS), "Columnas inválidas")
        for value in row["fields"].values():
            field(value, row["page"])
    field(data.get("emission_date"), date=True)
    return data
