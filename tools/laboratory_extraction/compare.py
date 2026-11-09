"""Comparación posterior con correspondencias revisadas; fuera del extractor."""

import argparse
import copy
import hashlib
import json
import statistics
import time
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

from contract import FIELDS, read_json, require, validate_output, write_json
from coordinator import DATASET, code_identity, dataset_identity, digest
from extractor.structure import calendar


def normalized(text):
    return " ".join(text.split())


def ratios(counts):
    require(
        counts["expected"]
        == counts["correct"] + counts["incorrect"] + counts["omitted"],
        "Identidad E=C+I+O incumplida",
    )
    require(
        counts["produced"]
        == counts["correct"] + counts["incorrect"] + counts["additional"],
        "Identidad P=C+I+A incumplida",
    )
    return {
        "precision": counts["correct"] / counts["produced"]
        if counts["produced"]
        else None,
        "recall": counts["correct"] / counts["expected"]
        if counts["expected"]
        else None,
        "precision_reason": None if counts["produced"] else "No aplica",
        "recall_reason": None if counts["expected"] else "No aplica",
    }


def validate_mapping(mapping, reference, prediction):
    require(
        bool(mapping.get("reviewer")) and bool(mapping.get("reviewed_at")),
        "Falta revisión visual",
    )
    require(mapping.get("review_status") == "reviewed", "Correspondencias sin revisar")
    predicted = {row["id"]: row for row in prediction["rows"]}
    expected = {row["id"]: row for row in reference["rows"]}
    seen_pred, seen_expected = set(), set()
    for pair in mapping["pairs"]:
        p, e = pair["predicted"], pair["expected"]
        require(p in predicted and e in expected, "Fila de correspondencia desconocida")
        require(
            p not in seen_pred and e not in seen_expected, "Emparejamiento reutilizado"
        )
        require(predicted[p]["page"] == expected[e]["page"], "Página no corresponde")
        require(set(pair["correct_columns"]) <= set(FIELDS), "Columna desconocida")
        seen_pred.add(p)
        seen_expected.add(e)
    duplicates = mapping.get("duplicates", {})
    for p, e in duplicates.items():
        require(
            p in predicted and p not in seen_pred and e in seen_expected,
            "Duplicado sin pareja original",
        )
    return {pair["expected"]: pair for pair in mapping["pairs"]}


def evaluate(reference, prediction, mapping, execution):
    complete = execution["status"] == "completed"
    if complete:
        validate_output(prediction)
        pairs = validate_mapping(mapping, reference, prediction)
        predicted = {row["id"]: row for row in prediction["rows"]}
    else:
        # Una salida parcial jamás obtiene aciertos de contenido.
        pairs, predicted = {}, {}
        prediction = {
            "state": None,
            "rows": [],
            "emission_date": {
                "state": "absent",
                "text": None,
                "candidates": [],
                "normalized": None,
            },
        }
        mapping = {"duplicates": {}, "date_provenance": False}
    counts = {
        key: 0
        for key in (
            "expected",
            "produced",
            "correct",
            "incorrect",
            "omitted",
            "additional",
        )
    }
    row_counts = {
        key: 0
        for key in (
            "expected",
            "correct",
            "incorrect",
            "omitted",
            "additional",
            "duplicated",
        )
    }
    absences = []
    details = []

    def compare_field(expected, produced, provenance, location, date=False):
        e = expected["state"] == "present"
        p = produced["state"] == "present"
        counts["expected"] += int(e)
        counts["produced"] += int(p)
        correct = False
        category = "no_value"
        if e and p:
            same = (
                expected["normalized"]
                == produced.get("normalized")
                == calendar(produced["text"])
                if date
                else normalized(expected["text"]) == normalized(produced["text"])
            )
            correct = same and provenance
            category = "correct" if correct else "incorrect"
        elif e:
            category = "omitted"
        elif p:
            category = "additional"
        else:
            correct = expected["state"] == produced["state"] and provenance
        if category in counts:
            counts[category] += 1
        if expected["state"] == "absent":
            absences.append({"location": location, "correct": correct})
        details.append(
            {
                "location": location,
                "category": category,
                "provenance": provenance,
                "correct": correct,
            }
        )
        return correct

    absent = {"state": "absent", "text": None, "normalized": None, "candidates": []}
    used = set()
    for row in reference["rows"]:
        row_counts["expected"] += 1
        pair = pairs.get(row["id"])
        actual = predicted[pair["predicted"]] if pair else None
        if pair:
            used.add(pair["predicted"])
        correct = True
        for name in FIELDS:
            good = compare_field(
                row["fields"][name],
                actual["fields"][name] if actual else absent,
                bool(pair and name in pair["correct_columns"]),
                f"{row['id']}/{name}",
            )
            correct = correct and good
        row_counts[
            "omitted" if not pair else "correct" if correct else "incorrect"
        ] += 1
    for pid, row in predicted.items():
        if pid in used:
            continue
        duplicate = pid in mapping.get("duplicates", {})
        row_counts["duplicated" if duplicate else "additional"] += 1
        for value in row["fields"].values():
            if value["state"] == "present":
                counts["produced"] += 1
                counts["additional"] += 1
    date_expected = reference["emission_date"]
    date_produced = prediction["emission_date"]
    date_correct = compare_field(
        date_expected,
        date_produced,
        bool(mapping.get("date_provenance")),
        "emission_date",
        date=True,
    )
    ambiguity = True
    if date_expected["state"] == "ambiguous":
        expected_dates = [c["normalized"] for c in date_expected["candidates"]]
        produced_dates = [
            c.get("normalized") for c in date_produced.get("candidates", [])
        ]
        ambiguity = (
            date_produced["state"] == "ambiguous"
            and Counter(expected_dates) == Counter(produced_dates)
            and all(
                c.get("normalized") == calendar(c["text"])
                for c in date_produced.get("candidates", [])
            )
            and bool(mapping.get("date_provenance"))
        )
        date_correct = ambiguity
    state_correct = complete and reference["state"] == prediction["state"]
    strict = (
        complete
        and state_correct
        and date_correct
        and ambiguity
        and row_counts["correct"] == row_counts["expected"]
        and not any(
            row_counts[k] for k in ("incorrect", "omitted", "additional", "duplicated")
        )
        and all(a["correct"] for a in absences)
    )
    return {
        "rows": row_counts,
        "fields": counts,
        **ratios(counts),
        "absence_fidelity": absences,
        "ambiguity_fidelity": ambiguity,
        "state_correct": state_correct,
        "provenance": details,
        "strict_match": strict,
    }


