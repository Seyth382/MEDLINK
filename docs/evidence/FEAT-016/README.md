# FEAT-016 — Evidencia de implementación

Fecha: 2026-11-12, America/Santiago. Solo datos ficticios `example.test`.
Revisión técnica y seguimiento sin hallazgos pendientes; revisión final y cierre
aprobados por el usuario el 2026-11-12, con
[registro en tareas, sección 15](../../../spec/features/FEAT-016-busqueda-perfiles/tasks.md#15-revisión-final-y-cierre--2026-11-12).
El registro de controles, cobertura e informe independiente está en
[tasks.md](../../../spec/features/FEAT-016-busqueda-perfiles/tasks.md).

- Backend: 445 pruebas correctas, incluidas 83 nuevas; PostgreSQL aislado,
  Ruff, formato, Django, migraciones y lockfile correctos. Migraciones aditivas
  aplicadas en desarrollo sin asignar usuarios automáticamente.
- Frontend: 217 pruebas correctas, incluidas 22 nuevas; lint, formato, tipos y
  build correctos. La suite completa usó `--maxWorkers 1` tras un tiempo de
  espera en una prueba de procesamiento bajo ejecución simultánea.
- [Ensayo integrado](integration.json): API HTTP con sesión y CSRF reales,
  cuatro estados del cuestionario, dos cuentas/pestañas, elección, cambio,
  retiro y restauración, reservas ajenas rechazadas, paginación 20/3,
  conservación de perfil y preferencias, recarga y nuevo ingreso por correo.
  Visitante sin usuario busca y consulta; el detalle omite sangre oculta y
  conserva veinte entradas, estados, procedencia y fecha técnica.
- Chromium 158.0.8127.18 en macOS, mediante Playwright temporal preexistente,
  sin dependencias nuevas del producto. Desarrollo en localhost:5180 y preview
  del build en localhost:4180; 15 mediciones a 360/1280 px sin desbordamiento y
  sin errores JavaScript. Teclado, foco, conflicto y recuperación comprobados.
- Revisión técnica inicial encontró una comparación de orden incompatible entre
  JavaScript y PostgreSQL; se corrigió conservando el orden del servidor y
  validando duplicados. [Diagnóstico de collation](collation.json) en tres bases;
  regresión Vitest y ensayo final con seis usuarios mixtos y 29 resultados en páginas de 20/9
  correctos, además del caso de 23 resultados en páginas de 20/3. Seguimiento independiente en tareas.
- Respuestas perdidas, fallo de recuperación, CSRF vencido, validación, fallos
  de lectura y respuestas tardías se simulan en Vitest. Rollback, restricciones,
  migración y carreras reales entre conexiones se verifican en pytest/PostgreSQL.
  No se atribuyen esas simulaciones a fallos de transporte en el navegador.

| Capturas | Resultado |
|---|---|
| [Gestión 360](username-dev-360.png) · [1280](username-dev-1280.png) | Explicación de exposición, formato y ciclo de usuario. |
| [Búsqueda 360](search-dev-360.png) · [1280](search-dev-1280.png) | Criterios separados y candidatos sin datos clínicos. |
| [Detalle 360](detail-dev-360.png) · [1280](detail-dev-1280.png) | Identidad declarada y proyección visible completa. |
| [Conflicto](username-conflict-360.png) | Otra pestaña no se sobrescribe; recuperación explícita. |
| [No disponible](unavailable-360.png) | Retiro impide abrir el enlace anterior. |
| [Gestión preview 360](username-preview-360.png) · [1280](username-preview-1280.png) | Mismo recorrido en el build. |
| [Búsqueda preview 360](search-preview-360.png) · [1280](search-preview-1280.png) | Resultados paginados del build con API real. |
| [Detalle preview 360](detail-preview-360.png) · [1280](detail-preview-1280.png) | Identidad y salud visible en el build. |
| [Todas ocultas](all-hidden-360.png) | Identidad permitida y ausencia de contenido visible, sin negar antecedentes. |

## Repetir el ensayo aislado

El [Compose de verificación](../../../tools/profile_discovery_verification/compose.yaml)
crea una base efímera en tmpfs, red independiente y almacenamiento temporal.
No monta volúmenes de desarrollo. Desde la raíz:

```sh
docker compose -p medlink-feat016 -f tools/profile_discovery_verification/compose.yaml up -d api ui preview
docker compose -p medlink-feat016 -f tools/profile_discovery_verification/compose.yaml exec api python /verification/seed.py
node tools/profile_discovery_verification/browser.cjs /private/tmp/medlink012-browser/node_modules/playwright
```

La ruta absoluta del último argumento corresponde al Playwright temporal ya
instalado en el equipo de esta comprobación, no a un requisito del producto.
El script acepta otra ruta o `playwright` por defecto. `seed.py` exige una base
vacía y se ejecuta una sola vez; el ensayo de navegador puede repetirse sobre
esas cuentas ficticias. Los puertos deben estar disponibles y la API/preview
haber terminado de arrancar antes de ejecutar navegador.

Para detener únicamente este entorno y liberar su base efímera:

```sh
docker compose -p medlink-feat016 -f tools/profile_discovery_verification/compose.yaml down
```

Windows y la matriz de navegadores/teléfonos reales permanecen diferidos.
No acredita producción, disponibilidad continua ni validación clínica.
