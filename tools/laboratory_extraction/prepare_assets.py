"""Preparación con red solo para artefactos públicos; jamás recibe documentos."""

import argparse
import hashlib
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def fetch(url):
    request = urllib.request.Request(url, headers={"User-Agent": "MEDLINK-evaluation"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--initialize", action="store_true")
    args = parser.parse_args()
    path = ROOT / "assets.lock.json"
    if path.exists():
        lock = json.loads(path.read_text())
    else:
        if not args.initialize:
            parser.error("Falta assets.lock.json; inicializar explícitamente")
        # Revisiones comprobadas al preparar FEAT-011; no resolver HEAD al repetir.
        revisions = {
            "tesseract": "7e548e6eff172f38f97664afe7f7ce40db36c8d6",
            "tessdata_best": "e12c65a915945e4c28e237a9b52bc4a8f39a0cec",
        }
        lock = {"schema_version": 1, "revisions": revisions, "assets": {}}
        rev = revisions["tesseract"]
        entries = {
            "tesseract.tar.gz": (
                f"https://codeload.github.com/tesseract-ocr/tesseract/tar.gz/{rev}",
                "Apache-2.0",
                "downloads",
            ),
            "TESSERACT-LICENSE": (
                f"https://raw.githubusercontent.com/tesseract-ocr/tesseract/{rev}/LICENSE",
                "Apache-2.0",
                "models",
            ),
        }
        rev = revisions["tessdata_best"]
        for lang in ("spa", "eng"):
            entries[f"tessdata/{lang}.traineddata"] = (
                f"https://raw.githubusercontent.com/tesseract-ocr/tessdata_best/{rev}/{lang}.traineddata",
                "Apache-2.0",
                "models",
            )
        entries["TESSDATA-LICENSE"] = (
            f"https://raw.githubusercontent.com/tesseract-ocr/tessdata_best/{rev}/LICENSE",
            "Apache-2.0",
            "models",
        )
        entries.update(
            {
                "PP-OCRv5_mobile_det.onnx": (
                    "https://www.modelscope.cn/models/RapidAI/RapidOCR/resolve/v3.10.0/onnx/PP-OCRv5/det/ch_PP-OCRv5_det_mobile.onnx",
                    "Apache-2.0",
                    "models",
                ),
                "latin_PP-OCRv5_mobile_rec.onnx": (
                    "https://www.modelscope.cn/models/RapidAI/RapidOCR/resolve/v3.10.0/onnx/PP-OCRv5/rec/latin_PP-OCRv5_rec_mobile.onnx",
                    "Apache-2.0",
                    "models",
                ),
                "RAPIDOCR-LICENSE": (
                    "https://raw.githubusercontent.com/RapidAI/RapidOCR/v3.10.0/LICENSE",
                    "Apache-2.0",
                    "models",
                ),
            }
        )
        for name, (url, license_name, directory) in entries.items():
            lock["assets"][name] = {
                "url": url,
                "license": license_name,
                "directory": directory,
            }
    official = {
        "PP-OCRv5_mobile_det.onnx": (
            "4d97c44a20d30a81aad087d6a396b08f786c4635742afc391f6621f5c6ae78ae"
        ),
        "latin_PP-OCRv5_mobile_rec.onnx": (
            "b20bd37c168a570f583afbc8cd7925603890efbcdc000a59e22c269d160b5f5a"
        ),
    }
    for name, record in lock["assets"].items():
        if "url" not in record:
            continue
        dest = ROOT / record["directory"] / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        data = dest.read_bytes() if dest.exists() else fetch(record["url"])
        digest = sha(data)
        expected = record.get("sha256", official.get(name))
        if expected is not None and digest != expected:
            raise ValueError(f"Hash incorrecto: {name}")
        if not dest.exists():
            dest.write_bytes(data)
        record["sha256"] = digest
        record["bytes"] = len(data)
        print(f"Verificado {name}: {digest}", flush=True)

    import importlib.metadata

    import onnxruntime as ort

    distribution = importlib.metadata.distribution("rapidocr")
    license_path = next(p for p in distribution.files if p.name == "MODEL_LICENSES.md")
    license_data = distribution.locate_file(license_path).read_bytes()
    license_record = {
        "directory": "models",
        "origin": "rapidocr 3.10.0 wheel, locked in uv.lock",
        "sha256": sha(license_data),
        "bytes": len(license_data),
    }
    if (
        "MODEL_LICENSES.md" in lock["assets"]
        and lock["assets"]["MODEL_LICENSES.md"] != license_record
    ):
        raise ValueError("Avisos de licencia cambiados")
    lock["assets"]["MODEL_LICENSES.md"] = license_record
    (ROOT / "models/MODEL_LICENSES.md").write_bytes(license_data)

    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    model = ROOT / "models/latin_PP-OCRv5_mobile_rec.onnx"
    session = ort.InferenceSession(
        str(model), options, providers=["CPUExecutionProvider"]
    )
    dictionary = session.get_modelmeta().custom_metadata_map["character"]
    data = ("\n".join(dictionary.splitlines()) + "\n").encode()
    record = {
        "directory": "models",
        "origin": "character metadata of latin_PP-OCRv5_mobile_rec.onnx",
        "sha256": sha(data),
        "bytes": len(data),
        "license": "Apache-2.0",
    }
    if (
        "latin_dict.txt" in lock["assets"]
        and lock["assets"]["latin_dict.txt"] != record
    ):
        raise ValueError("Diccionario cambiado")
    lock["assets"]["latin_dict.txt"] = record
    (ROOT / "models/latin_dict.txt").write_bytes(data)
    if not path.exists():
        path.write_text(json.dumps(lock, ensure_ascii=False, indent=2) + "\n")
    else:
        if json.loads(path.read_text()) != lock:
            raise ValueError("Identidad de artefactos cambiada")


if __name__ == "__main__":
    main()
