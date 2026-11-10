"""Entrada ficticia de ensayo de recursos; nunca se incorpora a la imagen."""

import errno
import subprocess
import sys
import time
from pathlib import Path

mode = Path(sys.argv[1]).read_bytes()
if mode == b"timeout":
    subprocess.Popen(["sleep", "120"])
    time.sleep(120)
elif mode == b"temporary":
    try:
        with Path("/tmp/fill").open("wb") as stream:
            while True:
                stream.write(b"0" * (1024 * 1024))
    except OSError as exc:
        raise SystemExit(3 if exc.errno == errno.ENOSPC else 2) from None
elif mode == b"output":
    from limits import ResourceLimit, write_json

    try:
        write_json(Path("/tmp/output/large.json"), {"x": "0" * (64 * 1024 * 1024)})
    except ResourceLimit:
        raise SystemExit(3) from None
elif mode == b"memory":
    data = []
    while True:
        data.append(bytearray(64 * 1024 * 1024))
else:
    raise SystemExit(2)
