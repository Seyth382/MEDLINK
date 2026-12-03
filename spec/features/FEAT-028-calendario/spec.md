# FEAT-028 — Calendario de consultas y medicamentos

Estado del documento: especificación aprobada por el usuario.
Ajuste de horarios de medicamentos: aprobado por el usuario. Véanse las secciones 9 y 10.
Fecha de preparación: 2026-12-02.
Aprobación: Usuario, 2026-12-02. Véase la sección 8.

## 1. Propósito

El titular necesita ver cuándo tiene consultas anotadas en MEDLINK y llevar un
registro diario de los medicamentos que declara tomar. El 2026-12-02 pidió
habilitar «Calendario» para que cada próxima consulta aparezca allí al guardarla
y para registrar medicamentos permanentes o con fechas de inicio y término.
La captura identifica el acceso «Calendario · Próximamente» del menú.

## 2. Ventana de Calendario

- Con sesión iniciada, el titular puede abrir `/calendario` desde el menú o por
  su URL, también con el perfil incompleto. La vista mensual abre en el día
  actual y permite cambiar de mes, elegir un día y volver a hoy.
- Cada día indica si tiene consultas o medicamentos. Al seleccionarlo se muestran
  las consultas con su horario y los medicamentos diarios con su estado. Los
  controles se pueden recorrer con teclado y usar en móvil. Los indicadores se
  distinguen por texto o etiquetas accesibles además del color.
- La primera versión abarca la agenda personal dentro de MEDLINK y una marca
  diaria por medicamento. El titular registra sus propios datos.

## 3. Consultas

- Las anotaciones personales existentes y las nuevas aparecen en la fecha
  anotada en Consultas. Calendario lee la misma anotación guardada. Al abrir la
  vista, volver a ella o recargar, se reflejan las altas y correcciones, incluido
  un cambio de día u hora. Si el titular retira una cita, deja de aparecer.
- Se conservan la fecha, hora y zona horaria guardadas, aunque el dispositivo
  use otra zona. Las consultas del día se ordenan por la hora anotada y las que
  carecen de hora aparecen al final como «Sin hora».
- Una cita de fecha pasada se puede consultar en Calendario como anotación
  pasada. Su fecha solo acredita lo que se agendó. El alta, la edición y el
  retiro de próximas citas se realizan en Consultas, con acceso desde Calendario.

## 4. Medicamentos

- Desde Calendario el titular puede seleccionar una ficha propia de Medicamentos
  o registrar una nueva que también aparezca en Medicamentos. Elige una fecha
  de inicio y un periodo permanente o con término. Un periodo con término
  requiere una fecha final igual o posterior al inicio. Ambos días se incluyen.
  Un periodo permanente sigue mostrándose cada día hasta que el titular indique
  una fecha de término.
- Solo las fichas que el titular incorpora expresamente al calendario aparecen
  en él. Si el medicamento está vinculado a un tratamiento, se muestra este
  dato para distinguir fichas del mismo nombre. Una misma ficha aparece una sola
  vez por día. Se pueden anotar periodos sucesivos sin fechas superpuestas.
- La lista diaria muestra «Programado» para fechas futuras. Hoy y en fechas
  anteriores muestra «Sin registrar» hasta que el titular marque «Tomado».
  Puede quitar una marca hecha por error. La marca corresponde al día elegido
  y solo se puede guardar desde ese día en adelante, dentro del periodo.
  Las fechas de medicamentos y sus marcas son fechas de calendario. Conservan
  el día guardado cuando cambia la zona del dispositivo.
- El titular puede corregir las fechas de un periodo y dar término a uno
  permanente. Si un cambio deja fuera días marcados, se informa qué debe
  corregir y se conservan las marcas hasta que el titular las quite expresamente.
- Si el titular elimina una ficha desde Medicamentos, se informa en la
  confirmación que cesará su programación. Calendario conserva el nombre con
  las marcas diarias ya guardadas y deja de mostrar días programados o sin
  registrar de esa ficha. El titular puede quitar una marca conservada por
  error. Una ficha que se registre más adelante empieza con sus propios
  periodos y marcas.

## 5. Privacidad y guardado

- Solo el titular puede ver su calendario, gestionar los periodos y registrar
  o corregir sus marcas. El servidor verifica la titularidad de los datos y de
  la ficha al asociarla. Visibilidad del perfil y permisos sobre documentos
  conservan el alcance de sus propios recursos.
