"""Controles de límites y supervisor con procesos ficticios, separados del motor."""

import hashlib
import socket
import sys
import threading
import time
import uuid
from pathlib import Path
from unittest.mock import patch

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import limits
import protocol
from supervisor import run_worker


@pytest.mark.parametrize(
    "width,height,scale,accepted",
    [
        (8000, 5000, 1, True),
        (8001, 5000, 1, False),
        (2000, 2000, 4, False),
        (720, 720, 300 / 72, True),
    ],
)
def test_geometry_before_render(width, height, scale, accepted):
    if accepted:
        limits.geometry(width, height, scale)
    else:
        with pytest.raises(limits.ResourceLimit):
            limits.geometry(width, height, scale)


def test_output_is_cumulative_and_never_overwrites(tmp_path):
    with patch.object(limits, "MAX_OUTPUT", 100):
        limits.write_json(tmp_path / "one.json", {"a": "x" * 70})
        with pytest.raises(limits.ResourceLimit):
            limits.write_json(tmp_path / "two.json", {"b": "y" * 70})
        with pytest.raises(FileExistsError):
            limits.write_json(tmp_path / "one.json", {})
        assert sum(p.stat().st_size for p in tmp_path.iterdir()) <= 100


@pytest.mark.parametrize(
    "code,status", [(0, "completed"), (2, "engine_failed"), (3, "limit_exceeded")]
)
def test_new_process_results(tmp_path, code, status):
    worker = tmp_path / "worker.py"
    worker.write_text(f"raise SystemExit({code})")
    assert run_worker("unused", worker=str(worker))[0] == status


def test_timeout_kills_parent_and_descendant(tmp_path):
    worker = tmp_path / "sleep.py"
    pidfile = tmp_path / "pid"
    worker.write_text(
        "import subprocess,time,pathlib\n"
        'p=subprocess.Popen(["sleep","120"])\npathlib.Path('
        + repr(str(pidfile))
        + ").write_text(str(p.pid))\ntime.sleep(120)\n"
    )
    started = time.monotonic()
    status, _ = run_worker("unused", seconds=0.3, worker=str(worker))
    assert status == "timeout" and time.monotonic() - started < 2
    pid = int(pidfile.read_text())
    stat = Path(f"/proc/{pid}/stat")
    assert not stat.exists() or stat.read_text().split()[2] == "Z"


@pytest.mark.parametrize(
    "fault",
    ["digest", "incomplete", "identity", "oversize", "path", "duplicate", "version"],
)
def test_exchange_rejects_invalid_output(tmp_path, fault):
    path = tmp_path / "ipc.sock"
    attempt = str(uuid.uuid4())
    raw = b"source"
    server = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    server.bind(str(path))
    server.listen(1)

    def responder():
        try:
            with server.accept()[0] as client:
                channel = protocol.Channel(client)
                request = channel.receive_json()
                channel.read(request["size"])
                body = b"{}"
                item = {
                    "name": "prediction.json",
                    "size": len(body),
                    "digest": hashlib.sha256(body).hexdigest(),
                }
                reply = {
                    "version": 1,
                    "attempt_id": attempt,
                    "status": "completed",
                    "artifacts": [item],
                }
                if fault == "digest":
                    item["digest"] = "0" * 64
                elif fault == "identity":
                    reply["attempt_id"] = str(uuid.uuid4())
                elif fault == "oversize":
                    item["size"] = protocol.MAX_OUTPUT + 1
                elif fault == "path":
                    item["name"] = "../private"
                elif fault == "duplicate":
                    reply["artifacts"].append(dict(item))
                elif fault == "version":
                    reply["version"] = 2
                channel.send_json(reply)
                channel.send(body)
                if fault != "incomplete":
                    channel.send(b"DONE")
        except (BrokenPipeError, ConnectionResetError):
            pass

    thread = threading.Thread(target=responder)
    thread.start()
    try:
        with pytest.raises(protocol.ProtocolError):
            protocol.exchange(
                path, attempt, hashlib.sha256(raw).hexdigest(), "PDF", raw
            )
    finally:
        thread.join(timeout=2)
        server.close()


def test_channel_deadline_is_total_not_per_chunk():
    left, right = socket.socketpair()
    with left, right:
        channel = protocol.Channel(right, seconds=0.02)
        time.sleep(0.03)
        with pytest.raises(TimeoutError):
            channel.read(1)
