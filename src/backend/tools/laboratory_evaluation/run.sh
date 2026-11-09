#!/bin/sh
# Sin Compose, .env, credenciales, servicios ni volúmenes de datos del producto.
set -eu
tool_dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
repo_dir=$(CDPATH='' cd -- "$tool_dir/../../../.." && pwd)
operation=${1:-verify}
shift "$(( $# > 0 ? 1 : 0 ))"
case "$operation" in
  generate)
    [ "$#" -eq 1 ] || { echo 'Uso: run.sh generate DIRECTORIO_TEMPORAL_VACIO' >&2; exit 2; }
    output_dir=$(CDPATH='' cd -- "$1" && pwd)
    case "$output_dir/" in
      "$repo_dir/"*) echo 'El destino debe estar fuera del repositorio.' >&2; exit 2 ;;
    esac
    set -- --mount "type=bind,src=$output_dir,dst=/output" \
      --entrypoint python medlink-backend-dev \
      -m tools.laboratory_evaluation.generate --output /output
    ;;
  verify)
    if [ "$#" -eq 1 ]; then
      output_dir=$(CDPATH='' cd -- "$1" && pwd)
      set -- --mount "type=bind,src=$output_dir,dst=/generated,readonly" \
        --entrypoint python medlink-backend-dev \
        -m tools.laboratory_evaluation.verify --artifact-dir /generated
    elif [ "$#" -eq 0 ]; then
      set -- --entrypoint python medlink-backend-dev -m tools.laboratory_evaluation.verify
    else
      echo 'Uso: run.sh verify [DIRECTORIO_REGENERADO]' >&2; exit 2
    fi
    ;;
  check)
    [ "$#" -eq 0 ] || exit 2
    set -- --entrypoint sh medlink-backend-dev -c \
      'ruff check --no-cache tools/laboratory_evaluation && ruff format --check --no-cache tools/laboratory_evaluation'
    ;;
  test)
    [ "$#" -eq 0 ] || exit 2
    set -- --entrypoint python medlink-backend-dev \
      -m unittest tools.laboratory_evaluation.verification_checks -v
    ;;
  *) echo 'Operaciones: generate, verify, check, test' >&2; exit 2 ;;
esac
exec docker run --rm --network none --read-only --cap-drop ALL \
  --memory 768m --cpus 1 --pids-limit 64 \
  --tmpfs /tmp:rw,noexec,nosuid,size=128m \
  --mount "type=bind,src=$repo_dir/src/backend/tools,dst=/repo/src/backend/tools,readonly" \
  --mount "type=bind,src=$repo_dir/src/backend/apps/documents/inspect_file.py,dst=/repo/src/backend/apps/documents/inspect_file.py,readonly" \
  --mount "type=bind,src=$repo_dir/docs/evaluation/laboratory,dst=/repo/docs/evaluation/laboratory,readonly" \
  --mount "type=bind,src=$repo_dir/src/frontend/src/shared/assets/K2D-Regular.ttf,dst=/repo/src/frontend/src/shared/assets/K2D-Regular.ttf,readonly" \
  --mount "type=bind,src=$repo_dir/src/frontend/src/shared/assets/OFL.txt,dst=/repo/src/frontend/src/shared/assets/OFL.txt,readonly" \
  --mount "type=bind,src=$repo_dir/src/backend/uv.lock,dst=/repo/src/backend/uv.lock,readonly" \
  --mount "type=bind,src=$repo_dir/src/backend/pyproject.toml,dst=/repo/src/backend/pyproject.toml,readonly" \
  -w /repo/src/backend "$@"
