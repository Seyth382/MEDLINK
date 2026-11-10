"""Presupuestos de producto aplicados antes de publicar cualquier salida."""

import json
from pathlib import Path

MAX_PIXELS = 40_000_000
MAX_OUTPUT = 64 * 1024 * 1024


class ResourceLimit(ValueError):
    pass


def geometry(width, height, scale=1):
    import math

    if math.ceil(width * scale) * math.ceil(height * scale) > MAX_PIXELS:
        raise ResourceLimit("geometry")


def write_json(path, value):
    # Contar antes de escribir; no acumular una salida sin límite en memoria.
    target = Path(path)
    total = sum(p.stat().st_size for p in target.parent.iterdir() if p.is_file())
    with target.open("xb") as stream:
        for piece in json.JSONEncoder(ensure_ascii=False, allow_nan=False).iterencode(
            value
        ):
            data = piece.encode()
            total += len(data)
            if total > MAX_OUTPUT:
                raise ResourceLimit("output")
            stream.write(data)
