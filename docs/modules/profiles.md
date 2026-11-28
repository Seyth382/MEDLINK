# Perfiles, cuestionario y consulta visible

Implementación de [FEAT-005](../../spec/features/FEAT-005-perfil-resumen-inicial/spec.md),
autorizada el 2026-11-02; revisión final y cierre aprobados por el usuario
el 2026-11-03 (sección 15 de tareas).
La evidencia y las limitaciones se mantienen en las
[tareas](../../spec/features/FEAT-005-perfil-resumen-inicial/tasks.md#12-evidencia-de-implementación--2026-11-02).

## Recorrido y datos

[FEAT-014](../../spec/features/FEAT-014-ampliacion-perfil-personal/spec.md) amplía
el módulo con profesión declarada y separa estas vistas protegidas:

| Ruta | Funcionamiento |
|---|---|
| `/perfil` | Mi perfil: consulta todas las respuestas guardadas y sus estados, con edición por sección. No consume el ofrecimiento ni cambia el recorrido. |
| `/perfil/editar/:section` | Edita una sección y vuelve al perfil tras guardar; cancelar o navegar con cambios permite guardar, descartar o seguir editando. Una sección desconocida muestra página no encontrada. |
| `/perfil/configuracion` | Cuestionario opcional de siete pasos y revisión. Retoma después del último paso guardado. Profesión y avatar se editan desde Mi perfil. |

Desde el ajuste visual solicitado el 2026-11-18, Mi perfil se presenta como una
**ficha personal de salud** en una sola hoja: cabecera con avatar, grupo de datos
personales y grupo de antecedentes. Las filas separadas por líneas sustituyen
las tarjetas individuales. Nombre, nacimiento y profesión se leen juntos;
sangre, alergias, condiciones, medicamentos y otros tratamientos forman el segundo grupo. Cada fila
ofrece «Editar» con nombre accesible que identifica el dato.

La cabecera conserva «Cambiar icono»; usuario, visibilidad y vista previa están
en «Opciones del perfil» al pie. El recordatorio del cuestionario aparece allí
cuando corresponde. La composición se adapta a una columna en móvil. Este
ajuste solo afecta la vista general; editores, cuestionario, lectura de datos,
estados, permisos y persistencia conservan su funcionamiento. El motivo gráfico
de portapapeles es un SVG decorativo local; no representa acreditación clínica.

Por solicitud del usuario del mismo día, las secciones con entradas muestran
directamente sus listas, sin el rótulo redundante «Información ingresada».
La revisión del cuestionario comparte esa presentación. Los estados de ausencia,
desconocimiento y declaración negativa siguen siendo explícitos para distinguir
su significado; los datos guardados y la edición no cambian.

Al ingresar, `/inicio` consulta el perfil y coordina el ofrecimiento explícito
por POST. Solo una concesión vigente redirige al cuestionario sustituyendo el
historial. Abrir directamente el cuestionario también registra el ofrecimiento;
consultar la vista general o un editor no lo registra. Omitir, abandonar o completar
conserva la marca y no vuelve a imponer la configuración. Un recorrido completado
permite editar desde Mi perfil. El recordatorio del dashboard depende únicamente
del recorrido, sin exigir profesión ni todos los campos opcionales.

Cada fila se edita por separado. Desde
[FEAT-023](../../spec/features/FEAT-023-medicamentos-otros-tratamientos/spec.md),
Medicamentos y Otros tratamientos tienen dos preguntas consecutivas y editores
en `/perfil/editar/medications` y `/perfil/editar/therapies`. El enlace combinado
anterior vuelve a Mi perfil. Los dos editores guardan su categoría y su revisión.
Desde el cuestionario, el guardado de cada paso también confirma el avance.
Un recorrido anterior con el marcador `treatments` retoma en Grupo sanguíneo.
El perfil completo muestra todas las entradas y el dashboard muestra hasta tres
por lista. Los formularios se reutilizan entre editor y cuestionario.

La profesión es texto opcional, Unicode, de hasta 100 caracteres después de
recortar espacios externos; vacío retira el valor y la ausencia se muestra como
«Sin informar». MEDLINK no acredita credenciales ni concede permisos por ese texto.
Su revisión, operación y fecha se conservan incluso al retirar el valor.

Por solicitud del usuario del 2026-11-17, las tarjetas del perfil y la revisión
del cuestionario ya no muestran la línea repetida «Declarado por ti · Última
actualización…». Se conserva el aviso general de datos declarados y los estados
de las respuestas. Los metadatos siguen guardados y presentes en el contrato
privado, sin mostrarse en cada tarjeta. Este ajuste visual posterior actualiza
la presentación histórica de FEAT-005/014, sin reabrir sus cierres.

`apps.profiles` mantiene datos personales, estado del recorrido y revisiones por
sección. Profesión se guarda en `Profile` y reutiliza `StepRevision`, pero no
pertenece a `STEPS` ni a `last_saved_step`. La migración `profiles.0002` añade el
campo sin reconstruir perfiles ni cambiar marcas, respuestas o revisiones previas.
`apps.health` mantiene sangre, cuatro secciones y filas individuales por
entrada, sin listas clínicas en JSON. Las entradas conservan UUID al corregirse
y tienen orden explícito. La migración `profiles.0006` amplía las restricciones
para guardar revisiones independientes en medicamentos y otros tratamientos.
Cada categoría usa la fecha y procedencia de la revisión conjunta anterior hasta
su primer guardado separado. Las relaciones de titularidad usan `PROTECT`.

Las lecturas de un perfil sin inicializar devuelven ausencia explícita sin crear
filas. Las migraciones iniciales de ambos módulos solo añaden tablas. Los datos
son declarados por el titular; revisión y fecha técnica no acreditan verificación
clínica ni fecha de diagnóstico. Una respuesta ausente nunca implica negativa.

## Avatar privado de la cuenta

[FEAT-020](../../spec/features/FEAT-020-avatar-perfil/spec.md) añade el avatar
elegible a Mi perfil, ahora situado en la cabecera de la ficha. «Cambiar icono» abre `/perfil/editar/avatar`, con vista
previa y radios para Hombre, Mujer, Doctor, Doctora y el icono predeterminado.
Guardar confirma la elección; cancelar o navegar con cambios ofrece guardar,
descartar o seguir editando. La preferencia es visual, sin acreditar profesión,
registrar género o modificar permisos. No se añade un paso al cuestionario.

El catálogo persistido es `default`, `man`, `woman`, `doctor_man`, `doctor_woman`.
`Profile.avatar` empieza en `default`; `profiles.0005` añade el campo y las
restricciones, conservando perfiles/revisiones y sin inicializar cuentas que
carecen de perfil. `StepRevision` mantiene una revisión independiente de avatar;
su guardado no altera ofrecimiento, avance, profesión o salud. Leer sin perfil
devuelve neutro sin escribir. No se admiten archivos, URL ni valores desconocidos.

El editor y el header comparten los SVG locales de `ProfileAvatar`. Inicio usa
el avatar confirmado del snapshot vigente, nunca el borrador. Durante carga o
error el acceso puede conservar la silueta neutra, con el estado de lectura
visible; eso no afirma ausencia de elección guardada. Al regresar al inicio
se reconsulta. El avatar permanece fuera de búsquedas, perfiles ajenos, vistas
previas de salud y Compartición. No se promete sincronización en vivo entre
pestañas; sus escrituras se coordinan por versión y recuperación explícita.

La [evidencia](../evidence/FEAT-020/README.md) documenta pruebas, ensayos aislados
y límites. Revisión final del usuario y cierre pendientes.

## API privada

Todas las rutas requieren sesión. Las escrituras requieren CSRF y JSON; titularidad
proviene exclusivamente de `request.user`. No se aceptan campos adicionales ni
identificadores de titular en el cuerpo. La consulta ajena usa los recursos
limitados de FEAT-016, descritos más abajo.
Las respuestas, incluidos errores del módulo, usan `Cache-Control: no-store`.
Las rutas de esta tabla requieren `X-Medlink-Profile-Contract: 2`. Un valor
distinto o ausente devuelve `profile_refresh_required` (409) con indicación de
recargar, antes de cualquier cambio. El guardado conjunto anterior devuelve el
mismo error.

| Método y ruta | Cuerpo / respuesta |
|---|---|
| `GET /api/profile/` | Snapshot propio, sin escrituras. |
| `POST /api/profile/offer/` | `{operation_id: UUID}` → `{granted: boolean, profile: snapshot}`. Repetir la operación no concede una segunda presentación. |
| `POST /api/profile/steps/{step}/` | `{version: entero, operation_id: UUID, data: datos del paso}` → snapshot confirmado. |
| `POST /api/profile/sections/{section}/` | Usa el mismo cuerpo para `medications` y `therapies`. Devuelve el snapshot sin avanzar el cuestionario. |
| `POST /api/profile/profession/` | `{version: entero, operation_id: UUID, data: {profession: texto}}` → snapshot confirmado, sin modificar el recorrido. |
| `POST /api/profile/avatar/` | `{version: entero real no negativo, operation_id: UUID, data: {avatar: opción}}` → snapshot confirmado. `default` restablece la silueta; no cambia el recorrido. |
| `POST /api/profile/journey/` | `{version: entero, operation_id: UUID, action: "omit" o "complete"}` → snapshot confirmado. |

Pasos en orden `name`, `birth`, `allergies`, `conditions`, `medications`, `therapies`
y `blood`. `last_saved_step` admite además el marcador histórico `treatments`.
El snapshot contiene `initialized`, `offered_at`, `offer_operation_id`, `journey`
y `steps`, además de `profession` y `avatar` paralelos a `steps`. Cada paso y
los bloques de profesión y avatar devuelven `data`, `version`, `operation_id`, `updated_at`
e indicador `source` (`self_declared` o `null`). `journey` devuelve `status`,
`last_saved_step`, `version`, `operation_id` y `action`.

| Paso | `data` editable |
|---|---|
| `name` | `display_name`: texto recortado, vacío para retirar, hasta 80 caracteres. |
| `birth` | `birth_date`: `YYYY-MM-DD` o `null`; fecha válida no futura, referencia UTC del backend. No se calcula edad. |
| `allergies`, `conditions`, `medications`, `therapies` | `state`, `entries` y confirmación opcional `discard_entries`. |
| `blood` | `state`: `unanswered`, `unknown` o `provided`; `value` vacío o uno de los ocho grupos ABO/Rh. |

Las secciones usan `unanswered`, `unknown`, `none` o `provided`. Solo `provided`
contiene entradas (1–20), cada una con `text` recortado (1–200 caracteres) e `id`
para conservar una entrada existente. Las nuevas omiten `id` o envían `null`;
el servidor asigna el UUID. Un identificador de otra sección o cuenta se rechaza.
La lista enviada describe el contenido actual del paso. Cambiar un estado con
entradas guardadas exige `discard_entries: true`; la interfaz pide confirmación.
Sangre no admite `none`; `provided` requiere un grupo, los demás exigen valor vacío.

Errores mantienen `{code, message, errors?}` del acceso: validación 400,
sesión/CSRF 403, `version_conflict` 409 y fallos no confirmados 500/503.
Los errores anidados de validación se presentan en español, sin cuerpos clínicos
en URL o logs. No se registran solicitudes completas ni respuestas médicas.

## Transacciones, concurrencia y recuperación

Cada comando bloquea primero la fila existente de la cuenta con
`select_for_update()` dentro de `transaction.atomic()`. Ese orden coordina también
la inicialización concurrente. Los guardados comprueban la revisión del paso,
nunca una revisión global para preguntas distintas. Cambios de datos, entradas,
revisión y avance confirman o revierten juntos. Las posiciones de entradas tienen
unicidad diferida dentro de la transacción para permitir reordenar conservando UUID.

Profesión compara su revisión y confirma valor y metadatos en la misma transacción,
sin cambiar avance ni ofrecimiento. Su comando tiene las mismas garantías de
idempotencia y recuperación. `/steps/profession/` no es una ruta de guardado válida.
Avatar usa el mismo mecanismo con revisión propia y validación de catálogo
en serializer y servicio; `/steps/avatar/` también es inválida. Restablecer el
icono conserva metadatos de revisión. La etiqueta `self_declared` del transporte
describe una elección propia; no se presenta como procedencia clínica del avatar.

El recorrido tiene su propia versión, modificada también por guardados de pasos.
Omitir/finalizar exige la versión vigente y nunca revierte `completed`. La última
operación por paso se conserva con un digest de su comando normalizado; repetirla
con el mismo contenido y versión original devuelve el estado sin repetir efectos.
Una versión antigua o la reutilización incompatible produce 409. No se mantiene
un historial ilimitado de operaciones ni versiones clínicas.

Después de una respuesta incierta el cliente consulta; compara identificador y
revisión esperados. Si coinciden confirma; si cambió algo conserva el borrador,
bloquea guardar y ofrece recuperar la versión vigente. Si tampoco puede leer,
conserva el bloqueo hasta una consulta explícita. Consultar no reenvía un comando;
reintentar el ofrecimiento tiene una acción separada. Un registro en memoria
por cuenta evita reenviarlo al recuperar foco, visibilidad o historial tras fallar;
la autorización explícita de reintento está vinculada a la misma cuenta. Un resultado tardío no
navega después de cambiar cuenta, ubicación o generación.

## Sesión, borradores y navegación

`useAccess.privateWrite` comparte token CSRF y bloqueo con las operaciones de
acceso. Mientras una escritura o su reconciliación está pendiente, no se permite
otro envío, cierre ni navegación ofrecida por la aplicación. El historial del
navegador puede abandonar la vista: se invalidan efectos y se comprueba la sesión
antes de volver a habilitar operaciones. Un error CSRF renueva protección sin
reenviar automáticamente.

`useProfile` permanece montado junto al coordinador de sesión. Los borradores
viven solo en memoria, asociados a cuenta, ubicación y revisión. Revalidar retira
el DOM privado; el borrador solo vuelve después de comprobar la misma cuenta.
Cambiar cuenta, cerrar sesión o `pagehide` lo destruye. No se usan URL,
`localStorage`, `sessionStorage` ni otra persistencia del navegador para salud.

Los controles de salida con cambios ofrecen guardar, descartar o seguir editando.
El aviso nativo de cierre es complementario. No se promete conservar texto al
cerrar o recargar el documento; la persistencia corresponde a pasos confirmados.
Las pantallas usan encabezados con foco, etiquetas, fieldsets, estados de envío
y errores accesibles. El alcance verificado es macOS con navegador integrado;
Windows y la matriz de navegadores/teléfonos permanecen diferidos.

## Presentación y evidencia de la ampliación

Las tres vistas usan marca, K2D y variables de `shared/visual.css`, con fondo gris,
paneles claros y acciones azules como el dashboard. La vista general presenta
actualmente una ficha continua con datos personales y antecedentes en filas;
el ajuste del 2026-11-18 sustituye la distribución inicial en dos columnas de
FEAT-014. Editores y cuestionario limitan el ancho de lectura.
Etiquetas, foco inicial, mensajes y decisiones se conservan
para teclado. Fallos de lectura se distinguen de ausencia y permiten consultar.
Un rechazo de sesión durante el guardado solicita revalidación y retira la vista.

Verificación de FEAT-014 y limitaciones en sus
[tareas](../../spec/features/FEAT-014-ampliacion-perfil-personal/tasks.md#12-evidencia-de-implementación--2026-11-11)
y [evidencia](../evidence/FEAT-014/README.md). Revisión final y cierre aprobados
por el usuario el 2026-11-11; 44/44 tareas completadas.

## Visibilidad del resumen de salud — FEAT-015

Mi perfil enlaza a `/perfil/visibilidad` y a
`/perfil/visibilidad/vista-previa`. Son vistas del titular con sesión, separadas
del cuestionario y de los editores. FEAT-016 habilita la consulta ajena cuando
la cuenta tiene un usuario vigente.
Se configuran alergias, condiciones, medicamentos, otros tratamientos y sangre por
separado. Las cinco comienzan visibles en cuentas nuevas y existentes por la
decisión de producto aprobada; la pantalla lo explica sin atribuir consentimiento.
Una sección visible incluye su estado y todas sus entradas actuales guardadas.
Ocultar conserva el contenido privado en Mi perfil y dashboard. Editar salud
mantiene la elección y actualiza la proyección sin otra publicación.

| Recurso | Contrato |
|---|---|
| GET `/api/profile/visibility/` | `initialized`, `data` con los cinco booleanos, `version`, `operation_id`, `updated_at`. Sin fila: todas visibles, versión 0, operación y fecha nulas; consultar no inicializa. |
| POST `/api/profile/visibility/` | `version`, UUID `operation_id`, `data` con exactamente cinco booleanos obligatorios. Devuelve la configuración confirmada. Rechaza campos adicionales y valores coercibles como `0` o `"true"`. |
| GET `/api/profile/visibility/preview/` | `{sections: {...}}` con solo secciones visibles. Cada una tiene `state`, `entries` de textos o `value` de sangre, `source` y `updated_at`. No hay IDs de entradas, versiones, operaciones, datos personales ni información documental. Todas ocultas: `sections: {}`. |

Los tres recursos toman la identidad de la sesión, mantienen `no-store` y no
admiten seleccionar otro titular. POST exige CSRF y utiliza el contrato de errores
existente, incluido `version_conflict` (409). Un parámetro de consulta no cambia
la identidad; los identificadores extra en el cuerpo se rechazan.

`HealthSummaryVisibility` en `apps.health` tiene una relación única protegida
con la cuenta. La migración aditiva no reescribe antecedentes. Guardar bloquea
primero la cuenta dentro de una transacción y confirma conjunto/revisión de forma
atómica. Repetir la última operación con igual contenido y versión original
devuelve lo guardado; otra reutilización o versión obsoleta produce conflicto.
La vista previa bloquea esa misma cuenta antes de leer preferencias, salud y
`StepRevision`. Para medicamentos y otros tratamientos usa la procedencia y
fecha de su revisión propia. Antes del primer guardado de cada categoría toma
esos metadatos de la revisión anterior `treatments`, si existe.

`useVisibility` permanece junto al acceso. Solo lee configuración o proyección
en las rutas correspondientes; mantiene borradores e intentos en memoria y usa
`privateWrite`. Un guardado incierto consulta versión, operación y selección;
si esa consulta falla, conserva el bloqueo hasta recuperación explícita. No
reenvía POST ni ejecuta destinos antiguos. Los conflictos exigen recuperar el
estado vigente. La proyección no se reconstruye desde el snapshot privado ni
el borrador de controles. Cancelar restablece la selección guardada; salir con
cambios ofrece guardar, descartar o continuar. Sesión/ubicación/generación
descartan respuestas tardías y `pagehide` destruye borradores.

Pruebas, recorridos reales, simulaciones y límites se registran en las
[tareas](../../spec/features/FEAT-015-visibilidad-resumen-salud/tasks.md#12-implementación-y-evidencia--2026-11-11)
y la [evidencia](../evidence/FEAT-015/README.md). FEAT-015 cerrada con
aprobación final del usuario el 2026-11-12.

## Usuarios y consulta entre cuentas — FEAT-016

Mi perfil enlaza a `/perfil/usuario`. Una cuenta nueva o existente comienza sin
usuario; puede buscar otras cuentas, usar sus recursos privados y responder o
no al cuestionario. La elección es explícita e independiente del registro y del
ingreso por correo. La pantalla explica antes de guardar que un usuario vigente
hace consultables el nombre para mostrar, profesión declarada y salud visible;
ofrece acceso a los cinco controles, sin restablecerlos.

`ProfileUsername` conserva cada nombre canónico de 3–30 caracteres a–z, dígitos o
guion bajo, su titular protegido y si está vigente. PostgreSQL exige formato,
unicidad global y un máximo de uno vigente por titular. Cambiar o retirar conserva
las filas como reservas propias durante el MVP; restaurar vuelve vigente una de
ellas. Las reservas no se listan, no se reasignan y sus enlaces no redirigen.
`UsernameRevision` registra versión, última operación, digest y fecha de forma
independiente de perfil, cuestionario y salud.

`Profile.search_name` deriva del nombre original mediante `casefold`, NFD y
retiro de marcas Unicode no espaciadoras, recortando espacios externos. Una
única rutina normaliza consulta y copia; guardar nombre actualiza ambas en la
misma transacción, incluido vacío. `profiles.0003` añade esquema; `0004` completa
únicamente la copia en perfiles existentes sin asignar usuarios ni cambiar
respuestas o revisiones. Las lecturas sin registro devuelven ausencia y versión
cero sin crear filas.

| Método y recurso | Contrato |
|---|---|
| `GET /api/profile/username/` | Propio: `{username: texto o null, version, operation_id, updated_at}`; versión cero y nulos sin registro. |
| `POST /api/profile/username/` | `{username: texto o null, version: entero, operation_id: UUID}`; texto elige, cambia o restaura, null retira; devuelve el estado propio confirmado. `@` no se guarda. |
| `POST /api/profiles/search/` | `{mode: "username", "name" o "username_partial", criterion: texto, page: entero positivo}`; página opcional inicialmente 1. Respuesta `{count, page, previous_page, next_page, results}`. |
| `GET /api/profiles/by-username/{username}/` | Identidad permitida y `{sections}` según visibilidad actual; no usa el snapshot privado. |

Todos requieren sesión; los POST también CSRF y JSON estricto. Se conserva
`no-store` incluso en errores. El servidor obtiene al titular del comando desde
la sesión, bloquea primero su cuenta y confirma vigente, reservas y revisión en
una sola transacción. La repetición idéntica de la última operación devuelve lo
guardado; versión antigua u operación incompatible devuelve `409 version_conflict`.
Una colisión o reserva ajena devuelve `409 username_unavailable` sin identidad;
se captura la colisión después de revertir el bloque atómico afectado.

La búsqueda por usuario admite @ y mayúsculas con coincidencia exacta; la de
nombre acepta subcadena literal de hasta 80 caracteres sin distinguir tildes o
mayúsculas, incluidos Unicode compuesto/descompuesto. `%` y `_` no son comodines.
No hay directorio por consulta vacía ni filtros por profesión, correo o salud.
El ORM filtra actividad y usuario vigente antes de contar y paginar, ordena por
usuario canónico y devuelve hasta veinte resultados, sin cargar un directorio en
Python. Los controles usan números de página; criterio y salud no van en URL.
Conteo y página se consultan separadamente: un cambio entre ambas lecturas puede
acortar una página; el cliente admite ese resultado sin inventar candidatos.

Cada candidato contiene exclusivamente `username`, `display_name` y `profession`.
El detalle agrega la proyección compartida `visible_health_projection`, también
usada por la vista previa propia. Resuelve usuario, bloquea la cuenta destino y
revalida actividad y vigencia antes de construir identidad y salud coherentes.
Inexistente, inactivo, retirado o sustituido devuelve el mismo `404 not_found`.
Las secciones ocultas se omiten con todos sus metadatos; las visibles conservan
estado, orden, todas las entradas, procedencia y fecha técnica. Todas ocultas
no significa carecer de antecedentes. No hay acceso a correo, nacimiento,
reservas, documentos, historial privado, edición o aportes ajenos.

En React, `useUsername` coordina comandos propios con `privateWrite` y lectura
para reconciliar versión, operación y usuario. Una respuesta incierta no se
reenvía; si falla la lectura conserva el bloqueo hasta consultar estado guardado.
Conflicto requiere recuperar explícitamente y cancela destinos antiguos. Salir
con cambios ofrece guardar, descartar o continuar; cancelar no escribe.
`useDiscovery` separa búsqueda y detalle de los coordinadores privados; valida
contratos y descarta respuestas de otra sesión, ubicación o generación.
`pagehide` destruye borradores y búsqueda; sesión incierta retira el contenido.
Criterio/página solo viven en memoria de la cuenta durante búsqueda y detalle;
volver reconsulta, recargar búsqueda empieza vacío. `VisibleHealth` comparte la
presentación de salud permitida con la vista previa, sin reconstruir ocultos.

Las pruebas, recorrido aislado y capturas están en la
[evidencia de FEAT-016](../evidence/FEAT-016/README.md) y sus
[tareas](../../spec/features/FEAT-016-busqueda-perfiles/tasks.md).
Revisión final y cierre de FEAT-016 aprobados por el usuario el 2026-11-12;
50/50 tareas completadas.

## Búsqueda parcial desde el header — FEAT-019

El modo `username_partial` busca fragmentos literales de 2–30 caracteres ASCII
del usuario vigente, sin distinguir mayúsculas y admitiendo un `@` inicial.
No recorta espacios ni acepta comodines. El guion bajo se compara literalmente;
no busca nombres para mostrar, profesiones o reservas. El servidor exige cuenta
activa y usuario vigente antes de contar/ordenar/paginar, con el mismo contrato
de identidad limitada. `canonical_username` conserva el mínimo de tres caracteres
del usuario completo y los modos `username` y `name` mantienen sus reglas.

El dashboard usa un campo único con consulta automática y desplegable; seleccionar
abre el detalle existente con revalidación. La [navegación](../development/frontend-navigation.md)
describe el canal `privateQuery`, cancelación y memoria temporal de retorno.
La búsqueda separada `/perfiles` conserva selector y envío explícito. La
[evidencia](../evidence/FEAT-019/README.md) identifica los escenarios comprobados.

## Relación con compartición documental — FEAT-017

Cambiar o retirar usuario conserva los permisos ya concedidos sobre documentos.
Retirar sigue impidiendo búsqueda y consulta del perfil ajeno; la revocación
documental se realiza por separado desde cada documento. `sharing_identity` y
`sharing_reference` resuelven únicamente la identidad permitida y su cuenta para
los casos de uso de Compartición, sin ampliar los contratos de búsqueda o perfil.
La concesión bloquea las cuentas en el mismo orden y revalida usuarios antes de
guardar. Las referencias históricas no enlazan perfiles retirados. Véase
[Compartición](sharing.md).
