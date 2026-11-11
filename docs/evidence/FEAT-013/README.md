# Evidencia de FEAT-013

Ejecución del 2026-11-11, datos exclusivamente ficticios y proyecto Compose
`medlink-feat013`, independiente de los servicios y volúmenes de desarrollo.
La aprobación del SDD y los resultados por criterio están en las
[tareas](../../../spec/features/FEAT-013-historial-cronologico/tasks.md).

## Material

- `scenario.json`: identificadores ficticios y orden esperado calculado desde
  fechas, confirmación e ID, independientemente del selector del historial.
- `browser-read.json`: 41 confirmados propios y uno ajeno, páginas 20/20/1,
  navegación, procedencia, descarga, aislamiento y sesión real con CSRF.
- `browser-unavailable.json`: fuente ficticia retirada físicamente, con
  confirmado consultable y descarga 503. Después se restauró el mismo archivo.
- `browser-new.json`: confirmación explícita desde la UI y cambio de 41 a 42
  propios; nueva fecha corregida en primera posición.
- `persistence-before.json` y `persistence-after.json`: instantáneas idénticas
  de documentos, confirmados, propuestas, borradores, estados, operaciones y
  hashes SHA-256 de originales, antes/después de las lecturas. Excluyen cuotas,
  sesiones y perfil opcional, que pertenecen al flujo de acceso.
- `persistence-final.json`: nueva confirmación separada de la comparación de
  lectura; el script comprueba que documentos, fuentes y confirmados previos
  permanecen iguales, y que solo el borrador/estado objetivo avanzan una versión
  y se añade una operación de confirmación.
- PNG: pantalla a 360/1280 px, continuación sin fecha, título extenso sin recorte,
  nueva fecha corregida y consulta con fuente inaccesible. Chromium
  `158.0.8127.18`, zona del navegador America/Santiago; sin errores JavaScript.

El recorrido confirmó ancho de documento igual al viewport a 360/1280 px y
operó con teclado paginación y entrada móvil. Las capturas fueron inspeccionadas.
El error 503 de listado se simuló en el transporte de Playwright para comprobar
la recuperación visual; no se atribuye a una caída real de PostgreSQL. Las
pruebas backend comprueban su respuesta ante `OperationalError`.

## Reproducción

Requiere las imágenes de backend y frontend construidas según el README y
Playwright/Chromium temporal externo al producto. No añade dependencias a sus
manifiestos o lockfiles. Desde la raíz:

```sh
docker compose -p medlink-feat013 -f tools/history_verification/compose.yaml up -d
docker compose -p medlink-feat013 -f tools/history_verification/compose.yaml exec -T api python /verification/scenario.py seed
node tools/history_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright read
docker compose -p medlink-feat013 -f tools/history_verification/compose.yaml exec -T api python /verification/scenario.py hide
node tools/history_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright unavailable
docker compose -p medlink-feat013 -f tools/history_verification/compose.yaml exec -T api python /verification/scenario.py restore
docker compose -p medlink-feat013 -f tools/history_verification/compose.yaml exec -T api python /verification/scenario.py compare
node tools/history_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright new
docker compose -p medlink-feat013 -f tools/history_verification/compose.yaml exec -T api python /verification/scenario.py snapshot-final
```

`seed` exige una base vacía y crea confirmados usando validación y servicios de
FEAT-012 sobre propuestas ficticias. La última confirmación sí recorre navegador,
API y CSRF. No ejecuta OCR ni mide calidad del extractor. La ruta de Playwright es
la disponible en esta sesión; debe ajustarse a la instalación temporal de quien
reproduzca el ensayo. `hide`/`restore` afectan solo el archivo del escenario.
Si se interrumpe esa fase, restaurar antes de comparar o confirmar. La base y
los archivos son tmpfs del ensayo; no utilizarlo para documentos personales.

Al finalizar se ejecutó `docker compose -p medlink-feat013 -f tools/history_verification/compose.yaml down`: se retiraron únicamente contenedores y redes del ensayo.
Las instantáneas y capturas permanecen en esta carpeta; los servicios de
desarrollo existentes se conservaron. Para repetir se crea nuevamente el ensayo.
