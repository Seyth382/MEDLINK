# FEAT-028 — Evidencia de Calendario

[Verificación del ajuste de horarios](horarios.md).

Verificación del 2026-12-02 con PostgreSQL 17.11 y datos ficticios. La
migración aditiva `health.0011_calendar` pasó en una base aislada y se aplicó
en desarrollo local. La prueba de migración preservó una cita, una ficha
previa de Medicamentos y sus comprobantes. La ruta HTML local respondió
200 y la API sin sesión respondió 403 con `Cache-Control: no-store`.

## Backend

Pasaron las ocho pruebas nuevas de Calendario y las 694 de la suite completa.
Pasaron Ruff, formato, Django check, la comprobación de migraciones y
`uv sync --locked --offline`. La suite completa se ejecutó antes de acotar
la subconsulta mensual a las marcas archivadas y ordenar el detalle por
instante de registro. Estos cambios se verificaron con el recorrido de
Chromium y 35 pruebas focalizadas de Calendario, Consultas y Medicamentos.

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && uv sync --locked --offline && pytest -q apps/health/tests/test_calendar.py && pytest -q'
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q apps/health/tests/test_calendar.py apps/health/tests/test_appointments.py apps/health/tests/test_medications.py'
```

Las pruebas verifican la lectura de citas vigentes, pasadas y retiradas,
orden, cambios de mes, intervalos inclusivos, febrero bisiesto y los
extremos del rango de años. Cubren el bloqueo por titular en periodos
superpuestos, corrección, toma y eliminación simultáneas, la reversión
del alta compuesta, los comprobantes y los reenvíos. Con dos cuentas
verifican referencias ajenas y una sesión sustituida con CSRF válido para
la segunda cuenta. Las tomas archivadas de dos fichas del mismo nombre
se pueden corregir de forma independiente.

## Frontend

Pasaron lint, Prettier, TypeScript, 434 pruebas en 21 archivos y la
compilación. Los diez casos de Calendario ejercitan el acceso, la navegación,
los periodos, el estado diario, la recuperación antes de reenviar, la
revalidación al volver a una pestaña, el cambio de cuenta y las respuestas
obsoletas. Los dos casos de seguimiento verifican «Hoy» al cruzar
medianoche y la recuperación de un comprobante tardío tras el rechazo
de un reenvío. Los diez casos pasaron de nuevo tras quitar de la prueba
de medianoche la dependencia de la fecha real del entorno. Se actualizaron
las pruebas de foco del menú y descripción accesible de la eliminación
por los cambios de esos controles. Vite
completó el build con su aviso de tamaño del paquete principal, de
562,38 kB minificado.

```sh
docker compose run --rm --no-deps frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test --maxWorkers=2 && pnpm build'
docker compose run --rm --no-deps frontend sh -c 'pnpm exec prettier --check src/features/calendar && pnpm test src/features/calendar/CalendarPage.test.tsx --maxWorkers=2'
```

## Chromium

Chromium 158.0.8127.18 recorrió MEDLINK contra la API de un proyecto temporal
de Compose con PostgreSQL y cuentas ficticias. Desde Inicio con perfil
incompleto se abrió Calendario, se anotó una consulta y se reprogramó a otro
mes desde Consultas. El detalle reflejó el cambio de fecha y hora. Se creó
una ficha de medicamento desde Calendario, se marcó la toma y se fijó el
término. Una interrupción simulada descartó la respuesta de una escritura
confirmada. La página recuperó el comprobante con un solo POST. Al eliminar
la ficha desde Medicamentos se conservó la toma guardada.

El recorrido incluyó teclado, cambio de sesión y anchos de 360 y 1280 px.
Se corrigió una regla de relleno heredada que partía números de dos dígitos
en las celdas. En ambos anchos se comprobó que cada día cabe en una línea,
las celdas no se solapan y el documento no tiene desplazamiento horizontal.
El navegador terminó sin errores de JavaScript.

[Resultados](browser.json) · [Escritorio](calendario-1280.png) ·
[Móvil](calendario-360.png).
