#!/bin/sh
set -eu
# No aplicar migraciones en el arranque: el operador lo hace explícitamente.
python manage.py check --database default
if ! python manage.py migrate --check; then
    echo "API detenida: revise la conexión y aplique las migraciones explícitamente." >&2
    exit 1
fi
exec python manage.py runserver 0.0.0.0:8000
