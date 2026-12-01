# FEAT-024 — Medicamentos por tratamiento

Especificación inicial aprobada por el usuario el 2026-11-30. Véase la sección 6.
Ajuste de revisión final aprobado el 2026-11-30. Véanse las secciones 7 y 8.
Alcance de eliminación aprobado el 2026-12-01. Véanse las secciones 9 y 10.

## 1. Problema y solicitud

La tarjeta de Medicamentos de Inicio abre «Editar medicamentos», el formulario
que actualiza la respuesta del perfil. Esa respuesta alimenta el dashboard, pero
carece del contexto de Historial. El titular necesita una pantalla como Exámenes
para identificar cada medicamento que registra y el tratamiento para el cual lo
toma.

El usuario confirmó el 2026-11-30 que la pregunta de medicamentos durante la
configuración de la cuenta alimenta el dashboard y que la pantalla Medicamentos
debe seguir el formato de Exámenes. Cada medicamento que aparezca en ella debe
estar asociado a un tratamiento de Historial. La captura ilustra el editor que
se abre actualmente.

## 2. Recorrido aprobado

1. La tarjeta de Medicamentos de Inicio, el menú y la URL directa abren
   `/medicamentos`. El acceso requiere sesión del titular y está disponible
   desde que tiene cuenta.
2. La pantalla usa la estructura visual de Exámenes, con encabezado, enlaces
   de navegación y un listado paginado en fichas. Cada ficha muestra el nombre
   del medicamento y el nombre del tratamiento, con un enlace a su detalle en
   Historial. El recuento de esta pantalla corresponde a los registros vinculados.
3. Para registrar un medicamento, el titular escribe su nombre y elige un
   tratamiento existente de su Historial. Puede editar el nombre o corregir el
   tratamiento de un registro guardado. Si un mismo medicamento se usa para dos
   tratamientos, se puede registrar por separado para cada uno.
4. Si aún no hay medicamentos vinculados, la pantalla ofrece registrar el
   primero. Si aún no hay tratamientos, ofrece ir a Historial a crear uno antes
   de guardar un medicamento.
5. Inicio sigue mostrando la respuesta y el recuento de entradas declaradas en
   la configuración del perfil. La tarjeta identifica esa información como
   declarada. Mi perfil sigue siendo el lugar para editar esa respuesta, que
   conserva sus propias preferencias de visibilidad.

## 3. Reglas aprobadas

- Cada registro guarda un nombre informado por el titular y exactamente un
  tratamiento propio. El tratamiento es obligatorio en el alta y la edición.
  Al renombrarlo en Historial, la ficha muestra su nombre vigente al volver a
  consultar la lista.
- Las respuestas previas del perfil conservan su contenido, estado y visibilidad.
  Para que una de ellas aparezca en Medicamentos, el titular registra el nombre y
  elige explícitamente el tratamiento correspondiente. La edición de una ficha y
  la edición de la respuesta del perfil actúan sobre sus respectivos datos.
- Consultar y modificar registros vinculados corresponde exclusivamente al
  titular. El backend comprueba la titularidad tanto del registro como del
  tratamiento seleccionado. Los permisos sobre documentos y la visibilidad del
  resumen de salud se limitan a los datos que ya cubren.
- La lista distingue carga, vacío y error. La interfaz confirma el guardado
  cuando el servidor lo confirma. Ante un fallo, conserva la última información
  confirmada de la cuenta y permite recuperar el estado antes de reintentar. Un
  cierre de sesión o cambio de cuenta retira los datos privados de la pantalla.

## 4. Criterios de aceptación

| ID | Resultado verificable |
| --- | --- |
| CA-01 | La tarjeta de Inicio, el menú y la URL directa abren Medicamentos con sesión. La lista sigue el patrón de Exámenes, se recorre por teclado en escritorio y móvil, y funciona al recargar y usar Atrás o Adelante. |
| CA-02 | Al registrar un medicamento con un tratamiento propio, la ficha persiste tras recargar. Muestra el nombre del medicamento, el nombre vigente del tratamiento y un enlace que abre su detalle. Editar el nombre o elegir otro tratamiento propio se refleja en la ficha. |
| CA-03 | Cuando faltan tratamientos se ofrece ir a Historial a crear uno. La operación de guardado exige un tratamiento propio; el backend rechaza una selección ausente, inexistente o de otra cuenta. |
| CA-04 | Una cuenta con respuestas anteriores en el perfil conserva sus datos en Inicio y puede corregirlas desde Mi perfil. La lista de Medicamentos solo muestra los registros que el titular vinculó explícitamente. Los cambios en cada recorrido conservan los datos del otro. |
| CA-05 | Con dos cuentas ficticias, cada una puede consultar y editar únicamente sus registros y asociarlos a sus tratamientos. Compartir documentos o habilitar la visibilidad del resumen mantiene el acceso limitado a esos recursos. |
| CA-06 | Una lista vacía, una consulta fallida y un guardado fallido se distinguen en la interfaz. La recuperación de un guardado de resultado incierto evita duplicar el registro y una respuesta tardía queda limitada a su sesión de origen. |

