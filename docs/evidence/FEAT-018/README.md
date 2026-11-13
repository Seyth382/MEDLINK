# FEAT-018 — Evidencia de implementación

Fecha: 2026-11-12, America/Santiago. Cuentas `example.test` y originales
exclusivamente ficticios, en PostgreSQL/almacenamiento aislados. SDD y tareas
aprobados por el usuario; revisión final y cierre aprobados el 2026-11-12,
72/72 tareas completadas.
Revisión independiente con dos hallazgos medios corregidos y seguimiento sin
regresiones nuevas confirmadas. El registro de
controles y revisión independiente queda en las
[tareas](../../../spec/features/FEAT-018-aportes-informes/tasks.md).

- Backend: **551/551 pruebas correctas**, incluidas 55 nuevas. Ruff, formato,
  Django y coherencia de migraciones correctos. Pruebas sobre aporte, borradores, validación, estados,
  referencias/actividad, aislamiento, recuperación, rollback, restricciones,
  migración conservadora, historial mixto y concurrencia de conexiones PostgreSQL.
  Conservadas regresiones de documentos, laboratorio, cuentas, perfil y visibilidad.
  Resultados finales y comandos en tareas; no se atribuye ejecución a lectura.
- Frontend: 270/270 pruebas correctas, incluidas 29 nuevas; lint, formato, tipos
  y build correctos; después del ajuste final de etiqueta, 52/52 de las suites
  afectadas y los mismos controles correctos. Las regresiones conservan laboratorio y compartición y
  comprueban permiso separado, editor, decisiones, recuperación de respuesta
  perdida, falta de recibo, conflicto, sesión/ruta y tarjetas de historial mixto.
- [Ensayo de API/navegador](integration.json): sesión y CSRF reales, tres cuentas,
  habilitación adicional por selección vigente, borrador guardado y reabierto
  privado, envío explícito, propuesta fuera del historial, retirada en otra pestaña
  que produce 409 al aceptar y recuperación del resultado. Corrección nueva,
  revocación y aceptación posterior, otra corrección aceptada independientemente.
  Desarrollo y preview; texto HTML presentado literalmente, sin ejecutarlo;
  comprobación de almacenamiento web vacío y acceso denegado de terceros.
  El [seguimiento de navegación](navigation-review.json) verifica además
  UUID canónico tras primer guardado/envío/corrección, recarga y Atrás/Adelante
  sin creaciones duplicadas, y cancelación de confirmación de aporte.
- [Disponibilidad](availability.json): original ficticio ausente devuelve 503 al
  descargar y conserva detalle aceptado/historial; se restaura y compara byte a
  byte. Titular ficticio inactivo bloquea envío, conserva los cuatro informes
  propios del autor y se reactiva sin alterar informes/operaciones. Ensayo HTTP
  con cliente de sesión/CSRF y cambios directos controlados para inducir fallos.
- [Persistencia](persistence.json): huellas idénticas antes/después de recrear
  PostgreSQL, API, desarrollo y preview con volúmenes exclusivos. Dos documentos,
  un acceso, cinco operaciones de acceso, cuatro informes (dos aceptados, uno
  retirado y un borrador), nueve operaciones de informe y un laboratorio.
  [Reingreso y navegación](persistence-browser.json) comprueba detalle,
  historial y Atrás/Adelante después de recrear.
- Chromium 158.0.8127.18 en macOS mediante Playwright temporal preexistente.
  Dieciocho mediciones iniciales a 360/1280 px, sin desbordamiento ni `pageerror`;
  selección y confirmaciones con foco, recarga y teclado. La inspección visual
  detectó enlaces contiguos en el detalle; se separaron mediante flex/gap.
  Las capturas finales posteriores al ajuste se registran en
  [presentación final](presentation-final.json).

No se simula transporte perdido en este ensayo de navegador: esas respuestas
se inducen en Vitest. Las carreras se ejecutan con PostgreSQL real en pytest.
La comprobación de actividad usa cambios directos de las cuentas ficticias y
no acredita un panel administrativo. La matriz de Windows/navegadores/teléfonos
sigue diferida. Los ensayos no acreditan validación clínica ni despliegue;
la aprobación final corresponde al usuario y está registrada en las tareas.

## Capturas

| Recorrido | Desarrollo | Preview |
|---|---|---|
| Editor privado | [360](editor-final-dev-360.png) · [1280](editor-final-dev-1280.png) | [360](editor-final-preview-360.png) · [1280](editor-final-preview-1280.png) |
| Informe aceptado | [360](accepted-final-dev-360.png) · [1280](accepted-final-dev-1280.png) | [360](accepted-final-preview-360.png) · [1280](accepted-final-preview-1280.png) |
| Historial mixto | [360](history-final-dev-360.png) · [1280](history-final-dev-1280.png) | [360](history-final-preview-360.png) · [1280](history-final-preview-1280.png) |
| Habilitación explícita | [360](contribution-dev-360.png) · [1280](contribution-dev-1280.png) | Mismo contrato/backend. |
| Conflicto recuperable | [360](conflict-dev-360.png) · [1280](conflict-dev-1280.png) | Comprobación del controlador en Vitest. |

## Reproducción aislada

El [Compose](../../../tools/reports_verification/compose.yaml) utiliza el proyecto
`medlink-feat018`, con red, base y archivos propios; nunca monta los volúmenes
de desarrollo. API y preview deben estar disponibles antes de ejecutar los scripts.
El seed exige base vacía y se ejecuta una vez. El ensayo completo parte de ese seed.
`--navigation` añade seis propuestas ficticias después de la captura de persistencia;
las huellas y cantidades de ese ensayo corresponden a la etapa previa de cuatro informes.
Dos intentos de seguimiento interrumpidos por el selector exacto del contenido
prellenado dejaron sus propuestas ficticias ya creadas; se conservaron y el
ensayo final compara el incremento de una propuesta por recorrido. La etiqueta
del contenido se separó del control y el seguimiento completo pasó.

```sh
docker compose -p medlink-feat018 -f tools/reports_verification/compose.yaml up -d api ui preview
docker compose -p medlink-feat018 -f tools/reports_verification/compose.yaml exec api python /verification/seed.py
node tools/reports_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright
docker compose -p medlink-feat018 -f tools/reports_verification/compose.yaml exec api python /verification/availability.py
docker compose -p medlink-feat018 -f tools/reports_verification/compose.yaml exec api python /verification/persistence.py capture
docker compose -p medlink-feat018 -f tools/reports_verification/compose.yaml up -d --force-recreate test-db api ui preview
docker compose -p medlink-feat018 -f tools/reports_verification/compose.yaml exec api python /verification/persistence.py verify
node tools/reports_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright --persistence
node tools/reports_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright --snapshots
node tools/reports_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright --navigation
```

La ruta Playwright corresponde a la instalación temporal existente del equipo,
sin nueva dependencia del producto. Los tests que usen el `test-db` general se
ejecutan secuencialmente. Para detener exclusivamente este entorno conservando
sus volúmenes:

```sh
docker compose -p medlink-feat018 -f tools/reports_verification/compose.yaml down
```

Durante los ensayos no se borraron volúmenes ni se publicó, integró o desplegó
el trabajo. El usuario autorizó posteriormente el cierre y la publicación del
commit de la rama el 2026-11-12; su registro está en las tareas.

Al terminar se detuvo únicamente el entorno `medlink-feat018` mediante `down`,
con sus volúmenes conservados. El entorno local habitual permanece disponible.
