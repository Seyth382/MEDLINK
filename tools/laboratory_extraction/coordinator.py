"""Coordinador de Docker; nunca se copia a la imagen del extractor."""

import argparse
import hashlib
import platform
import subprocess
import time
import uuid
from datetime import UTC, datetime
from pathlib import Path

from contract import read_json, validate_output, write_json

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent.parent
DATASET = REPO / "docs/evaluation/laboratory"
RUNS = REPO / "docs/evaluation/extraction/runs"


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def tree_identity(root):
    return {
        p.relative_to(root).as_posix(): digest(p)
        for p in sorted(root.rglob("*"))
        if p.is_file()
    }


def code_identity():
    return {
        p.relative_to(ROOT).as_posix(): digest(p)
        for p in sorted(ROOT.rglob("*"))
        if p.is_file()
        and not set(p.relative_to(ROOT).parts)
        & {"downloads", "models", ".venv", "__pycache__", ".ruff_cache"}
    }


def dataset_identity():
    catalog = read_json(DATASET / "catalog.json")
    if catalog["schema_version"] != 1 or catalog["dataset_version"] != "1.0.0":
        raise ValueError("Versión del catálogo incorrecta")
    cases = catalog["cases"]
    if len(cases) != 12 or [c["id"] for c in cases] != [
        f"LAB-{i:02}" for i in range(1, 13)
    ]:
        raise ValueError("Conjunto incompleto")
    for case in cases:
        if case["version"] != "1.0.0":
            raise ValueError("Versión incorrecta")
        for key, hash_key in (("file", "sha256"), ("reference", "reference_sha256")):
            path = (DATASET / case[key]).resolve()
            if not path.is_relative_to(DATASET) or digest(path) != case[hash_key]:
                raise ValueError(f"Identidad incorrecta: {case['id']} {key}")
    if [c["id"] for c in cases if c["family"] == "FAM-01"] != [
        f"LAB-{i:02}" for i in range(1, 5)
    ]:
        raise ValueError("Familia incorrecta")
    template = read_json(DATASET / "report-template.json")
    if template["execution_status"] != "not_run" or template[
        "catalog_sha256"
    ] != digest(DATASET / "catalog.json"):
        raise ValueError("Plantilla alterada")
    return tree_identity(DATASET)


def docker(*args, check=True, timeout=60):
    return subprocess.run(
        ["docker", *args], capture_output=True, text=True, check=check, timeout=timeout
    )