def aggregate(cases):
    fields = {key: sum(c["fields"][key] for c in cases) for key in cases[0]["fields"]}
    rows = {key: sum(c["rows"][key] for c in cases) for key in cases[0]["rows"]}
    return {
        "counts": fields,
        "rows": rows,
        **ratios(fields),
        "strict_match": all(c["strict_match"] for c in cases),
    }


def decision(results):
    eligible = []
    evidence = {}
    for engine, cases in results.items():
        durations = [
            c["duration_seconds"] for c in cases if c["duration_seconds"] is not None
        ]
        consistent = all(
            len({c.get("content_signature") for c in cases if c["case_id"] == case_id})
            <= 1
            for case_id in {c["case_id"] for c in cases}
        )
        valid = (
            consistent
            and len(cases) == 36
            and len(durations) == 36
            and {(c["repetition"], c["case_id"]) for c in cases}
            == {(r, f"LAB-{i:02}") for r in range(1, 4) for i in range(1, 13)}
            and {c["repetition"] for c in cases} == {1, 2, 3}
            and all(
                c["status"] == "completed"
                and c["strict_match"]
                and 0 < c["duration_seconds"] <= 30
                for c in cases
            )
        )
        score = (
            (max(durations), statistics.median(durations))
            if durations
            else (None, None)
        )
        evidence[engine] = {
            "eligible": valid,
            "content_consistent": consistent,
            "maximum_seconds": score[0],
            "median_seconds": score[1],
            "strict_cases": sum(c["strict_match"] for c in cases),
            "attempts": len(cases),
        }
        if valid:
            eligible.append((score, engine))
    eligible.sort()
    winners = (
        [engine for score, engine in eligible if score == eligible[0][0]]
        if eligible
        else []
    )
    return {
        "recommendation": "none"
        if not winners
        else "tie"
        if len(winners) > 1
        else winners[0],
        "alternatives": evidence,
    }


