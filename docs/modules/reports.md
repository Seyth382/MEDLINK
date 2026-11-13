# Aportes de informes

FEAT-018 incorpora informes de texto sobre un documento compartido, con permiso
adicional explícito y decisión del titular. Su alcance aprobado está en la
[spec](../../spec/features/FEAT-018-aportes-informes/spec.md); la ejecución y la
revisión independiente se registran en las
[tareas](../../spec/features/FEAT-018-aportes-informes/tasks.md).

## Ciclo y procedencia

El titular habilita aporte sobre una consulta vigente, con selección revalidada
de usuarios actuales y versión del acceso. Retirar aporte conserva consulta;
revocar consulta retira ambas facultades en una transacción. Compartir de nuevo
no restaura aporte. No se deducen permisos de profesión, visibilidad o personal.

El autor crea datos solo al guardar o enviar. Un borrador admite título/texto
incompletos, es privado del autor y se puede editar después de revocar o con
contraparte inactiva. Enviar exige consulta/aporte efectivos y ambas cuentas
activas; fija título, texto, fecha opcional y referencias históricas de la
habilitación. Cambiar o retirar usuarios no invalida permisos ya ligados a cuentas.

Solo el titular decide aceptar/rechazar pendientes; solo el autor los retira.
Los tres resultados son definitivos. Revocar o inactivar a la contraparte no
impide consultar trabajo propio, retirar pendientes o resolver propuestas por
el participante activo. Un usuario inactivo no puede operar con su sesión previa.
La aceptación autoriza incorporación al historial y no acredita al autor ni
constituye validación clínica de MEDLINK.

Una corrección es un informe nuevo con `correction_of`, del mismo autor y
documento; no enlaza borradores ni permite cambiar el documento de uno existente.
No sustituye ni retira la propuesta anterior. Cada aceptación conserva su entrada.

## Persistencia y coordinación

[`apps.reports`](../../src/backend/apps/reports/) mantiene un `Report` por
propuesta durante todo su ciclo y `ReportOperation` por actor/UUID de operación.
El titular deriva del documento; `decided_by` y los momentos técnicos se obtienen
del servidor. Relaciones `PROTECT`, restricciones de estados/fechas/versiones,
índices y migraciones aditivas refuerzan la integridad.

Cuentas expone bloqueo ordenado separado de actividad. Los comandos bloquean
cuentas por ID, documento, acceso y finalmente informe, en transacciones cortas
sin abrir originales. El control de versión evita aceptar otro contenido o
sobrescribir una edición posterior. Informe y operación se guardan juntos;
un fallo hace rollback. La consulta del historial incluye el mismo informe con
estado aceptado, sin copiarlo ni mantener otra escritura sincronizada.

Cada operación conserva huella, acción, versión esperada/resultante y resultado.
Repetir la solicitud idéntica recupera resultado y estado actual; otro cuerpo
con el mismo UUID o una versión obsoleta devuelve 409. La creación inicial es
recuperable antes de conocer su ID. Recuperar está autorizado por actor y no
requiere permiso documental ni actividad de la contraparte. La ausencia de
recibo no se presenta como prueba de fallo ni dispara reenvío automático.

## API privada

Todas las rutas usan sesión, CSRF en escrituras y `Cache-Control: no-store`.
Los comandos rechazan campos inesperados y no aceptan asignaciones de actores.
Listas y conteos filtran participación antes de paginar; detalle devuelve texto
solo al autor o al titular de un envío. Los listados nunca incluyen `content`.

| Ruta | Operación |
|---|---|
| `GET/POST /api/reports/own/` | Listar propios o crear mediante `action: save/submit`, `access_id`, `correction_of`, versión 0, UUID y contenido. |
| `GET /api/reports/own/{id}/` | Detalle del autor, incluso tras revocar. |
| `POST /api/reports/own/{id}/save/`, `submit/`, `withdraw/` | Guardar borrador, enviar o retirar pendiente propio. |
| `GET /api/reports/received/`, `received/{id}/` | Listar o consultar envíos del titular; sin borradores. |
| `POST /api/reports/received/{id}/accept/`, `reject/` | Decidir sobre la versión revisada. |
| `GET /api/reports/operations/{operation_id}/` | Recuperar resultado del actor y detalle actual. |

Crear/guardar/enviar transportan `title`, `content` y `report_date` nullable.
Los límites son 160 y 10.000 caracteres tras recortar espacios externos. Envío
exige texto/título no vacíos; se conservan párrafos y no se interpreta HTML.
Cada cambio usa `version` y `operation_id`. Listas aceptan `page` y el filtro
opcional `document` sin ampliar permisos: veinte por página y orden de última
actividad/UUID descendente. Página inválida/desaparecida devuelve
`404 invalid_page`; recursos ausentes/ajenos, `404 not_found` uniforme;
conflictos, `409 report_conflict`; indisponibilidad, `503 unavailable`.

La proyección incluye referencias históricas de autor/titular, título documental
capturado, estado, versión, momentos y vínculo de corrección. No consulta perfiles
actuales ni metadatos actuales de una fuente revocada. `decision_actor` identifica
la participación (`owner`/`author`); el actor concreto se conserva en persistencia.
Los enlaces al original siguen los permisos de Documentos/Compartición y pueden
fallar sin ocultar informes o decisiones guardados.

## Interfaz y recuperación

[`features/reports`](../../src/frontend/src/features/reports/) expone propios,
recibidos y detalles en `/informes/propios`, `/informes/recibidos` y `/:reportId`.
`/informes/nuevo?acceso={id}` o `?correccion={id}` inicia redacción por lectura.
No crea borradores al navegar. Al confirmar o recuperar una primera creación,
reemplaza la ruta nueva por `/informes/propios/{id}`; recargar relee ese mismo
informe y no crea otro. Solo transfiere un aviso técnico de resultado en el
estado de navegación, sin título, texto ni datos médicos. Documento de contexto y página se conservan como
identificadores en URL; no se incluyen textos. El dashboard enlaza Informes en
ambas navegaciones; gestión, recibidos e historial enlazan los recorridos relevantes.

El controlador usa `useAccess.privateWrite`, versiones y UUID. Un conflicto o
respuesta incierta bloquea cambios y exige consultar operación/estado antes de
continuar. No anuncia éxito hasta confirmación. Los errores de validación/CSRF
permiten corrección explícita sin reenvío. La edición avisa al salir por enlace,
Atrás/Adelante o recarga, reutilizando el guard de navegación promovido a
[`shared/unsavedNavigation`](../../src/frontend/src/shared/unsavedNavigation.ts).

Las claves de ruta/cuenta y el ciclo de página descartan respuestas tardías;
sesión incierta retira contenido mediante el coordinador existente. Solo hay
estado en memoria, sin textos médicos en almacenamiento web o logs.

## Verificación y límites

Pruebas PostgreSQL, Vitest y ensayos reales de desarrollo/preview con datos
ficticios: [evidencia FEAT-018](../evidence/FEAT-018/README.md). Se distinguen
fallos inducidos, respuestas perdidas simuladas, carreras reales y persistencia.
No se añaden dependencias, adjuntos, notificaciones ni capacidades de personal.
Matriz de Windows/navegadores/teléfonos y revisión final humana conservan su estado.
