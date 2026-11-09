"""Superposiciones y borradores posicionales: requieren revisión visual explícita."""

import argparse
from pathlib import Path

from contract import FIELDS, read_json, write_json
from coordinator import DATASET, digest


def prepare(run_path):
    import pypdfium2 as pdfium
    from PIL import Image, ImageDraw

    manifest = read_json(run_path / "completed.json")
    cases = {c["id"]: c for c in read_json(DATASET / "catalog.json")["cases"]}
    review_root = run_path / "review"
    review_root.mkdir(exist_ok=False)
    unique = {}
    index = []
    for attempt in manifest["attempts"]:
        path = run_path / attempt["path"]
        if attempt["status"] != "completed":
            continue
        pred = read_json(path / "prediction.json")
        key = (attempt["case_id"], digest(path / "prediction.json"))
        if key not in unique:
            case = cases[attempt["case_id"]]
            reference = read_json(DATASET / case["reference"])
            identifier = (
                f"{attempt['engine']}-{attempt['repetition']}-{attempt['case_id']}"
            )
            original = DATASET / case["file"]
            pairs = []
            for page in pred["pages"]:
                if original.suffix.lower() == ".pdf":
                    with pdfium.PdfDocument(original) as document:
                        pdf_page = document[page["page"] - 1]
                        bitmap = pdf_page.render(scale=2)
                        image = bitmap.to_pil().convert("RGB")
                        bitmap.close()
                        pdf_page.close()
                else:
                    with Image.open(original) as source:
                        image = source.convert("RGB")
                sx, sy = image.width / page["width"], image.height / page["height"]
                draw = ImageDraw.Draw(image)
                for token in page["regions"]:
                    box = [
                        v * (sx if i % 2 == 0 else sy)
                        for i, v in enumerate(token["box"])
                    ]
                    draw.rectangle(box, outline="#e24929", width=2)
                rows = [r for r in pred["rows"] if r["page"] == page["page"]]
                expected = [r for r in reference["rows"] if r["page"] == page["page"]]
                regions = {r["id"]: r for r in page["regions"]}
                for row in rows:
                    ids = [
                        rid for f in row["fields"].values() for rid in f["region_ids"]
                    ]
                    if ids:
                        y = min(regions[rid]["box"][1] for rid in ids) * sy
                        draw.text((5, y), row["id"], fill="#0055bb")
                for actual, exp in zip(rows, expected, strict=False):
                    # Solo sugerencia por orden espacial, nunca por igualdad de valores.
                    pairs.append(
                        {
                            "predicted": actual["id"],
                            "expected": exp["id"],
                            "correct_columns": list(FIELDS),
                        }
                    )
                dest = review_root / f"{identifier}-p{page['page']}.png"
                image.save(dest)
                image.close()
            overlays = {
                p.relative_to(run_path).as_posix(): digest(p)
                for p in review_root.glob(f"{identifier}-p*.png")
            }
            draft = {
                "schema_version": 1,
                "review_status": "draft",
                "reviewer": None,
                "reviewed_at": None,
                "prediction_sha256": key[1],
                "reference_sha256": digest(DATASET / case["reference"]),
                "overlays": overlays,
                "pairs": pairs,
                "duplicates": {},
                "date_provenance": True,
                "notes": (
                    "Verificar filas, columnas, fechas y estados sobre original "
                    "y lectura cruda; corregir solo correspondencias."
                ),
            }
            write_json(review_root / f"{identifier}.draft.json", draft)
            unique[key] = identifier
        index.append({**attempt, "review_id": unique[key], "prediction_sha256": key[1]})
    write_json(review_root / "index.json", index)
    return index


def apply(run_path):
    index = read_json(run_path / "review/index.json")
    for item in index:
        reviewed = run_path / "review" / f"{item['review_id']}.reviewed.json"
        mapping = read_json(reviewed)
        if (
            mapping["review_status"] != "reviewed"
            or not mapping["reviewer"]
            or not mapping["reviewed_at"]
        ):
            raise ValueError("Revisión visual incompleta")
        path = run_path / item["path"]
        if digest(path / "prediction.json") != mapping["prediction_sha256"]:
            raise ValueError("Salida cambió")
        mapping["execution_sha256"] = digest(path / "execution.json")
        mapping["reviewed_artifact"] = reviewed.relative_to(run_path).as_posix()
        write_json(path / "correspondence.json", mapping)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("prepare", "apply"))
    parser.add_argument("run", type=Path)
    args = parser.parse_args()
    (prepare if args.action == "prepare" else apply)(args.run.resolve())
