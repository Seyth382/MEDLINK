# FEAT-028 — Verificación del ajuste de horarios

Verificación del 2026-12-02 con PostgreSQL 17.11 y cuentas ficticias. La
migración `health.0012_medication_schedules` pasó en el entorno aislado y
se aplicó en desarrollo local. La ruta de Calendario entregó el documento
HTML con estado 200 y `migrate --check` confirmó el estado de la base.

## Backend

Pasaron 700 pruebas de backend en la suite completa anterior a la corrección
de orden de las tomas por intervalo. Después de corregirla, pasaron 43
pruebas focalizadas de horarios, Calendario, Consultas y Medicamentos. Pasaron
Ruff, formato, Django check y el control de migraciones. Se migraron registros
activos y archivados de `0011` y se
comprobó el reenvío de un comprobante anterior. Las pruebas verifican horas
fijas, intervalos que cruzan días y meses, días sin tomas, horas repetidas y
saltos de reloj. Incluyen dos cuentas, CSRF, versionado, cambios con tomas
confirmadas y una reproyección simulada a otra fecha civil. La ejecución
en el proyecto temporal incluyó la carrera entre registrar una toma,
cambiar su horario y archivar la ficha, y el orden durante un retroceso de
tres horas con tomas programadas, confirmadas y archivadas.

La migración protege la reversión si existen horarios nuevos. Se comprueba
el estado antes de volver a un esquema que admite una sola marca diaria.

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q apps/health/tests/test_calendar_schedules.py apps/health/tests/test_calendar.py apps/health/tests/test_appointments.py apps/health/tests/test_medications.py'
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && uv sync --locked --offline && pytest -q'
```

## Frontend

Pasaron 437 pruebas de frontend en la suite completa de la versión final,
incluidos 13 casos de Calendario. Pasaron lint, formato, comprobación de
tipos y compilación. La regresión nueva verifica la selección de una marca
archivada registrada un microsegundo antes que otra. Vite informó su aviso
de tamaño del paquete principal, de 571,53 kB minificado.

```sh
docker compose run --rm --no-deps frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test src/features/calendar/CalendarPage.test.tsx --maxWorkers=2 && pnpm test --maxWorkers=2 && pnpm build'
```

## Chromium

El recorrido de Chromium se ejecutó contra la API de un proyecto temporal
de Compose. Comprobó que las marcas de las 12:00 y las 20:00 se pueden
guardar y corregir por separado y que persisten al recargar. Probó el
cambio de horario que alcanza marcas existentes, un nuevo horario válido
para el día siguiente, un intervalo que continúa a las 04:00 y el archivo
de ambas marcas al eliminar su ficha. Se recorrió la grilla con teclado y
se verificó el ancho de 360 y 1280 px.

Para comprobar la transición de contrato en navegador se reprodujo la
llamada del lector anterior en el módulo de Calendario. La API devolvió
409 al abrir y al reintentar. La interfaz mostró el error genérico y una
recarga con el lector actualizado restableció el detalle. La comprobación
reproduce la lectura anterior dentro de la aplicación local. El paquete
completo de la versión anterior queda fuera de esa evidencia.

[Resultados del navegador](horarios-browser.json) · [Escritorio](horarios-1280.png) ·
[Móvil](horarios-360.png).
