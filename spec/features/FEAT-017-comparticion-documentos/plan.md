# FEAT-017 — Plan técnico de compartición selectiva de documentos

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-12.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-12.
Aprobación del plan completo: Usuario, 2026-11-12; sección 4.
Autorización actual: Revisión final y cierre aprobados; commits y publicación de la rama autorizados el 2026-11-12.

## 1. Enfoque

Incorporar `apps.sharing` al monolito modular y `features/sharing` al frontend,
conforme a la [arquitectura](../../constitution/architecture.md). El alcance,
los datos visibles, los recorridos y CA-01–CA-14 permanecen en la spec.

Las [decisiones técnicas confirmadas](spec.md#13-decisiones-técnicas-confirmadas-antes-del-plan--2026-11-12)
establecen permiso estable por documento/destinatario con eventos y API de
recibidos separada. Conservar stack, versiones, lockfiles y servicios actuales;
no se prevén dependencias nuevas. Perfiles resolverá la identidad seleccionada,
Documentos conservará la entrega del original y Compartición coordinará permisos
y trazabilidad mediante casos de uso explícitos, sin dependencias circulares.

## 2. Hoja de ruta técnica

### 1. Incorporar persistencia de permisos y operaciones

Crear un permiso con UUID estable, referencia a documento y destinatario, estado,
versión y datos de la última concesión/revocación. Añadir un registro de operaciones
con actor, permiso, acción, `operation_id`, huella de la solicitud, resultado y
versiones; los eventos conservarán la identificación de cada concesión sin
sobrescribir antecedentes. Registrar también comandos válidos sin cambio de estado
para poder recuperar su resultado sin inventar otra concesión.

Usar migraciones aditivas, relaciones `PROTECT`, unicidad en PostgreSQL por
documento/destinatario y por actor/operación, y restricciones de estado y fechas.
Preparar índices para recibidos y gestión por documento. No crear permisos iniciales,
copiar originales ni migrar contenido médico; una consulta sin permiso devuelve
ausencia/versión cero sin crear filas. La trazabilidad vive en Compartición y
no requiere un sistema general de auditoría.

### 2. Coordinar selección, comandos y autorización

Reutilizar la búsqueda de FEAT-016. Al seleccionar, consultar en Compartición la
identidad permitida y la versión del permiso existente o su ausencia. Resolver
el usuario vigente a la cuenta y revalidar ese mismo usuario al conceder; las
reservas de FEAT-016 impiden que otra cuenta ocupe el nombre seleccionado.
Perfiles expondrá esa consulta limitada sin entregar revisiones privadas ni usar
su snapshot privado o ampliar la respuesta pública de búsqueda.

Aplicar transacciones cortas: bloquear las cuentas implicadas en orden de ID,
después el documento y el permiso. Coordinar así las identidades con el bloqueo
que ya usan sus cambios de usuario. Revalidar tras bloquear y obtener titular y
actor desde sesión/documento. Una concesión exige la selección vigente; revocar
usa el UUID del permiso y no depende de que el destinatario conserve su usuario.

Cada comando llevará versión esperada y UUID de operación. Comprobar operación
y huella antes de aplicar una transición: la repetición idéntica devuelve su
resultado registrado junto al estado actual; una reutilización incompatible o
versión obsoleta produce conflicto. Guardar estado y evento en la misma transacción;
una operación antigua nunca vuelve a ejecutarse sobre una concesión posterior.
Capturar errores de integridad fuera del bloque atómico afectado.

Centralizar la consulta de acceso efectivo y aplicarla antes de contar, serializar
o abrir archivos. Filtrar destinatario, permiso vigente, documento guardado y
actividad de ambas cuentas; el usuario actual no condiciona permisos ya concedidos.
La gestión propia consulta permisos y eventos únicamente de documentos del titular.

### 3. Exponer contratos separados y reutilizar la descarga

Mantener intacto el alcance de los endpoints propios existentes. Añadir en
Compartición los siguientes puntos de entrada, con serializers explícitos:

| Recurso | Responsabilidad técnica |
|---|---|
| `POST /api/sharing/documents/{id}/selection/` | Resolver un candidato por usuario y devolver identidad/revisiones para confirmar; consulta sin escrituras, con criterio en JSON. |
| `GET /api/sharing/documents/{id}/accesses/` | Gestión propia paginada de permisos, estados, fechas e identificación histórica. |
| `POST /api/sharing/documents/{id}/grant/` | Conceder con selección, versión y operación; recuperar el mismo permiso al volver a conceder. |
| `POST /api/sharing/accesses/{id}/revoke/` | Revocar por permiso estable, versión y operación. |
| `GET /api/sharing/operations/{operation_id}/` | Recuperar el resultado de una operación del actor y el estado actual de su permiso, incluso si después se retiró el usuario del destinatario. |
| `GET /api/sharing/received/` y `GET /api/sharing/received/{id}/` | Lista y detalle por UUID del permiso, con metadatos documentales y procedencia permitida. |
| `GET /api/sharing/received/{id}/download/` | Descargar el original mediante autorización del destinatario. |

Paginar en PostgreSQL, veinte registros por página: recibidos por última concesión
e ID descendentes; gestión por última modificación e ID descendentes. Usar
`AccessView`, sesión/CSRF, validación estricta, `no-store` y el contrato vigente
de errores; 409 para conflictos y 404 uniforme para recursos no autorizados o
inexistentes. Las operaciones recuperables no expondrán datos a otro actor.

Extraer de Documentos una función de apertura, comprobación de integridad y
respuesta adjunta, reutilizable tras autorizar cada contexto. Realizar la E/S
fuera de los bloqueos y revalidar permiso, revisión y actividad en una transacción
corta antes de autorizar definitivamente la descarga. Cerrar el archivo si esa
revalidación falla. Entregar con `FileResponse` y cabeceras existentes, sin mantener
transacciones durante la transferencia ni escribir desde el generador de respuesta.

### 4. Integrar gestión y recibidos en React

Añadir `/documentos/:documentId/compartir`, `/documentos/recibidos` y
`/documentos/recibidos/:accessId`, con accesos desde el documento propio y Documentos.
Registrar las rutas en `App` sin que «recibidos» se interprete como un ID de documento.
Las pantallas recibidas tendrán un cliente y estado propios, sin montar controles
de procesamiento ni consumir consultas del titular.

Reutilizar la búsqueda y los parsers de metadatos, y extraer solo la transferencia
binaria común para aceptar el endpoint autorizado de cada contexto. Mantener
identificación histórica separada del enlace a un perfil vigente. Actualizar la
explicación de retirada de usuario en su pantalla existente.

Coordinar comandos mediante `useAccess.privateWrite`, versión y operación; ante
incertidumbre, consultar el resultado registrado y recuperar el permiso actual
antes de habilitar otro cambio. La ausencia de un resultado registrado no prueba
por sí sola que el comando falló; recuperar la versión vigente antes de una nueva
confirmación explícita. Las lecturas y el intento en memoria se asociarán
a cuenta, ubicación, documento y selección; invalidar respuestas obsoletas y limpiar
datos con sesión, navegación y `pagehide`, siguiendo los coordinadores actuales.
Las descargas solo crearán y liberarán su URL de Blob en un contexto vigente.

### 5. Verificar integración y documentar

Con pytest y PostgreSQL/storage aislados, verificar migraciones, restricciones,
rollback y recuperación; incluir carreras entre conexiones de concesión/revocación,
cambio o retiro de usuario, inactivación y descarga. Comprobar sesión/CSRF reales,
proyecciones y ausencia de efectos en terceros; preservar regresiones de documentos
propios, procesamiento, historial, perfiles y visibilidad.

Con Vitest/Testing Library, cubrir selección, rutas, conflictos, operación incierta,
retirada de datos y descargas. Completar recorridos de desarrollo y preview con
titular, destinatario y tercera cuenta ficticios, dos pestañas, recarga/reingreso,
recreación de servicios y presentación según la spec. Ejecutar controles del README
y registrar evidencia por CA en las futuras tareas. Documentar el módulo y sus
contratos, actualizar navegación, explicaciones documentales y de usuario,
índices, roadmap y changelog; obtener las revisiones exigidas por AGENTS.md.

## 3. Fundamento y estado de preparación

Consultada documentación oficial de Django 5.2 sobre
[restricciones](https://docs.djangoproject.com/en/5.2/ref/models/constraints/),
[transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/),
[bloqueo de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update)
y [FileResponse](https://docs.djangoproject.com/en/5.2/ref/request-response/#fileresponse-objects),
y de DRF sobre [permisos](https://www.django-rest-framework.org/api-guide/permissions/#limitations-of-object-level-permissions)
y [sesión/CSRF](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication).
Se aplican a las versiones fijadas, sin acreditar ejecución de esta integración.

La revisión del principal contrasta responsabilidades, secuencia y mecanismos
con la spec aprobada; no reproduce su catálogo de reglas ni criterios. No quedan
decisiones técnicas relevantes pendientes identificadas. El plan es borrador:
no se crean tareas, código, migraciones ni dependencias y no se ejecutan pruebas
de aplicación. La revisión independiente obligatoria del SDD completo corresponde
cuando existan los tres documentos, antes de autorizar implementación.

Comprobación documental del principal del 2026-11-12: seis Markdown en UTF-8/LF,
285 enlaces locales y 52 anclas válidos; `git diff --check` correcto. Cuerpo
aprobado de spec §§1–9 conservado mediante comparación SHA-256. Solo spec y plan
en la carpeta, sin cambios de código, Compose ni lockfiles. Esta comprobación y
la revisión de redundancia son propias, no una revisión técnica independiente.

## 4. Aprobación del plan y autorización de tareas — 2026-11-12

El usuario aprueba el plan completo y autoriza preparar exclusivamente
[tasks.md](tasks.md), derivado de este plan y de la especificación aprobada, sin
decisiones nuevas ni código. El estado inicial y sus verificaciones en la sección
3 se conservan como antecedentes. El desglose queda en borrador para revisión
técnica independiente del SDD completo y aprobación humana; ninguna de ellas se
atribuye a la aprobación del plan ni autoriza implementar anticipadamente.

## 5. Revisión del diseño SDD completo — 2026-11-12

Se delegó una revisión nueva al agente configurado `technical-reviewer`, con
contexto independiente, para contrastar spec, plan y las sesenta tareas. Leyó
directamente los tres documentos sin seguimiento, AGENTS.md, su definición y
guía, constitución y dependencias pertinentes de código, contratos y muestras de
pruebas de Documentos, Perfiles, Cuentas, Procesamiento, Historial y React.
Base examinada: rama de esta feature, HEAD `7dcdcc7`; sin cambios de código o
Compose respecto de esa base.

Resultado: **sin hallazgos demostrables, bloqueos técnicos identificados ni
decisiones adicionales indispensables**. No encontró decisiones nuevas en el
desglose y consideró razonables granularidad, resultados y dependencias. Confirmó
coherencia de autorización/proyecciones, unicidad, transacciones, orden de bloqueo,
versiones y repetición de operaciones, revalidación final de descarga y manejo
de sesión, incertidumbre y respuestas obsoletas.

Propuso como mejora opcional explicitar en T22/T24 un permiso usado sobre otro
documento de idénticos bytes y un UUID de operación reutilizado para otra acción
o documento. Tratamiento del principal: incorporados esos ejemplos de reglas ya
aprobadas, sin cambiar fuentes, arquitectura, alcance, contratos ni dependencias.
No hubo hallazgos que corregir ni seguimiento obligatorio requerido.

El revisor comprobó por inspección sesenta casillas pendientes con resultados,
143 dependencias anteriores sin ciclos, confluencia de todas las tareas en T60,
matriz de catorce CA sin referencias inexistentes y UTF-8/LF de los tres SDD.
También ejecutó `git diff --check`, aclarando que no examina archivos sin
seguimiento. Los 292 enlaces, 52 anclas y hashes fueron evidencia del principal,
no reproducida íntegramente por el revisor. No ejecutó suites, builds, migraciones,
instalaciones ni servicios, ni modificó archivos. Heredó los permisos de la sesión,
sin sandbox independiente de filesystem de solo lectura.

La revisión no acredita funcionamiento de una implementación todavía inexistente
ni garantiza ausencia de defectos. No aprueba tareas ni autoriza implementar o
cerrar la feature; el desglose queda en borrador para aprobación humana.

## 6. Aprobación de tareas e implementación — 2026-11-12

El usuario indica «feat017 aprobada, marcala e implementala». Quedan aprobadas
las sesenta tareas y autorizado implementar y verificar el SDD completo. La
revisión independiente previa consta en el plan, sección 5. La aprobación final
de la implementación y el cierre siguen pendientes.

## 7. Revisión final y cierre — 2026-11-12

El usuario confirma la revisión, solicita cerrar FEAT-017 y autoriza los commits
y su publicación en GitHub. Feature completada, 60/60 tareas; aprobación final,
evidencia y límites en [tasks.md, sección 16](tasks.md#16-revisión-final-y-cierre-aprobados--2026-11-12).
La integración en `main` y el despliegue conservan su autorización separada.
