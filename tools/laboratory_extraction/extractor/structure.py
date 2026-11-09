"""Reglas generales compartidas; no conocen casos, referencias ni métricas."""

import datetime
import re
import statistics
import unicodedata

from contract import FIELDS

MONTHS = {
    name: i
    for i, name in enumerate(
        (
            "enero",
            "febrero",
            "marzo",
            "abril",
            "mayo",
            "junio",
            "julio",
            "agosto",
            "septiembre",
            "octubre",
            "noviembre",
            "diciembre",
        ),
        1,
    )
}
HEADERS = ("determinacion", "resultado", "unidad", "referencia")


def fold(text):
    return "".join(
        c
        for c in unicodedata.normalize("NFD", text.lower())
        if unicodedata.category(c) != "Mn"
    )


def field(tokens=(), normalized=None):
    return {
        "state": "present" if tokens else "absent",
        "text": " ".join(t["text"] for t in tokens) if tokens else None,
        "normalized": normalized,
        "region_ids": [t["id"] for t in tokens],
        "candidates": [],
    }


def group_lines(tokens):
    if not tokens:
        return []
    tolerance = statistics.median(t["box"][3] - t["box"][1] for t in tokens) * 0.65
    lines = []
    for token in sorted(tokens, key=lambda t: (sum(t["box"][1::2]) / 2, t["box"][0])):
        cy = (token["box"][1] + token["box"][3]) / 2
        closest = min(lines, key=lambda line: abs(line["cy"] - cy), default=None)
        if closest is None or abs(closest["cy"] - cy) > max(tolerance, 1):
            lines.append({"cy": cy, "tokens": [token]})
        else:
            closest["tokens"].append(token)
            closest["cy"] = statistics.mean(
                (t["box"][1] + t["box"][3]) / 2 for t in closest["tokens"]
            )
    return [
        sorted(line["tokens"], key=lambda t: t["box"][0])
        for line in sorted(lines, key=lambda line: line["cy"])
    ]


def calendar(text):
    text = fold(text)
    match = re.search(r"(\d{1,2}) de (\w+) de (\d{4})", text)
    try:
        if match:
            return datetime.date(
                int(match[3]), MONTHS[match[2]], int(match[1])
            ).isoformat()
        match = re.search(r"\b(\d{4})-(\d{2})-(\d{2})\b", text)
        if match:
            return datetime.date(*map(int, match.groups())).isoformat()
        match = re.search(r"\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b", text)
        if match:
            return datetime.date(
                int(match[3]), int(match[2]), int(match[1])
            ).isoformat()
    except (ValueError, KeyError):
        return None
    return None


def structure(pages):
    rows = []
    dates = []
    all_text = []
    has_header = False
    for page in pages:
        starts = None
        row_number = 0
        for tokens in group_lines(page["regions"]):
            text = " ".join(t["text"] for t in tokens)
            simple = fold(text)
            all_text.append(simple)
            if "fecha" in simple and "emision" in simple:
                value = calendar(text)
                if value:
                    dates.append(field(tokens, value))
            header_tokens = []
            for name in HEADERS:
                header_tokens.append(
                    next((t for t in tokens if name in fold(t["text"])), None)
                )
            if all(header_tokens):
                starts = [t["box"][0] for t in header_tokens]
                has_header = True
                continue
            if starts is None:
                continue
            # Una nueva sección termina la tabla sin crear filas desde su prosa.
            if any(s in simple for s in ("observaciones:", "firma:", "fecha de")):
                starts = None
                continue
            columns = [[] for _ in FIELDS]
            boundaries = [
                starts[i]
                - min((starts[i] - starts[i - 1]) * 0.2, page["width"] * 0.025)
                for i in range(1, 4)
            ]
            for token in tokens:
                column = sum(token["box"][0] >= edge for edge in boundaries)
                columns[column].append(token)
            if not columns[0] or not columns[1]:
                continue
            row_number += 1
            rows.append(
                {
                    "id": f"p{page['page']}-r{row_number}",
                    "page": page["page"],
                    "fields": {
                        name: field(values)
                        for name, values in zip(FIELDS, columns, strict=True)
                    },
                }
            )
    unique_dates = {}
    for value in dates:
        unique_dates.setdefault(value["normalized"], value)
    emission = field()
    if len(unique_dates) == 1:
        emission = next(iter(unique_dates.values()))
    elif len(unique_dates) > 1:
        emission = {
            "state": "ambiguous",
            "text": None,
            "normalized": None,
            "region_ids": [],
            "candidates": list(unique_dates.values()),
        }
    text = "\n".join(all_text)
    if rows:
        state = "date_conflict" if len(unique_dates) > 1 else "readable"
    elif "receta" in text or "prescripcion" in text:
        state = "out_of_scope"
        emission = field()
    elif has_header or any(p["route"] == "ocr" for p in pages):
        state = "unreadable"
        emission = field()
    else:
        state = "no_content"
        emission = field()
    return {
        "schema_version": 1,
        "execution_status": "completed",
        "state": state,
        "pages": pages,
        "rows": rows,
        "emission_date": emission,
    }
