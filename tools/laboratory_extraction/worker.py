"""Lanzador que mide desde antes de importar los motores."""

import subprocess
import sys
import time
from pathlib import Path

from contract import read_json, validate_output, write_json


def main():
    # PID 1 mantiene el contenedor preparado; el coordinador inicia este proceso
    # mediante exec. Sus descendientes pertenecen al mismo contenedor limitado.
    if sys.argv[1:] == ["idle"]:
        while True:
            time.sleep(3600)
    if sys.argv[1:] == ["probe"]:
        import errno
        import hashlib
        import importlib.metadata
        import platform
        import socket

        import pypdfium2 as pdfium

        try:
            with socket.create_connection(("1.1.1.1", 443), timeout=1):
                network_isolated = False
        except OSError as exc:
            network_isolated = exc.errno in {errno.ENETUNREACH, errno.EHOSTUNREACH}
        data = {
            "python": platform.python_version(),
            "platform": platform.platform(),
            "packages": {
                d.metadata["Name"]: d.version
                for d in importlib.metadata.distributions()
            },
            "pdfium": str(pdfium.PDFIUM_INFO),
            "tesseract": subprocess.check_output(["tesseract", "--version"], text=True),
            "native_build": Path("/native-build-packages.txt").read_text(),
            "native_runtime": Path("/native-runtime-packages.txt").read_text(),
            "tool_files": sorted(
                str(p) for p in Path("/tool").rglob("*") if p.is_file()
            ),
            "models": sorted(str(p) for p in Path("/models").rglob("*") if p.is_file()),
            "tool_hashes": {
                p.relative_to("/tool").as_posix(): hashlib.sha256(
                    p.read_bytes()
                ).hexdigest()
                for p in Path("/tool").rglob("*")
                if p.is_file()
            },
            "model_hashes": {
                p.relative_to("/models").as_posix(): hashlib.sha256(
                    p.read_bytes()
                ).hexdigest()
                for p in Path("/models").rglob("*")
                if p.is_file()
            },
            "cpu_limit": Path("/sys/fs/cgroup/cpu.max").read_text(),
            "memory_limit": Path("/sys/fs/cgroup/memory.max").read_text(),
            "pids_limit": Path("/sys/fs/cgroup/pids.max").read_text(),
            "network_interfaces": sorted(
                p.name for p in Path("/sys/class/net").iterdir()
            ),
            "network_isolated": network_isolated,
            "network_routes": Path("/proc/net/route").read_text(),
            "uid": __import__("os").getuid(),
        }
        write_json("/output/probe.json", data)
        return
    if len(sys.argv) != 3 or sys.argv[1] not in {"tesseract", "rapidocr"}:
        if len(sys.argv) == 4 and sys.argv[1] == "--extract":
            return extract(sys.argv[2], sys.argv[3])
        raise SystemExit("Uso: worker.py MOTOR ORIGINAL")
    started = time.monotonic()
    out = Path("/output")
    # El reloj comienza antes de lanzar el proceso, incluida su inicialización Python.
    write_json(out / "started.json", {"monotonic": started})
    try:
        process = subprocess.run([sys.executable, __file__, "--extract", *sys.argv[1:]])
        return process.returncode
    finally:
        write_json(
            out / "timing.json", {"duration_seconds": time.monotonic() - started}
        )


def extract(engine, original):
    out = Path("/output")
    try:
        from extractor.readers import read_document
        from extractor.structure import structure

        config = read_json("/tool/config.json")
        pages = read_document(Path(original), engine, config, out)
        result = validate_output(structure(pages))
        write_json(out / "prediction.json", result)
    except Exception as exc:
        # Frontera del proceso: registrar fallo, nunca convertirlo en contenido.
        write_json(
            out / "failure.json", {"type": type(exc).__name__, "message": str(exc)}
        )
        raise


if __name__ == "__main__":
    sys.exit(main())
