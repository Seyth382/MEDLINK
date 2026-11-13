# Compartición selectiva de documentos

FEAT-017 añade consulta y descarga de originales seleccionados entre cuentas.
El titular entra desde el detalle propio a `/documentos/:documentId/compartir`,
busca una cuenta con las reglas de FEAT-016 y confirma el documento, destinatario
y alcance. Buscar, seleccionar o cancelar no concede acceso. El destinatario
encuentra lo recibido en `/documentos/recibidos` y su detalle en
`/documentos/recibidos/:accessId`, separados del archivo y el historial propios.

Solo se comparten metadatos documentales y el original. No incluye borradores,
resultados estructurados, procesamiento, edición, aportes ni permisos para volver
a compartir. No hay enlaces públicos, invitaciones, vencimiento ni notificaciones.
La profesión declarada y los privilegios técnicos no conceden acceso.

## Permiso, identidad y operaciones

`apps.sharing.DocumentAccess` conserva un UUID por documento/destinatario, estado
`granted`/`revoked`, versión, fechas e identificaciones de la última concesión.
La unicidad del par, versiones positivas y coherencia de estado/fechas están
restringidas en PostgreSQL. Las relaciones usan `PROTECT`; no se copian originales
ni se conceden accesos durante la migración aditiva.

`AccessOperation` conserva actor, permiso, acción, `operation_id`, huella de la
solicitud, versiones, resultado, fecha e identidades históricas. Actor/operación
es único. Los comandos válidos sin transición también quedan registrados y no
cambian el origen o la fecha de una concesión anterior. Una nueva concesión tras
revocar reutiliza el permiso estable y conserva los eventos anteriores.

Conceder exige cuentas activas, usuarios vigentes de ambas partes y una selección
vigente. El backend obtiene al titular desde sesión/documento. La resolución
limitada de Perfiles no entrega revisiones privadas, correo, nacimiento, reservas
ni salud. Al confirmar se vuelven a comprobar los usuarios presentados. La
búsqueda sigue siendo POST con criterio en JSON, sin directorio inicial ni correo.

Los permisos se ligan a las cuentas. Cambiar o retirar usuario conserva accesos;
retirar oculta búsqueda/perfil conforme a FEAT-016. Las referencias mostradas son
las usadas al conceder y se presentan como históricas, sin enlaces a perfiles.
Revocar por UUID no requiere usuario vigente de ninguna de las partes y es posible
aunque el destinatario esté inactivo.

Los comandos bloquean cuentas en orden de ID, documento y permiso, en transacciones
cortas. Se compara versión esperada y huella antes de cambiar estado. Repetir un
UUID con solicitud idéntica devuelve el resultado registrado y el permiso actual;
reutilizarlo con otro contenido, documento o acción produce 409. Una operación
antigua nunca se vuelve a ejecutar. Estado y evento se guardan juntos; un fallo
revierte ambos y no comunica éxito.

## API

Todos los endpoints requieren sesión y `Cache-Control: no-store`. Los POST
requieren CSRF y validación estricta. Se conservan `{code, message, errors?}`,
400 de validación, 403 de sesión/CSRF, 409 `sharing_conflict`, 503 de disponibilidad
y 404 uniforme para identificadores inválidos, inexistentes o no autorizados.

| Endpoint | Contrato |
|---|---|
| `POST /api/sharing/documents/{id}/selection/` | `{username}`; devuelve `document_id`, `owner_username`, `recipient`, `version` y `access`. Ausencia: versión cero y acceso nulo, sin escrituras. |
| `GET /api/sharing/documents/{id}/accesses/?page=1` | Gestión exclusiva del titular: `count`, `next`, `previous`, `results`; veinte por página, última modificación e ID descendentes. |
| `POST /api/sharing/documents/{id}/grant/` | `{owner_username, recipient_username, version, operation_id}`; devuelve la operación persistida y el permiso actual. |
| `POST /api/sharing/accesses/{id}/revoke/` | `{version, operation_id}`; UUID estable del permiso, respuesta de operación. |
| `GET /api/sharing/operations/{operation_id}/` | Solo el actor recupera la operación y el permiso actual; no ejecuta cambios. |
| `GET /api/sharing/received/?page=1` | Solo accesos efectivos del destinatario, veinte por página, última concesión e ID descendentes. |
| `GET /api/sharing/received/{id}/` | UUID del permiso; `id`, `document`, `owner_reference`, `granted_at`. |
| `GET /api/sharing/received/{id}/download/` | Original adjunto, autorizado para el destinatario. |

