import fcntl
import subprocess
import sys
from contextlib import contextmanager
from pathlib import Path

from rest_framework.exceptions import ValidationError

from .errors import DocumentError, unavailable
from .storage import temporary_root

VALIDATION_SECONDS = 15
VALIDATOR_SLOTS = 2
FORMATS = {10: "JPEG", 11: "PNG", 12: "PDF"}
MESSAGES = {
    20: "El archivo no es un PDF, JPEG o PNG válido, o está incompleto.",
    22: "No se admiten PDF cifrados o protegidos con contraseña.",
    23: "La imagen supera el límite de 40 megapíxeles.",
    24: "El PDF debe tener entre 1 y 300 páginas.",
    25: "El archivo supera el límite de memoria de validación (512 MiB).",
    26: "El archivo supera los 15 segundos de validación.",
}


@contextmanager
def validator_slot():
    # flock coordina threads y procesos del servidor que comparten esta instancia.
    acquired = None
    try:
        for slot in range(VALIDATOR_SLOTS):
            file = (temporary_root() / f"validator-{slot}.lock").open("a+b")
            try:
                fcntl.flock(file, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                file.close()
            else:
                acquired = file
                break
        if acquired is None:
            raise DocumentError(
                "validation_busy",
                "Hay otras cargas en validación. Intenta de nuevo más tarde.",
            )
        yield
    finally:
        if acquired is not None:
            acquired.close()


def inspect_upload(upload):
    try:
        with validator_slot():
            process = subprocess.Popen(
                [
                    sys.executable,
                    "-I",
                    str(Path(__file__).with_name("inspect_file.py")),
                    upload.file.name,
                ],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                close_fds=True,
            )
            try:
                try:
                    code = process.wait(timeout=VALIDATION_SECONDS)
                except subprocess.TimeoutExpired:
                    code = 26
            finally:
                if process.poll() is None:
                    process.kill()
                process.wait()
    except OSError as exc:
        raise unavailable() from exc
    if code not in FORMATS:
        raise ValidationError(
            {"file": [MESSAGES.get(code, MESSAGES[25] if code < 0 else MESSAGES[20])]}
        )
    return FORMATS[code]