def compare_run(run_path):
    started = time.monotonic()
    started_at = datetime.now(UTC).isoformat()
    manifest = read_json(run_path / "completed.json")
    require(dataset_identity() == manifest["dataset"], "Conjunto cambiado")
    require(code_identity() == manifest["code"], "Código cambiado después de medir")
    template = read_json(DATASET / "report-template.json")
    results = {}
    for engine in ("tesseract", "rapidocr"):
        results[engine] = []
        for repetition in range(1, 4):
            report = copy.deepcopy(template)
            report.update(
                {
                    "execution_status": "completed",
                    "tool": engine,
                    "tool_version": "5.5.4" if engine == "tesseract" else "3.10.0",
                    "configuration": manifest["configuration"],
                    "environment": manifest["image"],
                    "started_at": manifest["started_at"],
                    "finished_at": manifest["finished_at"],
                    "maximum_duration_seconds": 30,
                    "repetition": repetition,
                    "engine_acceptance_thresholds": (
                        "spec FEAT-011 sección 7, 12/12 estrictos en las tres pasadas"
                    ),
                }
            )
            for case in report["cases"]:
                path = run_path / engine / str(repetition) / case["case_id"]
                execution = read_json(path / "execution.json")
                attempt = next(
                    a
                    for a in manifest["attempts"]
                    if a["path"] == path.relative_to(run_path).as_posix()
                )
                require(
                    attempt["execution_sha256"] == digest(path / "execution.json"),
                    "Registro de ejecución cambiado",
                )
                for name, expected_hash in execution["artifact_hashes"].items():
                    require(
                        digest(path / name) == expected_hash,
                        "Artefacto de extracción cambiado",
                    )
                reference_path = DATASET / "references" / f"{case['case_id']}.json"
                prediction = (
                    read_json(path / "prediction.json")
                    if execution["status"] == "completed"
                    else None
                )
                mapping = (
                    read_json(path / "correspondence.json")
                    if prediction is not None
                    else None
                )
                if mapping is not None:
                    require(
                        mapping["prediction_sha256"] == digest(path / "prediction.json")
                        and mapping["reference_sha256"] == digest(reference_path)
                        and mapping["execution_sha256"]
                        == digest(path / "execution.json"),
                        "Correspondencia de otra salida",
                    )
                    for overlay, expected_hash in mapping["overlays"].items():
                        require(
                            digest(run_path / overlay) == expected_hash,
                            "Superposición cambiada",
                        )
                metrics = evaluate(
                    read_json(reference_path), prediction, mapping, execution
                )
                content = (
                    {
                        "state": prediction["state"],
                        "rows": [
                            {
                                name: normalized(row["fields"][name]["text"])
                                if row["fields"][name]["text"] is not None
                                else None
                                for name in FIELDS
                            }
                            for row in prediction["rows"]
                        ],
                        "date": prediction["emission_date"],
                    }
                    if prediction
                    else None
                )
                signature = hashlib.sha256(
                    json.dumps(content, sort_keys=True).encode()
                ).hexdigest()
                case.update(
                    {
                        **metrics,
                        "status": execution["status"],
                        "error": execution["error"],
                        "duration_seconds": execution["duration_seconds"],
                        "repetition": repetition,
                        "content_signature": signature,
                        "output": path.relative_to(run_path).as_posix(),
                        "prediction_sha256": digest(path / "prediction.json")
                        if prediction
                        else None,
                        "correspondence_sha256": digest(path / "correspondence.json")
                        if mapping
                        else None,
                        "route": "+".join(
                            sorted({p["route"] for p in prediction["pages"]})
                        )
                        if prediction
                        else "failed",
                    }
                )
                results[engine].append(case)
            for key, group_key in (("by_format", "format"), ("by_family", "family")):
                for group in report[key]:
                    group.update(
                        aggregate(
                            [
                                c
                                for c in report["cases"]
                                if c[group_key] == group[group_key]
                            ]
                        )
                    )
            report["by_route"] = [
                {
                    "route": route,
                    **aggregate([c for c in report["cases"] if c["route"] == route]),
                }
                for route in sorted({c["route"] for c in report["cases"]})
            ]
            report["errors"] = [
                c["case_id"] for c in report["cases"] if c["status"] != "completed"
            ]
            report["total_duration_seconds"] = sum(
                c["duration_seconds"] or 0 for c in report["cases"]
            )
            write_json(run_path / engine / f"report-{repetition}.json", report)
    recommendation = decision(results)
    recommendation["by_alternative"] = {
        engine: aggregate(cases) for engine, cases in results.items()
    }
    recommendation["dataset_preserved"] = dataset_identity() == manifest["dataset"]
    recommendation["comparison_seconds"] = time.monotonic() - started
    recommendation["comparison_started_at"] = started_at
    recommendation["comparison_finished_at"] = datetime.now(UTC).isoformat()
    write_json(run_path / "comparison.json", recommendation)
    return recommendation


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", type=Path)
    compare_run(parser.parse_args().run.resolve())
