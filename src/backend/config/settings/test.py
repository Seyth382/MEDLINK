import os

from django.core.exceptions import ImproperlyConfigured

# Evitar que una invocación accidental utilice recursos de desarrollo.
if (
    os.environ.get("POSTGRES_HOST") != "test-db"
    or os.environ.get("POSTGRES_DB") != "medlink_tests"
    or os.environ.get("PRIVATE_STORAGE_ROOT") != "/tmp/medlink-test-private"
):
    raise ImproperlyConfigured(
        "Las pruebas requieren los recursos aislados de Compose."
    )

from .base import *  # noqa: E402,F403

ALLOWED_HOSTS = ["testserver", "localhost", "127.0.0.1"]
