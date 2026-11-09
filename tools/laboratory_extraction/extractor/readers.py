"""Adaptadores: conservan lecturas crudas y coordenadas en el original."""

import csv
import io
import subprocess
from pathlib import Path

from contract import write_json


def union_box(boxes):
    return [
        min(b[0] for b in boxes),
        min(b[1] for b in boxes),
        max(b[2] for b in boxes),
        max(b[3] for b in boxes),
    ]


def pdf_tokens(page, number, out):
    textpage = page.get_textpage()
    chars = []
    tokens = []
    word = []

    def flush():
        if word:
            tokens.append(
                {
                    "text": "".join(c["text"] for c in word),
                    "box": union_box([c["box"] for c in word]),
                }
            )
            word.clear()

    for i in range(textpage.count_chars()):
        text = textpage.get_text_range(i, 1)
        if not text or text.isspace() or ord(text[0]) < 32:
            flush()
            continue
        left, bottom, right, top = textpage.get_charbox(i)
        char = {
            "index": i,
            "text": text,
            "box": [left, page.get_height() - top, right, page.get_height() - bottom],
        }
        chars.append(char)
        word.append(char)
    flush()
    textpage.close()
    raw = f"page-{number}-pdfium.json"
    write_json(
        out / raw,
        {
            "coordinate_system": "top-left PDF points",
            "characters": chars,
            "tokens": tokens,
        },
    )
    return tokens, raw


class OCRReader:
    def __init__(self, engine, config):
        self.engine = engine
        self.config = config
        self.rapid = None

    def read(self, image, number, scale, out):
        image_path = Path("/tmp") / f"page-{number}.png"
        image.save(image_path)
        if self.engine == "tesseract":
            cfg = self.config["tesseract"]
            process = subprocess.run(
                [
                    "tesseract",
                    str(image_path),
                    "stdout",
                    "--tessdata-dir",
                    "/models/tessdata",
                    "-l",
                    cfg["languages"],
                    "--oem",
                    str(cfg["oem"]),
                    "--psm",
                    str(cfg["psm"]),
                    "tsv",
                ],
                capture_output=True,
                check=True,
            )
            raw = f"page-{number}-tesseract.tsv"
            (out / raw).write_bytes(process.stdout)
            (out / f"page-{number}-tesseract.stderr").write_bytes(process.stderr)
            rows = csv.DictReader(io.StringIO(process.stdout.decode()), delimiter="\t")
            tokens = []
            for row in rows:
                if not row.get("text", "").strip():
                    continue
                x, y, w, h = (float(row[k]) for k in ("left", "top", "width", "height"))
                tokens.append(
                    {
                        "text": row["text"],
                        "box": [x / scale, y / scale, (x + w) / scale, (y + h) / scale],
                        "confidence": float(row["conf"]),
                    }
                )
        else:
            if self.rapid is None:
                import onnxruntime
                from rapidocr import RapidOCR
                from rapidocr.utils.typings import LangRec, ModelType, OCRVersion

                onnxruntime.disable_telemetry_events()
                params = dict(self.config["rapidocr"])
                for key in ("Det.ocr_version", "Rec.ocr_version"):
                    params[key] = OCRVersion(params[key])
                for key in ("Det.model_type", "Rec.model_type"):
                    params[key] = ModelType(params[key])
                params["Rec.lang_type"] = LangRec(params["Rec.lang_type"])
                self.rapid = RapidOCR(params=params)
            result = self.rapid(str(image_path))
            raw = f"page-{number}-rapidocr.json"
            boxes = [] if result.boxes is None else result.boxes.tolist()
            texts = [] if result.txts is None else list(result.txts)
            scores = [] if result.scores is None else [float(s) for s in result.scores]
            write_json(out / raw, {"boxes": boxes, "texts": texts, "scores": scores})
            tokens = []
            for polygon, text, score in zip(boxes, texts, scores, strict=True):
                xs, ys = zip(*polygon, strict=True)
                tokens.append(
                    {
                        "text": text,
                        "box": [
                            min(xs) / scale,
                            min(ys) / scale,
                            max(xs) / scale,
                            max(ys) / scale,
                        ],
                        "confidence": score,
                    }
                )
        return tokens, raw


def read_document(path, engine, config, out):
    import pypdfium2 as pdfium
    from PIL import Image

    reader = OCRReader(engine, config)
    pages = []
    if path.suffix.lower() == ".pdf":
        with pdfium.PdfDocument(path) as document:
            for index in range(len(document)):
                page = document[index]
                width, height = page.get_size()
                number = index + 1
                tokens, raw = pdf_tokens(page, number, out)
                scale = 1.0
                route = "direct"
                if not tokens:
                    scale = config["render_dpi"] / 72
                    bitmap = page.render(scale=scale)
                    image = bitmap.to_pil().convert("RGB")
                    tokens, raw = reader.read(image, number, scale, out)
                    image.close()
                    bitmap.close()
                    route = "ocr"
                pages.append(
                    make_page(number, width, height, scale, route, tokens, raw)
                )
                page.close()
    else:
        with Image.open(path) as original:
            image = original.convert("RGB")
            tokens, raw = reader.read(image, 1, 1.0, out)
            pages.append(make_page(1, *image.size, 1.0, "ocr", tokens, raw))
            image.close()
    return pages


def make_page(number, width, height, scale, route, tokens, raw):
    for index, token in enumerate(tokens):
        token["id"] = f"p{number}-t{index + 1}"
        # Tolerar únicamente redondeo en los bordes de cajas del motor.
        token["box"] = [
            max(0, min(v, width if i % 2 == 0 else height))
            for i, v in enumerate(token["box"])
        ]
    return {
        "page": number,
        "width": width,
        "height": height,
        "scale": scale,
        "route": route,
        "coordinate_system": "original top-left, x right, y down",
        "transformation": [1 / scale, 0, 0, 1 / scale, 0, 0],
        "raw_path": raw,
        "regions": tokens,
    }
