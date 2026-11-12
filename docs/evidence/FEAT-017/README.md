# FEAT-017 — Evidencia de implementación

Fecha: 2026-11-12, America/Santiago. Exclusivamente cuentas `example.test` y
originales ficticios, en entornos aislados. Revisión final y cierre aprobados
por el usuario el 2026-11-12; 60/60 tareas completadas. Revisión independiente con
R017-01 media corregida y sin hallazgos pendientes. El informe y el registro
completo de controles quedan en las [tareas](../../../spec/features/FEAT-017-comparticion-documentos/tasks.md).

- Backend: 496/496 pruebas correctas, incluidas 51 nuevas; Ruff/análisis, formato
  y Django correctos. Migración aditiva en desarrollo preservó datos preexistentes;
  modelos, migraciones y lockfile coherentes. Pruebas sobre permisos, identidad, restricciones PostgreSQL,
  operaciones recuperables, rollback, paginación y carreras entre conexiones;
  se conserva la regresión completa de documentos, procesamiento, historial,
  perfiles y visibilidad. Resultados finales en tareas.
- Frontend final: 241/241 pruebas correctas, incluidas 24 nuevas; lint, formato,
  tipos y build correctos. La revisión añadió una regresión de última página
  retirada y su corrección. La corrida final usó `--maxWorkers 1` después de dos
  fallos en pruebas previas bajo ejecución paralela; detalle y límites en tareas.
  No se modificaron dependencias ni lockfiles.
- [Ensayo HTTP/navegador](integration.json): sesión y CSRF reales; tres cuentas,
  búsqueda/selección explícita, concesión, detalle y descarga idéntica al original,
  gestión y recibidos paginados, revocación, nueva concesión y dos pestañas con
  409 y recuperación. Cambiar/retirar ambos usuarios conserva accesos e identidad
  histórica; revocar sin usuario funciona. Terceros y endpoints propios no
  conceden acceso implícito y otro destinatario conserva su permiso.
- Chromium 158.0.8127.18 en macOS, Playwright temporal preexistente. Desarrollo
  localhost:5181 y preview localhost:4181: trece mediciones a 360/1280 px sin
  desbordamiento ni errores JavaScript; el ensayo posterior del preview final
  añadió dos mediciones correctas con observación explícita de `pageerror`.
  Confirmación enfocada, teclado, recarga,
  rutas directas y descarga real en ambos modos. Imágenes inspeccionadas por el
  principal; matriz real de navegadores y teléfonos diferida.
- [Disponibilidad](availability.json): original alterado devuelve 503 y conserva
  metadatos/permiso; restaurado, entrega los mismos bytes. Titular inactivo oculta
  todos los recibidos y deniega detalle/descarga con 404. Reactivarlo recupera
  solo los 22 no revocados del destinatario. Se usan controles directos de datos
  ficticios para inducir fallas y HTTP real para comprobarlas.
- [Persistencia](persistence.json): huellas idénticas antes/después de recrear
  PostgreSQL, API, desarrollo y preview con volúmenes propios: 23 documentos,
  46 permisos, 51 operaciones, tres perfiles, 26 nombres/reservas y los originales.
  [Reingreso y navegación posterior](persistence-browser.json) comprueban consulta
  recibida y Atrás/Adelante después de recrear.

La revisión técnica detectó un reintento que conservaba una última página ya
retirada. La prueba 21→20 falló antes del ajuste; ahora recuperar reinicia en
página 1. El seguimiento y los controles finales están en tareas.

Los errores de respuesta perdida, lectura fallida y respuestas tardías se simulan
en Vitest. Las carreras de archivo revocado/inactivado durante E/S se inducen en
pytest; no se atribuyen a fallos de transporte del ensayo de navegador. La primera
suite backend completa pasó 489 pruebas; una ejecución adicional simultánea falló
al crear la misma base temporal, sin acreditar defectos de producto. La ejecución
final se realizó de forma secuencial y queda registrada en tareas.

| Capturas | Resultado |
|---|---|
| [Selección desarrollo 360](selection-dev-360.png) · [1280](selection-dev-1280.png) | Documento, destinatario, alcance y confirmación explícita. |
| [Recibidos desarrollo 360](received-dev-360.png) · [1280](received-dev-1280.png) | Listado separado y paginación. |
| [Detalle desarrollo 360](detail-dev-360.png) · [1280](detail-dev-1280.png) | Original y metadatos permitidos, sin controles del titular. |
| [Conflicto 360](conflict-dev-360.png) | Selección de otra pestaña no sobrescribe revocación. |
| [Selección preview 360](selection-preview-360.png) · [1280](selection-preview-1280.png) | Mismo recorrido en el build. |
| [Recibidos preview 360](received-preview-360.png) · [1280](received-preview-1280.png) | API real desde el build. |
| [Detalle preview 360](detail-preview-360.png) · [1280](detail-preview-1280.png) | Metadatos largos legibles y descarga comprobada. |

## Reproducción aislada

El [Compose de verificación](../../../tools/sharing_verification/compose.yaml)
usa una red independiente, PostgreSQL y archivos privados con volúmenes exclusivos
del proyecto `medlink-feat017`. No monta datos de desarrollo. El seed requiere
base vacía y se ejecuta una vez; el ensayo completo también parte de ese estado.
Los comandos siguientes corresponden a la ejecución realizada:

```sh
docker compose -p medlink-feat017 -f tools/sharing_verification/compose.yaml up -d api ui preview
docker compose -p medlink-feat017 -f tools/sharing_verification/compose.yaml exec api python /verification/seed.py
node tools/sharing_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright
docker compose -p medlink-feat017 -f tools/sharing_verification/compose.yaml exec api python /verification/availability.py
docker compose -p medlink-feat017 -f tools/sharing_verification/compose.yaml exec api python /verification/persistence.py capture
docker compose -p medlink-feat017 -f tools/sharing_verification/compose.yaml up -d --force-recreate test-db api ui preview
docker compose -p medlink-feat017 -f tools/sharing_verification/compose.yaml exec api python /verification/persistence.py verify
node tools/sharing_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright --persistence
```

Esperar API y preview disponibles antes de ejecutar scripts. El argumento de
Playwright corresponde a la instalación temporal ya disponible en este equipo;
no es dependencia del producto. Los scripts aceptan otra ruta o `playwright`.
Los dos pytest que utilicen el `test-db` general deben ejecutarse secuencialmente.

Para detener únicamente este entorno, conservando sus volúmenes:

```sh
docker compose -p medlink-feat017 -f tools/sharing_verification/compose.yaml down
```

No se ejecutó despliegue, integración Git ni eliminación de volúmenes. La evidencia
no acredita disponibilidad de producción ni validación clínica.
