# Perfil personal y cuestionario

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
| `/perfil` | Mi perfil: consulta todas las respuestas guardadas, estados, procedencia y fechas, con edición por sección. No consume el ofrecimiento ni cambia el recorrido. |
| `/perfil/editar/:section` | Edita una sección y vuelve al perfil tras guardar; cancelar o navegar con cambios permite guardar, descartar o seguir editando. Una sección desconocida muestra página no encontrada. |
| `/perfil/configuracion` | Cuestionario opcional de seis pasos y revisión; retoma después del último paso guardado. Profesión queda fuera de esta secuencia. |

Al ingresar, `/inicio` consulta el perfil y coordina el ofrecimiento explícito
por POST. Solo una concesión vigente redirige al cuestionario sustituyendo el
historial. Abrir directamente el cuestionario también registra el ofrecimiento;
consultar la vista general o un editor no lo registra. Omitir, abandonar o completar
conserva la marca y no vuelve a imponer la configuración. Un recorrido completado
permite editar desde Mi perfil. El recordatorio del dashboard depende únicamente
del recorrido, sin exigir profesión ni todos los campos opcionales.

Nombre, nacimiento, alergias, condiciones, sangre y profesión se editan por
separado. Medicamentos y otras terapias conservan respuestas independientes y
su guardado conjunto. El perfil completo muestra todas las entradas; solo el
dashboard limita sus listas a tres. Los formularios se reutilizan entre editor
y cuestionario. Saltar no guarda; finalizar admite datos ausentes. El cálculo
de edad permanece fuera del alcance.

La profesión es texto opcional, Unicode, de hasta 100 caracteres después de
recortar espacios externos; vacío retira el valor y la ausencia se muestra como
«Sin informar». MEDLINK no acredita credenciales ni concede permisos por ese texto.
Su revisión, operación y fecha se conservan incluso al retirar el valor.

`apps.profiles` mantiene datos personales, estado del recorrido y revisiones por
sección. Profesión se guarda en `Profile` y reutiliza `StepRevision`, pero no
pertenece a `STEPS` ni a `last_saved_step`. La migración `profiles.0002` añade el
campo sin reconstruir perfiles ni cambiar marcas, respuestas o revisiones previas.
`apps.health` mantiene sangre, cuatro secciones y filas individuales por
entrada, sin listas clínicas en JSON. Las entradas conservan UUID al corregirse
y tienen orden explícito. Medicamentos y terapias son independientes y se guardan
juntos bajo una revisión. Las relaciones de titularidad usan `PROTECT`; no se
expone una operación de eliminación de cuentas o de historia clínica.

Las lecturas de un perfil sin inicializar devuelven ausencia explícita sin crear
filas. Las migraciones iniciales de ambos módulos solo añaden tablas. Los datos
son declarados por el titular; revisión y fecha técnica no acreditan verificación
clínica ni fecha de diagnóstico. Una respuesta ausente nunca implica negativa.

## API privada

Todas las rutas requieren sesión. Las escrituras requieren CSRF y JSON; titularidad
proviene exclusivamente de `request.user`. No se aceptan campos adicionales ni
identificadores de titular en el cuerpo. No hay detalle de perfiles ajenos.
Las respuestas, incluidos errores del módulo, usan `Cache-Control: no-store`.

| Método y ruta | Cuerpo / respuesta |
|---|---|
| `GET /api/profile/` | Snapshot propio, sin escrituras. |
| `POST /api/profile/offer/` | `{operation_id: UUID}` → `{granted: boolean, profile: snapshot}`. Repetir la operación no concede una segunda presentación. |
| `POST /api/profile/steps/{step}/` | `{version: entero, operation_id: UUID, data: datos del paso}` → snapshot confirmado. |
| `POST /api/profile/profession/` | `{version: entero, operation_id: UUID, data: {profession: texto}}` → snapshot confirmado, sin modificar el recorrido. |
| `POST /api/profile/journey/` | `{version: entero, operation_id: UUID, action: "omit" o "complete"}` → snapshot confirmado. |

Pasos: `name`, `birth`, `allergies`, `conditions`, `treatments`, `blood`.
El snapshot contiene `initialized`, `offered_at`, `offer_operation_id`, `journey`
y `steps`, además de `profession` paralelo a `steps`. El bloque de profesión y
cada paso devuelven `data`, `version`, `operation_id`, `updated_at`
e indicador `source` (`self_declared` o `null`). `journey` devuelve `status`,
`last_saved_step`, `version`, `operation_id` y `action`.

| Paso | `data` editable |
|---|---|
| `name` | `display_name`: texto recortado, vacío para retirar, hasta 80 caracteres. |
| `birth` | `birth_date`: `YYYY-MM-DD` o `null`; fecha válida no futura, referencia UTC del backend. No se calcula edad. |
| `allergies`, `conditions` | `state`, `entries` y confirmación opcional `discard_entries`. |
| `treatments` | Objetos `medications` y `therapies`, cada uno con el contrato de sección. |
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
paneles claros y acciones azules como el dashboard. La vista general distribuye
secciones en dos columnas y en una a 360 px; editores y cuestionario limitan el
ancho de lectura. Etiquetas, foco inicial, mensajes y decisiones se conservan
para teclado. Fallos de lectura se distinguen de ausencia y permiten consultar.
Un rechazo de sesión durante el guardado solicita revalidación y retira la vista.

Verificación de FEAT-014 y limitaciones en sus
[tareas](../../spec/features/FEAT-014-ampliacion-perfil-personal/tasks.md#12-evidencia-de-implementación--2026-11-11)
y [evidencia](../evidence/FEAT-014/README.md). Revisión final y cierre aprobados
por el usuario el 2026-11-11; 44/44 tareas completadas.
