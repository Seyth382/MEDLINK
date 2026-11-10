# Preparación y diagnóstico del procesamiento

El [módulo](../modules/processing.md) explica comportamiento y API.
Estos comandos usan Docker Compose y datos ficticios. No publican ni despliegan.

## Preparar el motor

Antes de construir, disponer de los cinco artefactos RapidOCR de FEAT-011,
preparados con su [procedimiento reproducible](../evaluation/extraction/README.md).
`prepare.py` los copia localmente desde la evaluación y verifica tamaños/hashes;
no descarga documentos ni modifica evidencia. Los modelos locales se excluyen
de Git; la imagen valida nuevamente sus bytes y licencias.

Desde la raíz:

```sh
python3 tools/laboratory_processor/prepare.py
docker compose build laboratory
docker compose run --rm backend python manage.py migrate --noinput
docker compose up -d laboratory backend frontend
```

La preparación local usa solo biblioteca estándar; la imagen fija Python
3.13.18, uv 0.13.6 y el lockfile evaluado, sin dependencias OCR en Django.
La identidad interna registra paquetes, modelos, configuración y hashes de
código; el ID de imagen Docker se conserva separadamente en evidencia.

Compose crea el extractor antes del backend para que el directorio del volumen
IPC herede UID/GID 65532 y modo 0770 desde la imagen. Si el volumen ya existía
vacío antes de incorporar el servicio, ajustar exclusivamente ese directorio
con `chown 65532:65532 /ipc` y `chmod 770 /ipc` desde el backend de desarrollo
(root); no modificar permisos de originales o salidas privadas.

El socket `/ipc/laboratory.sock` vive en el volumen IPC compartido solo por
backend/extractor. El contenedor lo crea con modo 0660 tras 10,2 segundos,
atiende una entrada y sale. Su reinicio requiere otra preparación. No enviar
múltiples solicitudes para esperar disponibilidad. Una respuesta de fallo
conserva el original y permite un nuevo intento manual.

## Diagnosticar sin borrar

```sh
docker compose exec backend python manage.py check_processing
docker compose exec backend python manage.py check_processing --reconcile
```

El diagnóstico muestra UUID, estado y códigos técnicos; no texto clínico.
Identifica artefactos no publicados, ausentes/no íntegros, almacenamiento no
disponible y fuente inaccesible/no íntegra. La modalidad explícita reconcilia
reservas vencidas con los mismos bloqueos que la consulta. No borra archivos,
reintenta OCR ni modifica confirmados. Conservar residuos para investigación;
este comando no autoriza una política de eliminación.

Si no se puede confirmar una escritura, consultar el documento y su revisión.
No volver a enviar automáticamente. Si el extractor cayó durante el trabajo,
la consulta recupera el abandono al vencer 120 segundos. El token antiguo no
puede publicar después. `docker compose down` conserva los volúmenes; no usar
`--volumes`/`-v` para diagnóstico o comprobación habitual.

## Verificación aislada

`tools/laboratory_processor/compose.verify.yaml` define un proyecto separado,
con base, archivos e IPC propios y credenciales exclusivamente ficticias.
La API usa localhost 8001 y la interfaz 5176; no afecta los volúmenes de desarrollo.
El extractor mantiene `network_mode: none`. El backend de verificación monta
el conjunto y los verificadores, pero el extractor solo monta IPC.

```sh
docker compose -f tools/laboratory_processor/compose.verify.yaml up -d --wait db laboratory
docker compose -f tools/laboratory_processor/compose.verify.yaml run --rm backend python manage.py migrate --noinput
docker compose -f tools/laboratory_processor/compose.verify.yaml up -d backend frontend
docker compose -f tools/laboratory_processor/compose.verify.yaml exec backend python /verify/verify_integration.py final
```

Una corrida requiere una etiqueta nueva y genera una cuenta ficticia distinta;
el verificador rechaza reutilizar un documento ya procesado. Conserva las doce
predicciones y un informe con identidades, manifiestos y tiempos en
`docs/evidence/FEAT-012/{etiqueta}/`. Compara posteriormente desde un proceso
con acceso a las referencias; estas nunca viajan por IPC. No sustituye una
revisión clínica ni demuestra generalización fuera del conjunto conocido.
La primera corrida de la implementación se conserva en la raíz de evidencia;
la segunda, con la imagen final, en `final/`.

`verify_persistence.py prepare/check` utiliza los documentos de la corrida
`final`. Prepara una corrección, un confirmado, un descarte y un abandono, guarda
un manifiesto, y tras recrear contrasta datos y hashes. Retira/restaura de forma
temporal exclusivamente un original ficticio para verificar la consulta del
confirmado con fuente inaccesible. Ejecutarlo solo en esa base de ensayo.

`inspect_runtime.py` se ejecuta desde el host con acceso a Docker y verifica
recursos efectivos, usuario, montajes, temporales, interfaces inactivas y logs
vacíos. `network_mode: none` puede exponer interfaces virtuales del kernel en
estado down; no se interpreta su nombre como conectividad activa.

El overlay `compose.faults.yaml` sustituye **solo en este ensayo** el trabajador
por `tests/fault_worker.py`, para agotar 30 segundos, temporal, salida y memoria.
`verify_faults.py` registra códigos y tiempos; estos ensayos controlados no son
mediciones de calidad del motor. Restaurar el servicio real con `up -d
--force-recreate laboratory` usando exclusivamente `compose.verify.yaml`.

## Controles

La suite PostgreSQL del backend y los controles frontend conservan los comandos
del README. Las pruebas autónomas del supervisor/protocolo usan la imagen de
backend con el directorio de herramientas montado; desactivar el plugin Django:

```sh
docker compose --profile test run --rm -v "$PWD/tools/laboratory_processor:/processor" tests sh -c 'cd /processor && ruff check . && ruff format --check . && pytest -q -c /dev/null -p no:django tests'
```

Este comando se comprobó en macOS/zsh. La verificación visual usó Playwright
1.65.0 instalado temporalmente fuera del proyecto, autorizado por el usuario;
no es una dependencia frontend. `verify_browser.cjs` admite como argumento la
ruta al paquete temporal. Las capturas acreditan Chromium local a 360/1280 px;
Windows y la matriz de dispositivos/navegadores reales siguen diferidos.

Fuentes de comportamiento consultadas: [sockets Python 3.13](https://docs.python.org/3.13/library/socket.html),
[reinicio Docker](https://docs.docker.com/engine/containers/start-containers-automatically/),
[bloqueos Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update),
[evento popstate](https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event)
y [beforeunload](https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event).
