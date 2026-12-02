# Calendario

En `/calendario`, el titular abre el mes actual, cambia de mes o selecciona
un día. El menú de Inicio ofrece el acceso con sesión activa y perfil
incompleto. Los indicadores «C» y «M» señalan días con consultas y
medicamentos, también mediante etiquetas para lectores de pantalla.

## Consultas

La vista muestra las anotaciones de [Consultas](appointments.md) en su
fecha y hora guardadas, con su zona original. El enlace «Ir a Consultas»
permite agendar, reprogramar y retirar citas. Calendario actualiza esas
anotaciones al volver a la pantalla. Las citas vencidas se muestran como
«Anotación pasada», y las retiradas dejan de aparecer.

## Medicamentos

«Programar medicamento» permite elegir una ficha de [Medicamentos](medications.md)
o crearla ahí mismo. El titular elige un inicio y un término, ambos
inclusive, o la duración «Permanente». Una ficha admite periodos sucesivos.
«Editar periodo» permite corregir sus fechas o indicar su término.

Cada periodo permite programar una toma diaria «Sin hora», una o más
«Horas fijas», o un intervalo «Cada X horas» con hora de inicio. Los
intervalos continúan al pasar de día. El formulario muestra la zona guardada
del periodo. El calendario identifica las horas repetidas con su
desplazamiento UTC cuando coinciden en un mismo día.

«Cambiar horario» aplica las nuevas reglas desde la fecha elegida. Si ese
cambio alcanza una toma guardada, Calendario pide elegir una fecha posterior
a la última marca del tramo. Editar solo las fechas del periodo mantiene
la hora inicial del intervalo.

El estado «Programado» corresponde a días futuros en la zona del periodo.
El titular puede marcar cada toma de hoy o de un día anterior como «Tomado»
y quitar su marca por separado. «Sin registrar» indica que el titular
todavía no guardó esa toma. Si una nueva fecha deja fuera una toma registrada,
se pide corregir primero esa marca.

Al eliminar una ficha en Medicamentos, se retira su programación. Las fechas
marcadas muestran el medicamento, su tratamiento si corresponde, el horario
de cada toma y cuándo se registró. El titular puede corregir una de estas marcas con «Quitar
marca». Registrar de nuevo el mismo nombre crea una ficha con sus propios
periodos y tomas.

Las marcas de la versión anterior conservan su fecha y aparecen como
«Sin hora». Si Calendario estaba abierto antes de actualizar y muestra un
error al cargar el día, recarga la página completa para obtener el nuevo
formulario y los horarios por toma.

## API privada

Las rutas bajo `/api/calendar/` requieren sesión activa y `X-Calendar-Account`
con el identificador de la cuenta revalidada por la interfaz. El servidor
compara este encabezado con la sesión autenticada. Su ausencia o formato
inválido devuelve 400 y una discrepancia devuelve 409 `account_changed`.
Los listados de fichas y tratamientos también lo comprueban si lo reciben.
Las respuestas privadas usan `Cache-Control: no-store`. Los POST requieren CSRF.
La interfaz envía `X-Medlink-Calendar-Contract: 2` para las lecturas y
escrituras del contrato de horarios. Ante una solicitud del contrato anterior
para un periodo configurado, la API devuelve `calendar_refresh_required`.

| Ruta | Operación |
| --- | --- |
| `/month/?month=YYYY-MM` | GET devuelve los días del mes con indicadores. |
| `/day/?date=YYYY-MM-DD&time_zone=…` | GET devuelve las citas, los periodos con sus tomas y la fecha actual en la zona IANA aplicable. |
| `/medication-periods/` | POST programa una ficha mediante `medication_id` o crea una con `new_medication`. Recibe fechas, `time_zone`, `schedule` y `operation_id`. |
| `/medication-periods/{id}/` | POST corrige las fechas con `version` y `operation_id`. |
| `/medication-periods/{id}/schedule/` | POST cambia el horario desde `effective_date` con `schedule`, `version` y `operation_id`. |
| `/medication-periods/{id}/intake/` | POST guarda o quita una marca con `local_date`, `occurrence_key`, `taken`, `time_zone`, `version` y `operation_id`. |
| `/operations/{operation_id}/` | GET recupera un comprobante propio. |

El mes se calcula a partir de los horarios y las tomas persistidas. La
migración aditiva `health.0012_medication_schedules` incorpora horarios y
conserva las marcas y comprobantes de `health.0011_calendar`. Los cambios
se guardan en una transacción bajo el bloqueo del titular. El servidor rechaza
versiones anteriores y un UUID reutilizado con otros datos. Una fecha de toma
es civil y el instante técnico de registro se guarda por separado.

Tras una respuesta incierta, la interfaz intenta comprobar el guardado
antes de ofrecer un reenvío con el mismo UUID. La operación pendiente se
conserva en memoria para su cuenta de origen. La vista se retira al invalidar
la sesión y se vuelven a leer los registros al entrar o recargar.

[Especificación](../../spec/features/FEAT-028-calendario/spec.md) ·
[Plan técnico](../../spec/features/FEAT-028-calendario/plan.md) ·
[Evidencia](../evidence/FEAT-028/README.md).