## 5. Fuentes

- La solicitud del 2026-11-30 y la captura adjunta como referencia del estado actual.
- [FEAT-021](../FEAT-021-historial-tratamientos/spec.md) y
  [Historial](../../../docs/modules/history.md), que definen los tratamientos propios.
- [FEAT-022](../FEAT-022-ventana-examenes/spec.md) y
  [Exámenes](../../../docs/modules/exams.md), que aportan el patrón de pantalla.
- [FEAT-023](../FEAT-023-medicamentos-otros-tratamientos/spec.md) y
  [Dashboard](../../../docs/modules/dashboard.md), que documentan la respuesta
  declarada y el acceso actual al editor.
- [Misión](../../constitution/mission.md),
  [arquitectura](../../constitution/architecture.md) y
  [convenciones](../../constitution/conventions.md).

## 6. Aprobación de la especificación — 2026-11-30

El usuario respondió «continua» a la solicitud de aprobar el alcance para
preparar el plan técnico. Se registra la aprobación de esta especificación y la
autorización para preparar el [plan](plan.md).

## 7. Ajuste solicitado en la revisión final — 2026-11-30

Durante la revisión final, el usuario pidió poder registrar medicamentos con
o sin tratamiento y que cada alta se refleje en el contador y en el dashboard.
Las dos capturas identifican el indicador de Medicamentos y la sección
Medicamentos del Resumen de salud.

En la versión entregada, el formulario exige un tratamiento y el contador
de la lista se vuelve a consultar al confirmar un alta. El indicador y el
Resumen de salud de Inicio leen las respuestas del perfil. El ajuste cambia la
obligatoriedad del tratamiento y amplía los datos que muestra Inicio.

### Recorrido y reglas del ajuste

- El formulario ofrece «Sin tratamiento» al registrar o editar. Solo se exige
  el nombre para registrar un medicamento. Se puede vincular, cambiar o quitar
  el tratamiento desde el editor. Una ficha sin vínculo muestra «Sin
  tratamiento». Si se elige uno, debe pertenecer al titular y la ficha enlaza
  a su detalle de Historial.
- El contador de la pantalla Medicamentos cuenta todas sus fichas, incluidas
  las que están sin tratamiento. Cada alta confirmada añade una ficha. Se
  permite el mismo nombre en distintos tratamientos. Dentro de un tratamiento
  y dentro de los registros sin tratamiento, cada nombre equivalente solo se
  registra una vez por titular.
- La tarjeta y el Resumen de salud de Inicio muestran juntos los medicamentos
  declarados en el perfil y los registrados en Medicamentos. El contador de
  Inicio cuenta nombres únicos. Dos nombres se consideran equivalentes cuando
  solo difieren en espacios de los extremos, mayúsculas o representación
  Unicode del mismo texto. Una nueva ficha con un nombre ya mostrado aumenta
  el total de fichas en Medicamentos y se incluye una sola vez en Inicio.
- El Resumen de salud muestra hasta tres nombres, primero los registrados más
  recientemente y luego los declarados sin una ficha equivalente. También
  muestra cuántos nombres adicionales hay. Al volver a Inicio o recargar después
  de confirmar un guardado, la tarjeta y el resumen se actualizan juntos. Si
  la consulta combinada confirma que no hay nombres, Inicio usa el estado de la
  respuesta del perfil. Una consulta fallida se indica como indisponible.
- Las respuestas del cuestionario se editan desde Mi perfil. El resumen
  combinado se muestra al titular en Inicio. Las preferencias de visibilidad
  del perfil siguen aplicándose a las respuestas declaradas. Los registros
  guardados en Medicamentos son privados.

### Criterios de aceptación del ajuste

