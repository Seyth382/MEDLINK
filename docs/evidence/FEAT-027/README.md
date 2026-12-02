# FEAT-027 — Evidencia de los cuadros de Inicio

Verificación del 2026-12-02 con PostgreSQL 17, cuentas ficticias y archivos
privados temporales. La feature usa el esquema vigente.

## Backend

Pasaron las cinco pruebas de los resúmenes y las 686 pruebas de la suite
completa. Pasaron Ruff, la comprobación de formato y Django check.
`makemigrations --check --dry-run`, `migrate --check` y `uv sync --locked --offline`
pasaron en el entorno aislado. Se corrigieron los nombres de usuario de dos
fixtures de compartición que devolvieron un conflicto en el primer control.

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && pytest -q apps/health/tests/test_recent_summaries.py && pytest -q'
```

Las pruebas comparan el resumen y la lista de Exámenes ante empates, cargas
fallidas y categorías distintas. En Actividad cubren las tres fuentes, el
límite global, la aceptación efectiva del informe y el orden por instante de
acción. Las dos cuentas incluyen registros de cada fuente, perfil visible y
compartición cruzada. También se comprobaron sesión inválida, respuestas sin
caché, límites del contrato y error de consulta separado de la lista vacía.

## Frontend

Pasaron lint, formato, TypeScript, 424 pruebas en 20 archivos y la compilación.
Las pruebas de Inicio verifican carga, estado vacío, destinos, orden, respuesta
inválida, reintento independiente, foco y descarte de respuestas antiguas.
La primera ejecución completa excedió tiempos de espera. La repetición con dos
procesos identificó dos suites que necesitaban respuestas de prueba para las
nuevas lecturas. Con esas respuestas, la ejecución completa pasó. Se repitieron
los 424 casos y los controles tras el ajuste de semántica de listas y volvieron
a pasar. Vite informó el aviso de tamaño del paquete principal, de 540,15 kB
minificado. [Revisión técnica](../../../spec/features/FEAT-027-paneles-recientes-inicio/tasks.md#7-revisión-técnica-independiente-de-implementación--2026-12-02).

```sh
docker compose run --rm --no-deps frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test --maxWorkers=2 && pnpm build'
```

## Chromium

El recorrido en Chromium 158.0.8127.18 usó la aplicación integrada y los
endpoints reales de un proyecto Compose temporal. Se comprobó el regreso a
Inicio tras aceptar un informe desde Informes recibidos y su posición por
fecha de aceptación. Se abrieron los documentos, los resultados confirmados,
el informe recibido y el listado de Exámenes desde los cuadros.

Una interrupción simulada dejó visible la lista de Exámenes. Al reintentar
Actividad con Enter, el foco se mantuvo en su encabezado y solo se repitió
esa lectura. Después de usar Atrás, se retuvo una respuesta antigua y se
simuló la restauración de página tras cambiar la sesión. Se comprobó que la
vista retiró los datos anteriores y solo mostró los de la cuenta vigente.
Una cuenta sin registros mostró los dos estados vacíos y pudo abrir Documentos.

El ancho del documento coincidió con el de la ventana en 360 y 1280 px,
incluso con un título ficticio largo sin espacios. Chromium recorrió los
enlaces con Tab y Enter sin errores de JavaScript.

[Resultados del navegador](browser.json) · [Inicio en escritorio](inicio-1280.png) ·
[Inicio en móvil](inicio-360.png).

En el entorno local habitual, `/inicio` respondió a la navegación normal y
ambos endpoints devolvieron `session_required` y `Cache-Control: no-store`
al consultarlos sin sesión.