- La pantalla distingue carga, un día vacío y fallos de lectura. Ofrece
  reintentar cuando falla la carga. Los cambios se muestran como guardados tras
  la confirmación del servidor. Si se pierde la respuesta, se comprueba el
  resultado antes de ofrecer otro envío. Reenviar una operación no añade
  periodos o marcas duplicados.
- Al cerrar sesión o cambiar de cuenta, se retiran los datos privados de la
  cuenta anterior y se descartan las respuestas de sus solicitudes pendientes.

## 6. Criterios de aceptación

| ID | Resultado verificable |
| --- | --- |
| CA-01 | Con sesión y perfil incompleto, el menú y la URL directa abren Calendario. En móvil y con teclado se puede cambiar de mes, escoger un día y volver a hoy. Un día vacío indica que no tiene entradas. |
| CA-02 | Una consulta ya guardada y otra nueva aparecen una vez cada una en su fecha. Al corregir el día y la hora, la consulta pasa a la nueva fecha y desaparece de la anterior. Al retirarla, desaparece del calendario. |
| CA-03 | Una consulta sin hora aparece al final del día como «Sin hora». Al cambiar de zona se conservan fecha, hora y zona anotadas. Una anotación pasada se ve como tal en Calendario y queda fuera de próximas consultas. |
| CA-04 | Se puede elegir una ficha existente o registrar una nueva que aparece también en Medicamentos. Una ficha sin periodo queda fuera. Un periodo con término aparece en todos los días del intervalo inclusive. Se rechazan el término anterior al inicio y periodos superpuestos de la misma ficha. |
| CA-05 | Un medicamento permanente aparece en los días siguientes desde su inicio. Al darle término desaparece de los días posteriores. Una corrección que dejaría fuera una marca guardada informa el conflicto y conserva el registro. |
| CA-06 | El titular puede marcar como «Tomado» un día vigente de hoy o anterior. La marca persiste al recargar y puede quitarse para volver a «Sin registrar». Los días futuros muestran «Programado». Cada medicamento mantiene una sola marca por día y conserva su fecha al cambiar de zona. |
| CA-07 | Al eliminar una ficha, la confirmación explica el efecto en Calendario. Tras confirmar, se conservan sus marcas con el nombre del medicamento y se retiran las demás apariciones. Registrar otra ficha del mismo nombre crea su propio registro. |
| CA-08 | Dos cuentas ficticias solo pueden leer y modificar sus propios datos. Una cuenta no puede asociar una ficha ajena, incluso si puede ver datos del perfil de su titular. Al cambiar de cuenta, las respuestas pendientes de la anterior no se muestran. |
| CA-09 | Un fallo de lectura ofrece reintentar y se distingue de un día vacío. Si se pierde la respuesta de un alta o una marca, se comprueba el resultado antes de ofrecer un reenvío. Repetir la operación no crea duplicados. |

## 7. Fuentes

- Solicitud y captura del menú del 2026-12-02.
- [Misión](../../constitution/mission.md) y [arquitectura](../../constitution/architecture.md).
- [FEAT-025 — Ventana de Consultas](../FEAT-025-ventana-consultas/spec.md) y [funcionamiento de Consultas](../../../docs/modules/appointments.md).
- [FEAT-024 — Medicamentos por tratamiento](../FEAT-024-medicamentos-por-tratamiento/spec.md) y [funcionamiento de Medicamentos](../../../docs/modules/medications.md).

## 8. Aprobación de la especificación — 2026-12-02

El usuario respondió «si» a la pregunta «¿Te parece bien este alcance, incluida
la opción de marcar cada día como **Tomado**, para que prepare el plan técnico?».
Quedaron aprobados el alcance y la marca diaria, y se autorizó preparar el
[plan técnico](plan.md).

## 9. Ajuste de horarios de medicamentos en revisión final — 2026-12-02

El usuario pidió asignar una hora al periodo de un medicamento y registrar
varias tomas de un mismo día, por ejemplo a las 12:00 y a las 20:00.
La propuesta amplía la marca diaria aprobada en la sección 4 para que el
titular pueda confirmar cada toma por separado.

### Programar las tomas

| Modalidad | Qué elige el titular | Qué muestra Calendario |
| --- | --- | --- |
| Sin horario | Fecha de inicio y duración permanente o con término. | Una toma por día identificada como «Sin hora». |
| Horas fijas | Una o más horas diarias distintas, por ejemplo 12:00 y 20:00. | Las mismas horas en cada día del periodo, en orden cronológico. |
| Cada X horas | Cuántas horas transcurren entre tomas y a qué hora comienza la primera en la fecha de inicio. | Cada toma desde la primera hora indicada. Si el intervalo es de 8 horas y se inicia a las 12:00, las siguientes son a las 20:00 ese día y a las 04:00 del día siguiente. |

