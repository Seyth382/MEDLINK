import hashlib
import tempfile
from pathlib import Path

from django.conf import settings
from django.core.files.storage import FileSystemStorage

MAX_BYTES = 10 * 1024 * 1024
CHUNK_SIZE = 64 * 1024


def private_storage():
    return FileSystemStorage(
        location=Path(settings.PRIVATE_STORAGE_ROOT) / "documents",
        base_url=None,
        file_permissions_mode=0o600,
        directory_permissions_mode=0o700,
        allow_overwrite=False,
    )


def temporary_root():
    root = Path(settings.PRIVATE_STORAGE_ROOT) / "document-temporary"
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    return root


def temporary_file():
    return tempfile.NamedTemporaryFile(
        prefix="receive-", suffix=".part", dir=temporary_root()
    )


def identity(file):
    file.seek(0)
    digest = hashlib.sha256()
    size = 0
    while chunk := file.read(CHUNK_SIZE):
        size += len(chunk)
        if size > MAX_BYTES:
            raise ValueError("size")
        digest.update(chunk)
    file.seek(0)
    return size, digest.hexdigest()


def intact(key, size, digest):
    try:
        with private_storage().open(key, "rb") as file:
            return identity(file) == (size, digest)
    except (OSError, ValueError):
        return False


def same_bytes(key, incoming):
    incoming.seek(0)
    try:
        with private_storage().open(key, "rb") as saved:
            while True:
                left, right = saved.read(CHUNK_SIZE), incoming.read(CHUNK_SIZE)
                if left != right:
                    return False
                if not left:
                    return True
    finally:
        incoming.seek(0)