def execute(image, output, original=None, command=None, deadline=30):
    """Contenedor nuevo, supervisión externa y recogida incluso ante fallo."""
    output = Path(output).resolve()
    output.mkdir(parents=True, exist_ok=False)
    output.chmod(0o777)
    name = "medlink-extraction-" + uuid.uuid4().hex
    args = [
        "create",
        "--name",
        name,
        "--init",
        "--network",
        "none",
        "--read-only",
        "--cpus",
        "2",
        "--memory",
        "4g",
        "--memory-swap",
        "4g",
        "--pids-limit",
        "128",
        "--cap-drop",
        "ALL",
        "--security-opt",
        "no-new-privileges:true",
        "--tmpfs",
        "/tmp:rw,noexec,nosuid,size=512m,mode=1777",
        "--mount",
        f"type=bind,src={output},dst=/output",
    ]
    if original is not None:
        original = Path(original).resolve(strict=True)
        args += [
            "--mount",
            f"type=bind,src={original},dst=/input/document{original.suffix},readonly",
        ]
    args += [image, "idle"]
    record = {
        "container": name,
        "status": "error",
        "duration_seconds": None,
        "error": None,
        "started_at": datetime.now(UTC).isoformat(),
        "deadline_seconds": deadline,
        "command": command,
    }
    prep = time.monotonic()
    created = False
    process = None
    try:
        docker(*args)
        created = True
        docker("start", name)
        record["preparation_seconds"] = time.monotonic() - prep
        started = time.monotonic()
        process = subprocess.Popen(
            ["docker", "exec", name, *command],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        try:
            stdout, stderr = process.communicate(timeout=deadline)
            record["status"] = "completed" if process.returncode == 0 else "error"
        except subprocess.TimeoutExpired:
            record["status"] = "timeout"
            record["error"] = "Plazo agotado; se termina el contenedor completo"
            docker("kill", name)
            docker("wait", name)
            stdout, stderr = process.communicate(timeout=15)
        record["supervision_seconds"] = time.monotonic() - started
        record["exit_code"] = process.returncode
        (output / "stdout.txt").write_bytes(stdout)
        (output / "stderr.txt").write_bytes(stderr)
        timing_path = output / "timing.json"
        record["duration_seconds"] = (
            read_json(timing_path)["duration_seconds"]
            if timing_path.exists()
            else record["supervision_seconds"]
        )
        if record["duration_seconds"] > deadline and record["status"] == "completed":
            record["status"] = "timeout"
            record["error"] = "El proceso excedió el presupuesto"
        if record["status"] == "error":
            record["error"] = "Fallo del proceso; consultar stderr y failure.json"
        if original is not None and record["status"] == "completed":
            try:
                validate_output(read_json(output / "prediction.json"))
            except (ValueError, OSError, KeyError, TypeError) as exc:
                record["status"] = "error"
                record["error"] = f"Salida inválida: {exc}"
    except (subprocess.SubprocessError, OSError, ValueError) as exc:
        record["status"] = "error"
        record["error"] = f"Infraestructura: {exc}"
    finally:
        record["container_created"] = created
        cleanup_errors = []

        def cleanup_call(action):
            try:
                return docker(action, name)
            except (subprocess.SubprocessError, OSError) as exc:
                cleanup_errors.append(f"{action}: {exc}")
                return None

        if created:
            inspected = cleanup_call("inspect")
            inspection = None
            if inspected is not None:
                try:
                    inspection = __import__("json").loads(inspected.stdout)[0]
                    record["inspection"] = {
                        key: inspection[key]
                        for key in ("Id", "Image", "State", "Mounts", "HostConfig")
                    }
                except (ValueError, KeyError, IndexError, TypeError) as exc:
                    cleanup_errors.append(f"inspect inválido: {exc}")
            if inspection is None or inspection["State"]["Running"]:
                cleanup_call("kill")
            waited = cleanup_call("wait")
            record["container_wait"] = waited.stdout.strip() if waited else None
            if process is not None and process.poll() is None:
                try:
                    process.communicate(timeout=15)
                except subprocess.TimeoutExpired:
                    cleanup_errors.append(
                        "Cliente docker exec no terminó tras recoger contenedor"
                    )
                    try:
                        process.kill()
                        process.communicate(timeout=15)
                    except (subprocess.SubprocessError, OSError) as exc:
                        cleanup_errors.append(
                            f"Recogida del cliente docker exec: {exc}"
                        )
                except (subprocess.SubprocessError, OSError) as exc:
                    cleanup_errors.append(f"Recogida del cliente docker exec: {exc}")
            removed = cleanup_call("rm")
            record["collected"] = waited is not None and removed is not None
        else:
            record["collected"] = False
        record["cleanup_errors"] = cleanup_errors
        if cleanup_errors:
            record["status"] = "error"
            record["error"] = (
                record["error"] or ""
            ) + " Fallo de inspección/recogida; consultar cleanup_errors"
        record["finished_at"] = datetime.now(UTC).isoformat()
        record["artifact_hashes"] = tree_identity(output)
        write_json(output / "execution.json", record)
    return record


def run(image):
    dataset = dataset_identity()
    identity = code_identity()
    image_id = docker("image", "inspect", "--format", "{{.Id}}", image).stdout.strip()
    identifier = (
        datetime.now(UTC).strftime("%Y%m%dT%H%M%SZ") + "-" + uuid.uuid4().hex[:8]
    )
    run_path = RUNS / identifier
    run_path.mkdir(parents=True, exist_ok=False)
    manifest = {
        "schema_version": 1,
        "id": identifier,
        "dataset_version": "1.0.0",
        "dataset": dataset,
        "code": identity,
        "image": image_id,
        "host": platform.platform(),
        "host_python": platform.python_version(),
        "machine": platform.machine(),
        "host_cpu": subprocess.check_output(
            ["sysctl", "-n", "machdep.cpu.brand_string"], text=True
        ).strip()
        if platform.system() == "Darwin"
        else platform.processor(),
        "host_memory_bytes": int(
            subprocess.check_output(["sysctl", "-n", "hw.memsize"], text=True)
        )
        if platform.system() == "Darwin"
        else None,
        "configuration": read_json(ROOT / "config.json"),
        "docker_info": {
            key: value
            for key, value in __import__("json")
            .loads(docker("info", "--format", "{{json .}}").stdout)
            .items()
            if key
            in {
                "ServerVersion",
                "Architecture",
                "OSType",
                "OperatingSystem",
                "NCPU",
                "MemTotal",
                "KernelVersion",
            }
        },
        "started_at": datetime.now(UTC).isoformat(),
        "attempts": [],
    }
    write_json(run_path / "manifest.json", manifest)
    probe = execute(
        image_id, run_path / "probe", command=["python", "/tool/worker.py", "probe"]
    )
    if probe["status"] != "completed":
        raise ValueError(f"Falló comprobación previa: {run_path}")
    data = read_json(run_path / "probe/probe.json")
    forbidden = ("compare", "coordinator", "reference", "catalog", "Django", "django")
    if any(any(word in p for word in forbidden) for p in data["tool_files"]):
        raise ValueError("Contenido no autorizado en imagen")
    if data["uid"] == 0 or not data["network_isolated"]:
        raise ValueError("Aislamiento no comprobado")
    if data["python"] != "3.13.18":
        raise ValueError("Versión Python de imagen incorrecta")
    for name, expected_hash in data["tool_hashes"].items():
        if name in identity and identity[name] != expected_hash:
            raise ValueError(f"Imagen contiene código distinto: {name}")
    for name, record in read_json(ROOT / "assets.lock.json")["assets"].items():
        if (
            record["directory"] == "models"
            and data["model_hashes"].get(name) != record["sha256"]
        ):
            raise ValueError(f"Modelo o licencia no coincide: {name}")
    cases = read_json(DATASET / "catalog.json")["cases"]
    for engine in ("tesseract", "rapidocr"):
        for repetition in range(1, 4):
            for case in cases:
                if code_identity() != identity or dataset_identity() != dataset:
                    raise ValueError(
                        "Entradas o código cambiaron; detener configuración"
                    )
                dest = run_path / engine / str(repetition) / case["id"]
                original = DATASET / case["file"]
                result = execute(
                    image_id,
                    dest,
                    original,
                    command=[
                        "python",
                        "/tool/worker.py",
                        engine,
                        f"/input/document{original.suffix}",
                    ],
                )
                summary = {
                    "engine": engine,
                    "repetition": repetition,
                    "case_id": case["id"],
                    "path": dest.relative_to(run_path).as_posix(),
                    "status": result["status"],
                    "duration_seconds": result["duration_seconds"],
                    "execution_sha256": digest(dest / "execution.json"),
                }
                manifest["attempts"].append(summary)
                duration = (
                    f"{result['duration_seconds']:.3f}s"
                    if result["duration_seconds"] is not None
                    else "sin proceso extractor"
                )
                print(
                    f"{engine} {repetition} {case['id']}: {result['status']} "
                    f"{duration}",
                    flush=True,
                )
                if result.get("container_created") and not result["collected"]:
                    manifest["aborted_reason"] = (
                        "Contenedor sin recogida confirmada; requiere intervención"
                    )
                    write_json(run_path / "aborted.json", manifest)
                    raise RuntimeError(
                        f"No se pudo recoger contenedor: {result['container']}"
                    )
    if dataset_identity() != dataset or code_identity() != identity:
        raise ValueError("Identidad final cambió")
    manifest["finished_at"] = datetime.now(UTC).isoformat()
    manifest["dataset_preserved"] = True
    write_json(run_path / "completed.json", manifest)
    print(run_path, flush=True)
    return run_path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", default="medlink-extraction:local-v2")
    args = parser.parse_args()
    run(args.image)
