# FEAT-024 — Plan técnico de Medicamentos por tratamiento

Plan preparado el 2026-11-30 a partir de la
[especificación aprobada](spec.md#6-aprobación-de-la-especificación--2026-11-30).
Aprobado por el usuario el 2026-11-30. Véase la sección 7.

## 1. Persistencia y titularidad

Añadir `TreatmentMedication` al módulo de Salud mediante una migración
aditiva de `health`. Cada registro tendrá UUID, titular de la sesión,
tratamiento obligatorio (`HistoryTreatment`), nombre visible, clave de nombre,
fecha técnica de creación, versión inicial 1 e identificador y huella de la
operación de alta. Usar claves foráneas a cuenta y tratamiento, con `PROTECT` en
Django y tratamiento no nulo. La migración crea la tabla vacía. Las respuestas
de perfil, el resumen de salud y los documentos conservan sus datos y contratos.

Validar nombres como cadenas de 1 a 100 caracteres tras quitar espacios de
los extremos, con la misma validación de caracteres de control y clave Unicode
que usa Historial. Guardar el texto para mostrarlo y usar la clave normalizada
para hacer único el par tratamiento y nombre equivalente. El mismo nombre se
puede usar en tratamientos distintos. Dos fichas idénticas dentro del mismo
tratamiento se representan con un solo registro. PostgreSQL también limita la
creación a un registro por `(owner, creation_id)` y exige `version >= 1`.

El recorte del nombre se aplica en ambos extremos de la cadena con la propiedad
Unicode `White_Space` y los caracteres U+001C a U+001F, que corresponden a
`str.strip()` en la versión de Python del proyecto. Incluye U+0085 y conserva
U+FEFF. El cliente usa esta regla al preparar y comparar lo enviado, y el
servidor usa el resultado para validar, guardar y calcular la huella. Aplicar
la misma regla al comprobar los nombres recibidos en fichas y opciones,
incluido un nombre compuesto solo por U+FEFF que el servidor ya puede guardar.
La clave Unicode para detectar equivalencias es independiente del nombre visible.

Aplicar un filtro por titular del registro y del tratamiento en lista, detalle
y recuperación. Las escrituras obtienen el titular de la sesión y resuelven el
tratamiento mediante `own_treatments(owner)`, incluso al corregir un vínculo.
Mantener la titularidad del registro fija. Una asociación entre cuentas se
rechaza antes de guardar. La clave foránea refuerza la existencia del tratamiento
y la coincidencia de titulares la garantiza el servicio. Una fila inconsistente
queda fuera de las proyecciones privadas por el doble filtro.

## 2. Escrituras, concurrencia y recuperación

- Reutilizar el bloqueo de cuenta activa de Historial y envolver cada alta y
  edición en `transaction.atomic()`. La validación del tratamiento y del nombre
  por tratamiento se realiza dentro del mismo bloqueo. Mantener las restricciones
  únicas como respaldo de base de datos. Si se traduce una colisión de base a un
  error de campo por nombre repetido, capturarla después del rollback del bloque
  afectado. Otros fallos se mantienen como errores técnicos.
- En el alta, el cliente genera un `operation_id` para el envío y conserva ese
  UUID y el par nombre/tratamiento mientras lo comprueba o reintenta. El servicio
  calcula una huella del nombre recibido tras recortarlo y del UUID canónico del
  tratamiento. Repetir la misma operación y huella devuelve el registro vigente.
  Reusar la clave con otro contenido devuelve un conflicto. Editar el registro
  conserva la huella y el identificador originales del alta.
- La edición envía la versión leída por el titular. Una versión anterior devuelve
  `version_conflict`. Guardar un cambio de nombre o tratamiento incrementa la
  versión. Un envío igual al estado vigente con la misma versión conserva esa
  versión. Así la edición de una pestaña conserva lo confirmado en otra.
- Ante un resultado incierto, consultar por `operation_id` para el alta y por
  `id` para la edición o el conflicto de versión. Si coincide el nombre y
  tratamiento solicitados, mostrar el estado confirmado. Si el alta está
  registrada con otros valores, mostrar la ficha vigente para revisión y dar la
  operación por recuperada. Si una edición recuperada difiere, mostrar la ficha
  vigente y la revisión actual antes de otro envío. Si la búsqueda del alta
  devuelve 404, permitir el reintento explícito con la misma clave y contenido.
  Si la comprobación falla, ofrecer «Comprobar guardado» antes de otro envío del
  formulario. La restricción por nombre y tratamiento también evita duplicados
  idénticos si se recarga la página y se perdió la clave local del envío.

## 3. Contrato privado y paginación

Implementar el servicio y la API en `apps.health` bajo el `include` de Historial.
Reutilizar el manejo de sesión, CSRF, errores y `Cache-Control: no-store` de
Historial y su paginación. Mantener los mensajes visibles en español.

| Ruta bajo `/api/history/` | Métodos y respuesta |
| --- | --- |
| `medications/` | `GET` lista con `count`, `next`, `previous` y `results`. `POST` recibe `name`, `treatment_id` y `operation_id`. Responde 201 en el alta y 200 al repetir la misma operación. |
| `medications/:id/` | `GET` lee una ficha. `POST` recibe `name`, `treatment_id` y `version`, y devuelve la ficha guardada con 200. |
| `medications/creation/:operation_id/` | `GET` recupera la ficha vigente del alta propia con 200. |

Cada ficha proyecta `id`, `name`, `version` y `treatment` como `{id, name}`.
La lista devuelve hasta 20 registros y ordena por fecha de creación descendente,
con UUID descendente para desempatar. Reutilizar `paginated()` y unir el
tratamiento en la consulta de las filas para obtener su nombre vigente y el
recuento en el mismo SELECT, sin lecturas por ficha. La primera página vacía
devuelve 200. Las páginas inválidas o inexistentes devuelven 404 `invalid_page`.

Validar los comandos de forma estricta, incluidos los UUID de entrada como texto,
el nombre, la versión y los campos esperados. Una entrada inválida o un nombre
repetido dentro del tratamiento devuelve 400 `validation_error` con error de
campo. Un tratamiento seleccionado inexistente o ajeno recibe el mismo error en
`treatment_id`. Un ID de ficha u operación mal formado, inexistente o ajeno recibe
404 `not_found`. Una versión obsoleta devuelve 409 `version_conflict` y reutilizar
una clave de alta con otros datos devuelve 409 `operation_conflict`. Mantener
403 `session_required` y `csrf_failed`, y 503 `unavailable` según corresponda.

El selector del formulario consume `GET /api/history/treatments/?page=N` mediante
`readTreatments`. Ese recurso permite recorrer los tratamientos propios y conserva
su contrato. Cada opción del formulario usa el UUID y el nombre del tratamiento.
Ajustar solo la lectura de nombres de tratamientos en el adaptador reutilizado
para que acepte los nombres que valida Historial en el backend. Mantener la
validación actual de los demás campos.

## 4. Pantalla y navegación

- Registrar `/medicamentos` en `App.tsx` dentro de la composición privada. Desde
  `DashboardPage`, apuntar la tarjeta y el menú a la nueva ruta. Mantener en la
  tarjeta el estado y el recuento que calcula `dashboardPresentation` desde la
  respuesta del perfil, identificado como «Entradas declaradas» cuando hay
  recuento. El panel de Resumen de salud y `/perfil/editar/medications` siguen con
  sus recorridos actuales.
- Crear `src/frontend/src/features/medications/` para la pantalla y su adaptador
  HTTP. Reutilizar los estilos de encabezado, fichas y paginación que ya comparten
  Exámenes e Historial. Cada ficha contiene el nombre, el vínculo al tratamiento
  y la acción «Editar medicamento». Reutilizar `collectionPage`, `pageUrl` y
  `useTreatmentCollection` para `?pagina=N`, el estado de carga y el reintento.
  Los enlaces a Historial se construyen con el UUID validado en el adaptador.
- En el formulario, ofrecer nombre y selección obligatoria. Mostrar el
  tratamiento actual al editar. Paginar las opciones conservando la selección
  al cambiar de página. El estado vacío de tratamientos se distingue de un fallo
  de consulta y enlaza a `/historial`. Tras una creación confirmada, ir a la
  primera página y consultar de nuevo. Tras una edición, refrescar la página
  consultada y enfocar su ficha o el encabezado si ya no está en pantalla.
- Reutilizar `privateWrite` para CSRF y comprobar la vigencia de la sesión antes
  de aplicar resultados. Aprovechar la recuperación de `useTreatmentMutation`
  si admite los mensajes y estados del formulario con un ajuste acotado que
  preserve Historial. Bloquear el reenvío mientras hay una escritura o una
  comprobación pendiente. Asociar pantalla y borrador a cuenta y ubicación.
  Cancelar o ignorar respuestas anteriores al cambiar de cuenta o de ruta. Las
  URLs, logs y almacenamiento web quedan libres de nombres y borradores.
- Distinguir consulta, vacío, error, página inválida y guardado pendiente con
  los controles y mensajes del proyecto. Probar el formulario, la selección,
  los enlaces y el foco por teclado, con nombres largos en móvil y escritorio.

## 5. Verificación prevista

| Criterios | Comprobación |
| --- | --- |
| CA-01 | Pruebas de tarjeta, menú, acceso directo, navegación de sesión y páginas. Recorrido integrado con datos ficticios a 360 y 1280 px, recarga, Atrás y teclado. |
| CA-02 y CA-03 | Alta y edición persistentes, mismo nombre en dos tratamientos distintos, nombre repetido dentro del mismo tratamiento, renombre en Historial, enlace al detalle, selector paginado, vacío y validación del tratamiento obligatorio. |
| CA-04 | Regresión de cuestionario, visibilidad, Mi perfil y dashboard, con respuestas anteriores antes y después de la migración y ediciones independientes en ambos recorridos. |
| CA-05 | Pruebas de dos cuentas ficticias, sesiones ausentes, CSRF, lista, acceso directo, selección de tratamiento, recuperación, compartición y proyección visible del perfil. |
| CA-06 | Pruebas de reintento y conflictos concurrentes, pérdidas de respuesta, fallo de confirmación, nombres o respuestas inválidos, navegación y cambio de sesión con solicitudes en curso. |

Ejecutar los controles de backend con el perfil de pruebas aislado de Compose,
incluidos Ruff, comprobación de Django, pytest y validación de migraciones.
Ejecutar `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` y
`pnpm build` con los comandos del [README](../../../README.md#controles-integrados).
Registrar los resultados, la cobertura y las limitaciones al verificar la
implementación. Mantener el stack y las versiones fijadas en el repositorio,
sin dependencias nuevas.

## 6. Referencias técnicas

- [Servicios de Historial](../../../src/backend/apps/health/treatments.py),
  [vistas de tratamientos](../../../src/backend/apps/health/treatment_views.py) y
  [manejo de acceso](../../../src/backend/apps/accounts/views.py).
- [Exámenes](../../../src/frontend/src/features/exams/ExamsPage.tsx),
  [colecciones y mutaciones de Historial](../../../src/frontend/src/features/history/useTreatments.ts)
  y [menú y tarjeta de Inicio](../../../src/frontend/src/features/dashboard/DashboardPage.tsx).
- Documentación oficial comprobada el 2026-11-30 para protección de relaciones,
  transacciones y consistencia del SELECT paginado.
  [`ForeignKey.on_delete` en Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/fields/#django.db.models.ForeignKey.on_delete),
  [transacciones en Django 5.2](https://docs.djangoproject.com/en/5.2/topics/db/transactions/)
  y [Read Committed en PostgreSQL 17](https://www.postgresql.org/docs/17/transaction-iso.html#XACT-READ-COMMITTED).
- Referencias para el recorte de nombres comprobadas el 2026-11-30.
  [`str.isspace()` en Python 3.13](https://docs.python.org/3.13/builtins/stdtypes.html#str.isspace)
  y [propiedades de Unicode 16.0](https://www.unicode.org/Public/16.0.0/ucd/PropList.txt).

## 7. Aprobación del plan — 2026-11-30

El usuario respondió «si» a la solicitud de aprobar este plan para preparar
las [tareas de implementación](tasks.md). Se registra la aprobación del plan
y la autorización para preparar las tareas.

## 8. Revisión independiente de diseño — 2026-11-30

`technical-reviewer` revisó la especificación, el plan y las 16 tareas frente
a la constitución y a la base local `a7d4f20`. Contrastó el alcance de Exámenes,
Historial, perfil y dashboard con la persistencia, permisos, paginación,
concurrencia, recuperación y los seis criterios de aceptación. La revisión se
realizó por lectura de documentos y código. Las pruebas de la aplicación
corresponden a la fase de implementación.

**M-01, severidad media, resuelto en el diseño.** El recorte de nombres en
JavaScript y Python podía hacer que un guardado correcto pareciera discrepante.
El revisor observó además que el mismo recorte en el selector podía invalidar
toda una página por un nombre admitido en Historial. Las secciones 1 y 3 fijan
la misma regla para el envío, la recuperación y la lectura de nombres. Las
tareas T07, T10, T11 y T12 cubren su verificación. T06 incorpora el caso de dos
cuentas con el mismo UUID de alta para probar el aislamiento de la recuperación.

El revisor confirmó la resolución tras revisar los cambios. El informe de
diseño quedó sin hallazgos pendientes. La autorización posterior consta en las
[tareas](tasks.md#5-aprobación-de-tareas-e-implementación--2026-11-30).

## 9. Plan del ajuste de revisión final — 2026-11-30

Preparado junto con las tareas tras la
[aprobación del alcance](spec.md#8-aprobación-del-ajuste-de-especificación--2026-11-30).
Plan aprobado el 2026-11-30 junto con sus tareas.
[Registro de aprobación](tasks.md#9-aprobación-e-implementación-del-ajuste--2026-11-30).
Las secciones 1 a 8 registran el diseño y la revisión de la entrega inicial.

### Persistencia y escrituras

- Crear una migración posterior a `health.0007_treatment_medication`. Hacer
  nullable `TreatmentMedication.treatment`, conservar `PROTECT` para
  tratamientos vinculados y añadir unicidad condicional de `(owner, name_key)`
  donde `treatment_id IS NULL`. Mantener la restricción vigente de
  `(treatment, name_key)` para filas vinculadas. La migración cambia el esquema
  y conserva las fichas, sus vínculos, versiones y huellas existentes.
- En `own_medications`, filtrar primero por dueño del registro y admitir filas
  con tratamiento nulo o perteneciente al mismo titular. Aplicar ese filtro en
  lista, detalle, recuperación y resumen. En las escrituras bajo el bloqueo
  actual de cuenta y transacción, resolver cada UUID mediante
  `own_treatments(owner)`. El caso nulo guarda una ficha sin vínculo. Validar
  la unicidad en el tratamiento de destino o en las fichas sin tratamiento del
  titular. Una reasignación o desvinculación válida incrementa la versión y
  conserva el identificador y la huella del alta.
- Para calcular la huella del alta, mantener la fórmula actual de UUID,
  separador NUL y nombre recortado cuando hay vínculo. Para el caso nulo usar
  prefijo vacío, el mismo separador y nombre. Así se pueden recuperar altas
  anteriores y distinguir una alta sin vínculo de una con vínculo aunque
  utilicen el mismo UUID de operación. Los reintentos y recuperaciones siguen
  las reglas del contrato inicial.

### Contrato de Medicamentos y resumen privado

| Ruta bajo `/api/history/` | Cambio |
| --- | --- |
| `medications/` | `GET` pagina todas las fichas propias y su total. `POST` acepta `treatment_id` UUID, `null` u omitido. La omisión equivale a `null`. |
| `medications/:id/` | `GET` lee la ficha. `POST` recibe `name`, `version` y `treatment_id` explícito. El UUID fija el vínculo y `null` lo quita. |
| `medications/creation/:operation_id/` | `GET` recupera la ficha vigente. El campo `treatment` es `{id, name}` o `null`, igual que en el resto de respuestas con fichas. |
| `medications/summary/` | `GET` privado para Inicio. Devuelve `count`, `names` y `state`. El recurso requiere sesión y usa `Cache-Control: no-store`. |

Los cuerpos con un tratamiento mal formado, inexistente o ajeno reciben los
errores vigentes para `treatment_id`. En edición se exige el campo explícito
para proteger el vínculo previo frente a un cuerpo incompleto. Mantener el
resto de validaciones, errores, paginación y CSRF. Registrar `summary/` antes de
la ruta dinámica por ID. Si la consulta falla, responder un error de API.

La puesta en marcha en desarrollo local aplica primero la migración y activa
juntas las versiones vigentes de la API y el frontend. Una pestaña con la versión
previa necesita recarga para interpretar fichas con `treatment: null`. Verificar
que tras la recarga puede abrir la lista y consultar altas anteriores y nuevas.
Tras guardar una ficha sin tratamiento, volver al esquema anterior exigiría
una decisión sobre esas fichas. La migración se aplica hacia adelante y conserva
los datos. Cualquier reversión después de ese punto requiere definir su tratamiento.

El resumen vive en Salud. Lee por titular las fichas y la sección declarada de
medicamentos, usando el orden de entradas del perfil. Resolver ambos orígenes y
calcular total y muestra dentro de una transacción con el bloqueo de cuenta que
comparten las escrituras de la ficha y de perfil. La consulta usa la clave del
registro y aplica a los nombres declarados la misma equivalencia de
`normalized_name` para hallar coincidencias. Separar la equivalencia de la
validación de alta para admitir declaraciones previas de hasta 200 caracteres.
Mantener cada original en su origen y respetar su ortografía para mostrarlo.

Obtener de PostgreSQL el total de claves distintas de las fichas y las que
coinciden con las declaraciones propias. Seleccionar el registro más reciente
por clave con `DISTINCT ON (name_key)` y desempate `-created_at`, `-id` y ordenar
la muestra final por esa misma recencia. Completar los tres lugares visibles
con nombres declarados que no tengan ficha. El total suma claves de ficha y
claves declaradas sin coincidencia. Proyectar solo las columnas necesarias,
sin recorrer páginas ni devolver todos los nombres al cliente. El trabajo
mantiene acotado el número de consultas y el tamaño de la respuesta.

`count` es el total de nombres únicos. `names` contiene exactamente
`min(count, 3)` nombres en orden de presentación. `state` es `provided` cuando
`count > 0`. En una consulta vacía usa `none`, `unknown` o `unanswered` según
la respuesta del perfil. Ante un perfil inconsistente con estado `provided`
y sin nombres utilizables, usar `unanswered`. Los datos de este recurso son
exclusivos del titular. Los contratos de perfil y su proyección visible siguen
sirviendo las respuestas y preferencias existentes.

### Pantallas y estado del cliente

- El adaptador de Medicamentos acepta `treatment: null` y usa `treatment_id`
  nulo en el selector. «Sin tratamiento» se puede elegir aun si la lectura
  de opciones está pendiente, falla o confirma que Historial está vacío. Si
  falla, mostrar el error y el reintento de opciones. Al editar, precargar el
  vínculo confirmado y conservar la selección al paginar. Una ficha nula
  muestra «Sin tratamiento». Las fichas vinculadas conservan sus enlaces.
- Mantener el total de fichas como `count` de la lista. Volver a consultarlo
  tras el alta confirmada, incluida la vuelta desde una página posterior y el
  flujo de recuperación que confirma un guardado. Una escritura rechazada no
  sustituye el último total confirmado por un incremento especulativo.
- Inicio consulta el resumen al entrar, volver tras guardar y recargar con
  sesión comprobada. Asociar la consulta a cuenta y ubicación y cancelar o
  ignorar respuestas obsoletas. Ante `session_required`, revalidar la sesión
  con el coordinador de acceso. La tarjeta y el Resumen de salud consumen un
  único estado de lectura y muestran carga, datos, vacío o error de forma
  coherente. Un error ofrece reintento del resumen de medicamentos y conserva
  la disponibilidad del resto de Inicio según el flujo de perfil vigente.
  Si falla la carga del perfil general, ambos espacios de Medicamentos se
  mantienen sincronizados con su propia consulta.
- El adaptador del resumen valida `count`, `names` y `state` como conjunto.
  Cada nombre es texto, con el límite de 200 caracteres que admite el perfil.
  Los nombres declarados pueden incluir saltos de línea internos y se leen
  como texto. La validación de alta de fichas se aplica en su propio adaptador.
- La tarjeta indica que el número se refiere a medicamentos. En el Resumen
  de salud, usar `count - names.length` para los nombres adicionales y evitar
  presentarlos como disponibles íntegramente en Mi perfil. Si `state` indica
  una declaración negativa, mostrar 0. Si indica desconocido o pendiente,
  respetar los mensajes vigentes. Datos nuevos confirmados tienen prioridad
  sobre esos estados. No usar datos de sesión incierta ni persistencia web.

### Verificación y referencias

Probar migración desde `0007`, alta sin tratamientos, cambios entre vínculo y
nulo, unicidad bajo concurrencia, recuperación y alta anterior a la migración.
Verificar recuento y muestra con más de veinte fichas, duplicados fuera de la
primera página, Unicode, declaraciones largas, estado vacío y orden estable.
Con dos cuentas ficticias, verificar sesión, CSRF, titularidad y contratos de
visibilidad. Verificar estados de error y lecturas obsoletas en Inicio. Pasar
los [controles integrados](../../../README.md#controles-integrados) y el
recorrido en Chromium en escritorio y móvil. Mantener versiones y dependencias
del repositorio.

- Restricción para un subconjunto de filas y elección estable del registro por
  clave. [Restricciones de Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/constraints/#django.db.models.UniqueConstraint.condition),
  [QuerySet de Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#distinct)
  e [índices parciales de PostgreSQL 17](https://www.postgresql.org/docs/17/indexes-partial.html).

## 10. Revisión independiente del diseño del ajuste — 2026-11-30

`technical-reviewer` contrastó el ajuste aprobado, el plan y las diez tareas
con la constitución y con la entrega inicial en la rama basada en `a7d4f20`.
Revisó titularidad con vínculo y sin él, unicidad, reintentos de altas anteriores,
recuento y orden del resumen, visibilidad, errores y paginación. La revisión
fue por lectura de documentos y código.

- **M-A01, medio, resuelto en el diseño.** El cliente anterior esperaba un
  objeto en `treatment`. El plan fija la actualización coordinada de la API y
  el frontend en desarrollo local y la recarga de pestañas anteriores. TA08
  verifica fichas anteriores y nuevas tras recargar.
- **B-A02, bajo, resuelto en el diseño.** La validación de altas era demasiado
  restrictiva para declaraciones de perfil en el resumen combinado. El plan y
  TA06–TA07 cubren el límite de 200 caracteres y los saltos internos de línea
  del perfil. Se incluyó la revalidación de sesión ante `session_required`.

La revisión quedó sin hallazgos pendientes. Las pruebas del ajuste se
ejecutarán durante la implementación.

## 11. Plan de eliminación — 2026-12-01

Preparado junto con las tareas tras la
[aprobación del alcance](spec.md#10-aprobación-del-alcance-de-eliminación--2026-12-01).
[Aprobado para implementar el 2026-12-01](tasks.md#13-aprobación-de-la-implementación-de-eliminación--2026-12-01).

### Persistencia, permisos y concurrencia

- Crear una migración aditiva posterior a `health.0008` para el comprobante
  de eliminación. Guarda solo el UUID de la ficha eliminada como clave, el
  titular y el UUID original de alta, único por titular. El comprobante carece
  de nombre, vínculo a tratamiento, huella del alta y contenido clínico. Su
  titular se protege con las reglas de claves foráneas de Salud.
- El servicio obtiene el titular de la sesión y reutiliza el bloqueo de
  cuenta activa de Medicamentos dentro de `transaction.atomic()`. Busca la
  ficha con `own_medications` y compara su versión. Si existe y coincide,
  guarda el comprobante y elimina la fila en la misma transacción. El
  vínculo desaparece con la fila. El tratamiento, sus demás fichas, el
  cuestionario y otros antecedentes quedan fuera de la operación. Ante un
  fallo se revierte la transacción completa.
- Para una ficha eliminada por el mismo titular, repetir el comando devuelve
  el resultado confirmado sin escribir otra vez. En estado activo, una
  versión anterior devuelve conflicto y conserva la ficha. Las escrituras de
  alta, edición y borrado se serializan con el mismo bloqueo. El alta busca
  primero si su clave de operación tiene un comprobante del titular y, de ser
  así, devuelve `medication_deleted`. Con otra clave se puede registrar el
  mismo nombre de nuevo, sujeto a la unicidad vigente.
- Tanto la consulta de comprobación de borrado como la recuperación de un
  alta usan una transacción con el bloqueo común de la cuenta activa. Así
  distinguen de forma coherente la ficha propia vigente del comprobante
  propio, incluso cuando otra solicitud borra la ficha. Los recursos
  inexistentes o ajenos conservan una respuesta indistinguible. Mantener
  `no-store` en estos recorridos y evitar guardar datos del formulario en
  URL, historial del navegador o almacenamiento web.

### Contrato de API privada

| Ruta bajo `/api/history/` | Comportamiento |
| --- | --- |
| `medications/:id/deletion/` | `POST` recibe únicamente `version`, con la misma validación estricta de edición. Requiere sesión y CSRF. Devuelve 204 tras eliminar o al repetir un borrado confirmado del titular. |
| `medications/:id/deletion/` | `GET` devuelve 200 `{deleted: true}` si hay comprobante propio. Si la ficha propia sigue vigente, devuelve 200 `{deleted: false, medication: …}` con la proyección de detalle y su versión. |
| `medications/` y `medications/creation/:operation_id/` | El `POST` de alta o el `GET` de recuperación de un alta ya eliminada devuelve 410 `medication_deleted` únicamente al titular de ese comprobante. |

En el nuevo recurso, devolver 409 `version_conflict` ante una edición
posterior a la versión confirmada y 404 `not_found` si el UUID es inválido,
ajeno o inexistente. Mantener los errores de sesión, CSRF, validación y base
de datos de Historial. Las rutas existentes de lista, resumen y detalle
conservan sus contratos. La lectura directa de una ficha eliminada devuelve
404. La consulta de borrado es la confirmación explícita del comprobante.

### Interfaz y recuperación

- Añadir «Eliminar medicamento» junto a «Editar medicamento». La confirmación
  usa el diálogo y las convenciones de foco del proyecto. Muestra el nombre
  de la ficha y su tratamiento cuando tiene vínculo. El foco inicial va a
  «Cancelar». Escape permite cancelar mientras la operación no está en curso.
  Durante el envío y la comprobación, evitar dobles envíos y mantener el
  diálogo asociado a la ficha, versión, cuenta y ubicación vigentes.
- Enviar mediante `privateWrite` y reutilizar el manejo de peticiones
  inciertas de Historial donde resulte compatible. Ante pérdida de respuesta,
  error técnico o conflicto de versión, consultar el nuevo recurso. Solo la
  respuesta 204 o el comprobante `{deleted: true}` confirma el borrado. Si
  la consulta devuelve la ficha vigente, actualizar la confirmación con sus
  datos y exigir otra confirmación explícita. Si falla la comprobación, dejar
  disponible «Comprobar eliminación». Un 404 se informa como recurso no
  disponible, sin atribuir un borrado. Las respuestas tardías de una sesión
  o ubicación anterior se descartan.
- Acotar la espera del envío y de cada comprobación a 15 segundos por
  petición. Al vencer el plazo, cancelar la espera y liberar el diálogo. Si
  venció el envío, comprobar el estado como en cualquier resultado incierto.
  Si venció la lectura, volver a ofrecer «Comprobar eliminación». Cada nuevo
  envío requiere confirmación explícita. La cancelación por cambio de cuenta
  o ubicación descarta la operación del cliente y sus respuestas.
- Si un antiguo formulario de alta recibe `medication_deleted` al enviar o
  recuperar, terminar esa recuperación y explicar que la ficha fue eliminada.
  Volver a crearla requiere iniciar un alta nueva de forma explícita. Evitar
  sustituir el UUID de una operación anterior y reenviarla automáticamente.
- Tras confirmarse el borrado, anunciarlo, cerrar el diálogo y volver a
  consultar el total de la lista. Usar la recuperación de página de Historial
  para volver a la última página disponible si la actual deja de existir.
  La intención de recuperar página y el aviso se mantienen en la misma cuenta
  durante reintentos de una consulta fallida y durante el regreso automático.
  La recuperación concluye cuando se carga una página válida. La navegación
  manual o un cambio de cuenta descartan ese estado. Un fallo al refrescar se
  indica por separado del resultado confirmado del borrado. Dar foco al
  encabezado si desaparece el control de origen. Al cancelar, devolverlo a
  dicho control. Una escritura incierta conserva la última lista confirmada.
- Inicio vuelve a consultar la proyección vigente de nombres únicos. La
  eliminación usa el conjunto actual de fichas para el recuento y el resumen,
  de modo que se mantiene un nombre que siga en otra ficha o en la respuesta
  declarada. La proyección de perfiles ajenos conserva su contrato.

### Verificación y puesta en marcha

Aplicar la migración en un entorno PostgreSQL aislado, con fichas ficticias
anteriores y nuevas, vinculadas y sin vínculo. Comprobar reversión de la
transacción si la eliminación falla y reintentos concurrentes de alta, edición
y borrado. Verificar doble cuenta, CSRF, caducidad de sesión, versiones
obsoletas, pérdida de respuesta y resultado desconocido. No se necesitan
dependencias nuevas. Ejecutar los
[controles integrados](../../../README.md#controles-integrados) y el recorrido
en Chromium a 360 y 1280 px, incluidos cancelación, teclado, última ficha de una
página, nombres equivalentes y actualización de Inicio.

En desarrollo local, comprobar y aplicar la migración aditiva antes de usar
la acción. Los ensayos de borrado usan fichas creadas para la verificación en
un entorno aislado. Revertir más adelante la tabla de comprobantes exigiría
definir cómo se preserva la protección contra reintentos de altas eliminadas.

## 12. Revisión independiente del diseño de eliminación — 2026-12-01

`technical-reviewer` contrastó el alcance, plan y tareas con la constitución
y la implementación disponible en la rama basada en `a7d4f20`. La revisión
fue de lectura. Cubrió titularidad, CSRF, versiones, atomicidad, reintentos,
recuentos, paginación y accesibilidad.

- **M-E01, medio, resuelto en el diseño.** Una lectura de alta podía producir
  un 404 incorrecto si coincidía con un borrado. El plan fija el bloqueo común
  para ficha y comprobante. TE07 exige verificar esa carrera en PostgreSQL.
- **M-E02, medio, resuelto en el diseño.** Un error al recargar la última
  página podía perder la intención de volver a una página disponible. El plan
  mantiene esa intención y el aviso durante el reintento. TE06 cubre 503 e
  `invalid_page` tras borrar.
- **M-E03, medio, resuelto en el diseño.** Una solicitud sin respuesta podía
  bloquear el diálogo. El plan fija un plazo de 15 segundos por petición y
  la comprobación del resultado. TE05 cubre los plazos y el reintento manual.

El revisor confirmó resueltas las tres observaciones. Los controles de código,
la migración y el recorrido en navegador corresponden a la implementación.
