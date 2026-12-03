# Medicamentos por tratamiento

En `/medicamentos`, el titular registra un medicamento con un nombre y elige
un tratamiento propio o «Sin tratamiento». Inicio y el menú abren este listado,
que usa el formato de [Exámenes](exams.md). Las fichas vinculadas enlazan a
[Historial](history.md). Desde el editor se puede corregir el nombre, agregar
un vínculo, cambiarlo o quitarlo. La lista y el selector paginan de veinte en
veinte. El total de la lista incluye todas las fichas del titular.

Cada ficha ofrece «Eliminar medicamento». El cuadro de confirmación muestra
el nombre y el tratamiento cuando existe. Al confirmar, la ficha se retira,
el listado actualiza su total y vuelve a una página disponible si la actual
quedó vacía. Si se interrumpe la conexión, «Comprobar eliminación» permite
consultar el resultado. Si la ficha sigue vigente, se muestran sus datos
actuales y se pide confirmar de nuevo.

Desde [Calendario](calendar.md), una ficha propia puede recibir periodos y
marcas diarias. Al eliminarla se retira su programación y quedan disponibles
las tomas registradas. La confirmación explica ese efecto.

Inicio combina los nombres declarados en el cuestionario y los registrados
en Medicamentos. El contador usa nombres únicos y el Resumen de salud muestra
hasta tres, con prioridad para las fichas más recientes. Al volver a Inicio
después de eliminar una ficha, el nombre sigue contando si también está en el
cuestionario o en otra ficha. Las respuestas del cuestionario se editan desde
Mi perfil. Su visibilidad se aplica al perfil que consultan otras cuentas. La
consulta combinada es privada del titular.

## Contrato privado

| Ruta bajo `/api/history/` | Operación |
| --- | --- |
| `medications/` | GET lista propia por fecha técnica de alta descendente. POST registra con `name`, `operation_id` y `treatment_id` opcional. |
| `medications/:id/` | GET lee una ficha propia. POST edita con `name`, `treatment_id` y `version`. Enviar `null` para quitar el vínculo. |
| `medications/creation/:operation_id/` | GET recupera el estado vigente de un alta propia. GET de recuperación y POST que repite un alta eliminada devuelven 410 `medication_deleted` al titular. |
| `medications/:id/deletion/` | POST con `version` elimina la ficha propia y devuelve 204. GET devuelve `{deleted: true}` tras un borrado confirmado o `{deleted: false, medication: …}` para una ficha vigente. Un recurso ajeno o inexistente devuelve 404. |
| `medications/summary/` | GET devuelve `count`, hasta tres `names` y `state` para la tarjeta y el Resumen de salud de Inicio. |

La ficha devuelve `id`, `name`, `version` y `treatment` como `null` o como un
objeto con `id` y `name`. La API comprueba la titularidad de la ficha y del
tratamiento cuando hay vínculo. Las escrituras requieren CSRF.
Los permisos de compartición y de resumen de salud se aplican a los recursos
que ya cubren. Las respuestas privadas usan `Cache-Control: no-store`.

Un nombre equivalente puede registrarse en más de un tratamiento, con una
ficha por tratamiento y una ficha sin vínculo por titular. Repetir un alta con los mismos datos
devuelve la ficha vigente. Reusar su clave con otros datos o editar desde una
versión anterior devuelve un conflicto. Si se pierde la respuesta, la interfaz
comprueba lo guardado y permite recuperar la operación antes de otro envío.

La migración `health.0007_treatment_medication` creó el registro de fichas y
`health.0008_optional_medication_treatment` hizo opcional el vínculo y añadió
unicidad para fichas sin tratamiento. Para leer las fichas nuevas, recargar
las pestañas abiertas con el frontend anterior.
[Plan del ajuste](../../spec/features/FEAT-024-medicamentos-por-tratamiento/plan.md#9-plan-del-ajuste-de-revisión-final--2026-11-30).

La migración aditiva `health.0009_medication_deletion` incorpora el comprobante
de borrado. Guarda la referencia al titular y los identificadores de ficha
y de alta. Se crea en la misma transacción que retira la ficha. Permite
confirmar un borrado repetido e impide que la ficha reaparezca al repetir el
alta original. Una nueva operación puede registrar el mismo nombre.
[Plan de eliminación](../../spec/features/FEAT-024-medicamentos-por-tratamiento/plan.md#11-plan-de-eliminación--2026-12-01).
