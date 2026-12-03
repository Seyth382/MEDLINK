# FEAT-030 — Evidencia de Administración

Verificación del 2026-12-03 en la rama `codex/FEAT-030-panel-administracion`.
Se usaron cuentas ficticias, PostgreSQL 17.11 en Compose y almacenamiento
temporal. El [funcionamiento](../../modules/administration.md) y el
[registro SDD](../../../spec/features/FEAT-030-panel-administracion/tasks.md)
describen el alcance de la entrega.

## Controles automatizados

El backend pasó 727 pruebas en PostgreSQL aislado, Ruff, formato, chequeo de
Django y control de migraciones. La primera suite detectó seis fallos al
insertar cuentas con modelos históricos de Perfiles y Aportes. Se incorporaron
valores por defecto persistentes en las dos columnas nuevas. Pasaron las 20
pruebas focalizadas de Administración y migraciones afectadas, y luego la
suite completa con el esquema corregido.

El frontend pasó ESLint, Prettier, TypeScript, 462 pruebas de Vitest y el
build de Vite. La suite se repitió con dos workers después de fallos en la
ejecución paralela inicial. El resultado final incluye tres regresiones de
cierre de sesión y recuperación de página tras la revisión independiente. El
build mantiene el aviso de Vite por un paquete superior a 500 kB.

## Navegador y compatibilidad de migración

- En Chromium 158.0.8127.18, con backend, cookies y CSRF reales, se abrió
  Administración desde el menú de Inicio, se buscó por ID, se seleccionó la
  cuenta con teclado y se comprobó el foco al abrir y cancelar la
  confirmación. Se ejecutaron suspensión, reactivación, asignación y
  retiro de Soporte y consulta de Auditoría.
- Una cookie antigua de la persona suspendida se usó por primera vez tras
  reactivar y recibió 403. Un ingreso nuevo restauró el acceso.
- En el seguimiento del cierre de sesión, una solicitud con CSRF inválido
  mostró la renovación de protección. Una respuesta perdida con sesión
  todavía activa mostró el estado comprobado. El siguiente cierre correcto
  llevó a Ingresar y la sesión dejó de autorizar solicitudes.
- Se perdió la respuesta de una asignación de Soporte después del guardado.
  El panel recuperó el evento y el estado sin reenviar la mutación y Auditoría
  mostró una sola asignación. Se retiró el rol del Administrador de prueba
  mediante el comando operativo mientras tenía el listado visible. La
  siguiente consulta retiró el panel y sus datos.
- La vista se comprobó a 1280 y 360 píxeles, sin desbordamiento horizontal
  ni errores de JavaScript. Se inspeccionaron las capturas ficticias de
  [Cuentas en escritorio](cuentas-1280.png) y
  [Auditoría en pantalla estrecha](auditoria-360.png).
- En otra base temporal se migró desde `accounts.0002_accessquota` con una
  sesión construida con el hash de Django previo y una cuenta inactiva
  preexistente. Tras migrar a `accounts.0003_administration`, la sesión
  siguió autorizada y la cuenta inactiva conservó su estado. Se repitió la
  comprobación con los valores por defecto finales de PostgreSQL.

## Cobertura por criterio

| Criterio | Comprobación |
|---|---|
| CA-01 | API con sesiones reales de Administrador, Soporte, Usuario, personal técnico y superusuario técnico, y sin sesión. Campos, búsqueda, paginación y entrada desde Inicio. |
| CA-02 | Motivo y confirmación, bloqueo de nuevos ingresos, invalidación de cookies antiguas, claves de respaldo, carrera con ingreso y migración de sesiones vigentes. |
| CA-03 | Descarga compartida se interrumpe durante la suspensión y regresa según el permiso vigente. Se conservan los originales y un permiso revocado sigue sin habilitar la descarga. |
| CA-04 | Altas y retiros de Soporte, protección de cuentas privilegiadas y administrativas, restricción del último Administrador utilizable y verificación de la autorización operativa para el alta. El efecto del retiro del rol sobre operaciones de Soporte se comprobará cuando existan esas rutas. |
| CA-05 | Transacción con fallo simulado, dos confirmaciones concurrentes, respuesta perdida, repetición tras otra acción y retroceso del reloj. Un intento obsoleto no cambia el estado. |
| CA-06 | Permisos del backend, exclusión de contenido clínico en las respuestas y retiro de datos al perder el rol o detectar cambio de cuenta. Pruebas de respuestas tardías en frontend y regresiones de documentos y aportes. |
| CA-07 | Teclado, foco, pantalla estrecha, búsqueda, cancelación y recuperación de estados en Chromium y Vitest. |
| CA-08 | Las rutas y la navegación de esta entrega solo incluyen Cuentas, Personal y Auditoría. La conexión de Incidencias queda para el futuro flujo de Soporte. |

Los recorridos y las bases de esta verificación no incluyeron cuentas reales.
Las identidades operativas reales, el catálogo definitivo de motivos y la
retención de auditoría siguen pendientes de decisión.