La gestión proyecta `id`, `document_id`, `state`, `version`, `granted_at`,
`revoked_at`, `updated_at`, `owner_reference`, `recipient_reference`. Una referencia
contiene únicamente `username`, `display_name`, `profession`. La operación agrega
`operation_id`, `action`, `changed`, `expected_version`, `resulting_version`,
`created_at`, `access`. Los recibidos omiten otros destinatarios y sus permisos;
`document` reutiliza los ocho metadatos del [módulo documental](documents.md).

La política de acceso efectivo filtra destinatario, permiso vigente, documento
guardado y actividad de ambas cuentas antes de contar o serializar. La inactividad
del titular suspende listas, conteos, detalle y descarga sin exponer la causa;
reactivarlo recupera únicamente accesos no revocados. Los endpoints propios,
el procesamiento y el historial mantienen su filtro de titularidad.

## Descarga, revocación y disponibilidad

Documentos aporta `delivery.open_original` y `original_response`, también usados
por la descarga propia. Tras la autorización inicial se abre el archivo y se
comprueban tamaño y SHA-256 fuera de bloqueos. Antes de autorizar definitivamente
una descarga recibida, otra transacción corta comprueba actividad, documento,
permiso y la misma versión. Si falla, se cierra el archivo. La transferencia usa
`FileResponse`, sin mantener transacciones ni escribir mientras se envían bytes.

Revocar impide consultas y descargas autorizadas posteriormente. No retira bytes
ya entregados ni copias externas y no promete actualizar otra pestaña sin nueva
consulta. No afecta al titular, otros destinatarios, otros documentos ni futuras
cargas. Un original ausente o alterado devuelve 503 `original_unavailable` sin
eliminar metadatos, permiso o trazabilidad; puede reintentarse tras recuperarlo.

## Interfaz y recuperación

El cliente valida proyecciones, UUID, versiones y correspondencia de recursos;
reutiliza búsqueda, parsers documentales y transferencia binaria con el endpoint
autorizado. Las pantallas recibidas no montan procesamiento ni consultan la API
propia. La confirmación y los errores reciben foco; gestión y recibidos tienen
paginación propia y mensajes diferentes para carga, vacío, error e incertidumbre.
Si una revocación o suspensión elimina la última página recibida, «Consultar de
nuevo» vuelve a la primera página disponible.

Las escrituras pasan por `useAccess.privateWrite`, con versión y UUID nuevos para
cada confirmación explícita. Cualquier rechazo bloquea nuevos cambios hasta
recuperar. Ante respuesta incierta se consulta la operación y después la gestión
actual. Si no hay recibo, no se declara fallo definitivo: se recupera la gestión,
se descarta la selección anterior y se exige una nueva selección/confirmación.
No hay reenvío automático. Si falla recuperar, se conserva el bloqueo.

Las instancias se asocian a cuenta y ubicación y se desmontan al cambiar sesión
o ruta. Las generaciones invalidan respuestas y descargas tardías, también con
`pagehide`. El coordinador de sesión retira el DOM privado al ocultar o perder
certeza de identidad. El intento y los criterios viven solo en memoria; no se
guardan archivos, títulos o criterios en URL, almacenamiento web o logs. La URL
Blob se crea solo en un contexto vigente y se libera tras entregar al navegador.

[Evidencia y reproducción](../evidence/FEAT-017/README.md) y
[tareas aprobadas](../../spec/features/FEAT-017-comparticion-documentos/tasks.md).
Revisión final y cierre de FEAT-017 aprobados por el usuario el 2026-11-12;
60/60 tareas completadas.

## Ampliación de aporte — FEAT-018

La consulta documental sigue separada de aportar. FEAT-018 amplía el mismo
`DocumentAccess` con `contribution_enabled`, momentos y referencias históricas
propias de habilitación. Todos los accesos previos migran deshabilitados.
Consulta y aporte comparten versión. Revocar consulta limpia aporte en la misma
transacción; una nueva consulta no lo restaura.

`POST /api/sharing/accesses/{id}/contribution/grant/` exige selección vigente
(`owner_username`, `recipient_username`), versión y UUID. `contribution/revoke/`
exige versión/UUID y conserva consulta; no exige usuarios vigentes ni actividad
del destinatario. Ambas operaciones usan la recuperación existente y acciones
`contribution_grant`/`contribution_revoke`. Los eventos conservan sus referencias.
La proyección de gestión añade los cinco campos de aporte; recibidos solo añade
`contribution_enabled`, sin revelar otros destinatarios.

Las exclusiones de aporte descritas para FEAT-017 delimitan aquella entrega.
El ciclo y los endpoints nuevos viven en [Informes](reports.md). Las consultas
y descargas siguen sin conceder acceso al historial, resultados o informes ajenos.
