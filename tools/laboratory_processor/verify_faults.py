"""Fuerza fallos reales del contenedor; no compara calidad de extracción."""

import hashlib
import json
import sys
import time
import uuid
from pathlib import Path

sys.path.insert(0, "/app")
from apps.processing.protocol import exchange

mode = sys.argv[1]
end = time.monotonic() + 25
while not Path("/ipc/laboratory.sock").exists():
    if time.monotonic() > end:
        raise RuntimeError("socket_unavailable")
    time.sleep(0.1)
raw = mode.encode()
started = time.monotonic()
try:
    reply, artifacts = exchange(
        "/ipc/laboratory.sock",
        uuid.uuid4(),
        hashlib.sha256(raw).hexdigest(),
        "PDF",
        raw,
    )
    result = {
        "mode": mode,
        "status": reply["status"],
        "duration": time.monotonic() - started,
        "artifacts": len(artifacts),
    }
except (OSError, ValueError) as exc:
    result = {
        "mode": mode,
        "status": type(exc).__name__,
        "duration": time.monotonic() - started,
        "artifacts": 0,
    }
assert result["artifacts"] == 0
if mode == "timeout":
    assert result["status"] == "timeout" and 29.8 <= result["duration"] <= 32
if mode == "temporary":
    assert result["status"] == "limit_exceeded"
Path("/evidence/fault-" + mode + ".json").write_text(
    json.dumps(result, indent=2) + "\n"
)
print(result)