| ID | Resultado verificable |
| --- | --- |
| CA-A01 | Una cuenta sin tratamientos puede registrar un medicamento y la ficha persiste tras recargar con «Sin tratamiento». El titular puede vincularla luego a un tratamiento propio y quitar el vínculo desde el editor. Un tratamiento ajeno o inexistente se rechaza sin cambiar la ficha. |
| CA-A02 | Registrar un medicamento con o sin tratamiento actualiza el contador de Medicamentos tras confirmar el guardado. Un fallo deja el total confirmado y un reintento de la misma alta produce una sola ficha. |
| CA-A03 | Al volver a Inicio o recargar, la tarjeta y el Resumen de salud muestran la misma combinación de respuestas declaradas y altas confirmadas. Un nombre nuevo aumenta el contador y aparece en el resumen. Un nombre equivalente ya presente cuenta una vez, aunque tenga más de una ficha. |
| CA-A04 | Las cuentas con declaraciones anteriores siguen viéndolas en Inicio. La lista y la edición privadas respetan la titularidad tanto con vínculo como sin él. El perfil visible de otra cuenta mantiene el alcance de las preferencias existentes. |

## 8. Aprobación del ajuste de especificación — 2026-11-30

El usuario respondió «si» a la solicitud de aprobar el alcance del ajuste,
incluido el recuento de nombres únicos en Inicio, y preparar juntos el
[plan del ajuste](plan.md#9-plan-del-ajuste-de-revisión-final--2026-11-30) y
sus [tareas](tasks.md#8-tareas-del-ajuste-de-revisión-final--2026-11-30).

## 9. Eliminación de una ficha de Medicamentos — 2026-12-01

El usuario solicita que el titular pueda borrar un medicamento desde la
pantalla de Medicamentos. Actualmente cada
ficha tiene una acción para editar y el listado incluye fichas con y sin
tratamiento.

### Recorrido y reglas de eliminación

- Cada ficha ofrece «Eliminar medicamento». La confirmación identifica el
  medicamento y, si corresponde, su tratamiento. El titular elige «Eliminar»
  o «Cancelar». Al confirmar, se elimina definitivamente esa ficha y su
  asociación. El tratamiento de Historial y sus demás registros se conservan.
- El contador de Medicamentos se actualiza tras confirmar el borrado. Si la
  página consultada queda vacía, se abre la última página que tenga fichas o se
  muestra la lista vacía cuando era la última ficha.
- Al volver a Inicio, la tarjeta y el Resumen de salud reflejan el borrado. Si
  el nombre sigue en otra ficha o en la respuesta del cuestionario, sigue
  apareciendo una vez en Inicio. La respuesta del cuestionario se edita desde
  Mi perfil.
- El backend autoriza el borrado por ficha y titular. La confirmación se aplica
  a la versión mostrada. Si cambió desde que se abrió la confirmación, se
  consulta la ficha vigente para que el titular pueda decidir de nuevo.
- Un fallo durante el borrado o una respuesta perdida requieren comprobar el resultado
  antes de comunicar el borrado. Repetir la operación de borrado conserva el
  resultado confirmado y un reintento del alta anterior no vuelve a crear la
  ficha. Si se necesita conservar un comprobante técnico para ese reintento,
  debe excluir el nombre del medicamento y los datos del tratamiento.

### Criterios de aceptación

| ID | Resultado verificable |
| --- | --- |
| CA-E01 | El titular puede confirmar o cancelar desde una ficha. Cancelar conserva el registro y el contador. Confirmar elimina solo la ficha seleccionada, tanto si tiene tratamiento como si está sin vínculo. Al recargar se confirma el resultado y el tratamiento propio conserva sus demás registros. |
| CA-E02 | Tras el borrado, la lista actualiza el total y recupera una página disponible si hace falta. En Inicio, un nombre desaparece y se descuenta cuando ya no figura en ninguna ficha ni en el cuestionario. Una coincidencia en alguna de esas fuentes sigue contando una vez. |
| CA-E03 | Otra cuenta no puede eliminar la ficha. Un intento con una versión anterior conserva el registro vigente y exige confirmar de nuevo después de consultarlo. |
| CA-E04 | Una respuesta perdida se comprueba antes de anunciar el resultado. Repetir el borrado conserva el resultado y repetir un alta anterior eliminada no restaura la ficha. Se puede registrar el mismo nombre más adelante como un alta nueva. |

## 10. Aprobación del alcance de eliminación — 2026-12-01

El usuario respondió «si» a la solicitud de aprobar este alcance y preparar
juntos el [plan de eliminación](plan.md#11-plan-de-eliminación--2026-12-01) y
las [tareas](tasks.md#12-tareas-de-eliminación--2026-12-01).