- Las tres modalidades se pueden usar en periodos permanentes o con
  término. La fecha de inicio y la fecha de término se incluyen. «Cada
  X horas» requiere un número entero positivo de horas. El indicador mensual
  de medicamentos aparece en los días con al menos una toma programada o
  registrada.
- El formulario muestra la zona horaria usada para programar, inicialmente
  la del dispositivo. El periodo conserva esa zona al viajar. Las horas
  fijas se mantienen en el reloj local de esa zona. Los intervalos cuentan
  horas transcurridas. Si un cambio de reloj repite una hora y dos tomas
  por intervalo coinciden en la hora mostrada, se indica su desplazamiento
  respecto de UTC para distinguirlas. Si la primera hora de un intervalo
  cae en un salto del reloj, se pide elegir una hora disponible. Si se
  repite al comenzar el intervalo, se usa la primera ocurrencia y se muestra
  su desplazamiento al confirmar.
- El titular puede cambiar los horarios desde hoy o desde una fecha
  posterior. El calendario conserva la programación anterior para los días
  previos al cambio. Si ya hay tomas registradas en el tramo que se quiere
  cambiar, se pide elegir una fecha posterior a la última toma registrada.
  Al indicar el término se conservan las tomas ya marcadas y se valida
  que queden dentro de las fechas del periodo.

### Registrar y conservar las tomas

- En el día seleccionado, los horarios se agrupan por medicamento. Cada
  toma tiene su propia marca «Tomado» y se puede corregir por separado.
  Las tomas de hoy y fechas anteriores se pueden marcar según la fecha de
  la zona del periodo. Para los días futuros se muestran los horarios
  programados. La hora visible identifica el horario elegido por el titular.
  El instante en que guardó la marca se conserva por separado.
- Las marcas ya guardadas conservan su fecha y se muestran como «Sin hora».
  Los periodos que ya existen se pueden seguir usando así o editar para
  incorporar horarios. Al eliminar una ficha se retira su programación y
  quedan disponibles todas sus tomas registradas con su fecha, su horario
  cuando exista y su referencia de registro.
- Solo el titular programa y corrige sus propias tomas. Un guardado
  interrumpido se comprueba antes del reenvío y una repetición conserva la
  identidad de la misma toma.

### Criterios de aceptación del ajuste

| ID | Resultado verificable |
| --- | --- |
| CA-H01 | Un medicamento con hora fija a las 12:00 aparece a esa hora cada día del periodo. Otro con dos horas fijas muestra ambas en orden. Una hora repetida se informa en el formulario. |
| CA-H02 | Al programar un intervalo de 8 horas a partir de las 12:00, el primer día muestra 12:00 y 20:00, y el siguiente empieza a las 04:00. Un intervalo que no divide el día en partes iguales mantiene su frecuencia al pasar de fecha y los días sin tomas carecen de indicador. Las apariciones terminan en el último día del periodo. |
| CA-H03 | Marcar como «Tomado» a las 12:00 deja la toma de las 20:00 disponible para su propia confirmación. Se pueden marcar y corregir por separado y las marcas persisten al recargar. Una fecha futura muestra las tomas como programadas. |
| CA-H04 | Cambiar el horario aplica las nuevas horas desde la fecha indicada y conserva las tomas anteriores. Si el cambio afecta una toma ya guardada, se explica qué fecha debe elegir el titular para conservarla. |
| CA-H05 | Con datos guardados en la versión anterior, las marcas aparecen como «Sin hora» y los periodos siguen disponibles. Eliminar una ficha con dos tomas del mismo día conserva ambas con sus horarios, y se puede corregir una de ellas. |
| CA-H06 | Al abrir el calendario en otra zona, la fecha y hora programadas se muestran en la zona guardada. Ante un cambio de reloj, las horas fijas se leen en el reloj local y dos ocurrencias por intervalo con la misma hora visible se distinguen. El inicio de un intervalo valida las horas que no existen y avisa si se usa la primera ocurrencia de una hora repetida. |
| CA-H07 | Una segunda cuenta carece de acceso a las tomas ajenas. Una respuesta de guardado perdida se recupera antes del reenvío y se mantiene una sola marca por ocurrencia. |

## 10. Aprobación del ajuste de horarios — 2026-12-02

El usuario respondió «si» a «¿Apruebas este alcance para que prepare el plan
técnico?». Quedó aprobado el alcance de la sección 9 y se autorizó preparar
el [plan del ajuste](plan.md#8-plan-técnico-del-ajuste-de-horarios).
