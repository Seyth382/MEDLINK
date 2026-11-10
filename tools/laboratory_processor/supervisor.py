"""Atiende una entrada y sale: Docker retira todos los procesos y el tmpfs."""

import hashlib
import json
import os
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path

from protocol import MAX_OUTPUT, Channel, ProtocolError, request_header

SOCKET = Path("/ipc/laboratory.sock")


def run_worker(source, seconds=30, worker="/tool/worker.py"):
    started = time.monotonic()
    process = subprocess.Popen(
        [sys.executable, worker, str(source)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    )
    try:
        code = process.wait(timeout=max(0, seconds - (time.monotonic() - started)))
        status = {0: "completed", 3: "limit_exceeded"}.get(code, "engine_failed")
    except subprocess.TimeoutExpired:
        status = "timeout"
    finally:
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        process.wait()
    return status, time.monotonic() - started


def main():
    # Docker exige un arranque de >=10 s para activar su política de reinicio.
    # No se anuncia disponibilidad ni se admite entrada antes de ese umbral.
    time.sleep(10.2)
    os.umask(0o007)
    SOCKET.unlink(missing_ok=True)
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as server:
        server.bind(str(SOCKET))
        os.chmod(SOCKET, 0o660)
        server.listen(0)
        connection, _ = server.accept()
        server.close()
        SOCKET.unlink(missing_ok=True)
        with connection:
            channel = Channel(connection)
            header = request_header(channel.receive_json())
            original = channel.read(header["size"])
            if hashlib.sha256(original).hexdigest() != header["digest"]:
                raise ProtocolError("input_integrity")
            source = Path(
                "/tmp/input."
                + {"PDF": "pdf", "JPEG": "jpg", "PNG": "png"}[header["format"]]
            )
            source.write_bytes(original)
            out = Path("/tmp/output")
            out.mkdir(mode=0o700)
            status, duration = run_worker(source)
            artifacts = []
            if status == "completed":
                total = 0
                for path in sorted(out.iterdir()):
                    data = path.read_bytes()
                    total += len(data)
                    if not data or total > MAX_OUTPUT:
                        status = "limit_exceeded"
                        artifacts = []
                        break
                    artifacts.append(
                        (
                            {
                                "name": path.name,
                                "size": len(data),
                                "digest": hashlib.sha256(data).hexdigest(),
                            },
                            data,
                        )
                    )
            identity = json.loads(Path("/tool/identity.json").read_text())
            channel.send_json(
                {
                    "version": 1,
                    "attempt_id": header["attempt_id"],
                    "status": status,
                    "duration_seconds": duration,
                    "identity": identity,
                    "artifacts": [item for item, _ in artifacts],
                }
            )
            for _, data in artifacts:
                channel.send(data)
            if status == "completed":
                channel.send(b"DONE")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        # No imprimir el mensaje de excepciones que puedan incluir texto del documento.
        sys.exit(1)
