# FEAT-025 — Plan técnico de la ventana de Consultas

Estado: Plan técnico aprobado por el usuario.
Fecha de preparación: 2026-12-01.
Base: [Especificación aprobada](spec.md#6-aprobación-de-la-especificación--2026-12-01).
Aprobación: Usuario, 2026-12-01. Véase la sección 6.
Precisiones de revisión incluidas en el [registro de diseño](#7-revisión-técnica-independiente-del-diseño--2026-12-01).

## 1. Persistencia y permisos

Agregar `PersonalAppointment` en Salud con una migración aditiva. Cada anotación
tendrá UUID, titular, título, fecha local, hora local opcional, identificador de
zona IANA, momento límite en UTC, profesional y lugar opcionales, versión y
marca de retiro opcional. PostgreSQL mantiene las referencias, exige una versión
positiva y permite filtrar las próximas por titular e instante límite mediante
un índice para anotaciones vigentes. Dos consultas pueden coincidir en los
mismos datos si el usuario las guarda como operaciones distintas.

El titular se obtiene de la sesión. Toda lectura y escritura exige una cuenta
activa y filtra por titular, incluidos el detalle y los comprobantes de
operación. Usar el control de acceso y las respuestas privadas sin caché de
`AccessView`, validación estricta y CSRF en escrituras. Los permisos del resumen,
los documentos y el personal siguen limitados a sus recursos. La API y los logs
evitan exponer datos clínicos fuera de las vistas privadas que los necesitan.

## 2. Fechas, zona y próxima consulta

- El formulario envía la fecha `YYYY-MM-DD`, la hora `HH:mm` o `null` y la zona
  detectada mediante `Intl.DateTimeFormat().resolvedOptions().timeZone` al crear.
  Muestra la zona junto a los campos. En la edición usa la zona guardada. La UI
  muestra la fecha y hora locales de la respuesta sin convertirlas a la zona del
  navegador. Si la zona del dispositivo falta o el servidor no la reconoce, el
  formulario informa el problema sin sustituirla silenciosamente por UTC.
- El backend valida la zona con `zoneinfo` y calcula el instante de exclusión.
  Con hora, valida la conversión de ida y vuelta entre hora local y UTC. Una
  hora inexistente recibe error de campo. Una hora repetida usa su primera
  ocurrencia y la confirmación indica el desplazamiento. Sin hora, el instante
  de exclusión es el final real de la fecha local, incluso con un cambio de
  reloj cerca de medianoche. Una fecha civil inexistente recibe error de campo.
- Comparar con un único `now` del servidor por lectura o escritura. El conjunto
  de próximas incluye anotaciones propias sin retiro cuyo límite es posterior a
  `now`. Ordenar por instante límite UTC ascendente y UUID como desempate. Una
  consulta sin hora se ordena después de las consultas con hora que ocurren
  durante ese día en la zona guardada de la ficha sin hora. El listado y el
  resumen usan la misma consulta de próximas. El resumen toma las primeras tres
  en una lectura. Su primer elemento alimenta la tarjeta de Inicio.

Referencias consultadas el 2026-12-01. [Zonas horarias en Django 5.2](https://docs.djangoproject.com/en/5.2/topics/i18n/timezones/) · [ZoneInfo en Python 3.13](https://docs.python.org/3.13/library/zoneinfo.html) · [Intl.DateTimeFormat en ECMA-402](https://tc39.es/ecma402/#sec-intl.datetimeformat.prototype.resolvedoptions)

## 3. API, escrituras y recuperación

Montar las vistas de Salud en `/api/appointments/`.

| Ruta relativa | Operación |
| --- | --- |
| `/` | GET lista paginada de próximas consultas. POST anota una con `operation_id`. |
| `/summary/` | GET primeras tres próximas consultas. La lista vacía se devuelve solo si la lectura se completa. |
| `/{id}/` | GET detalle de una próxima consulta propia. POST corrige la anotación con `version` y `operation_id`. |
| `/{id}/withdraw/` | POST retira la anotación de la agenda con `version` y `operation_id`. |
| `/operations/{operation_id}/` | GET devuelve el resultado confirmado al titular, aunque la consulta ya haya pasado o se haya retirado. |

Reutilizar la paginación de Salud, de veinte fichas y con recuento y resultados
en una misma lectura. Limitar título y campos de texto opcionales a 160
caracteres tras recortar espacios. Las anotaciones se tratan como texto plano.
Las respuestas de lista, detalle y resumen incluyen solo los campos necesarios
para sus vistas. El resumen entrega UUID, título, fecha, hora y zona.

Serializar cambios por cuenta con el bloqueo de cuenta activa que usa Historial.
Guardar el cambio y un comprobante `AppointmentOperation` en una sola transacción.
El comprobante se identifica por el par de titular y UUID de operación. Guarda
el UUID de la consulta resultante, su nueva versión y la huella que identifica
la solicitud por acción, UUID del recurso si aplica, versión esperada si aplica
y contenido normalizado. En altas el recurso resultante aún no existe en la
solicitud inicial. En edición y retiro comprobar primero que la consulta de la
ruta pertenece al titular. Comparar luego la huella antes de evaluar vigencia
o versión actuales. La huella idéntica recupera el resultado confirmado, incluso
si esa consulta ya dejó de ser próxima. La reutilización del UUID para una
solicitud distinta es un conflicto.

Una edición o retiro con versión obsoleta, o que llegue cuando la anotación haya
dejado de ser próxima, devuelve conflicto para releer la agenda. El retiro fija
una marca y deja la anotación fuera de agenda e Inicio. Los comprobantes de
operaciones resueltas devuelven un resultado técnico sin copiar el contenido
privado. Después de recuperar una escritura, la UI vuelve a consultar el estado
vigente. Un recurso inexistente o ajeno devuelve el mismo 404. Un error de
servicio conserva su respuesta de error en todas las vistas.

## 4. Interfaz y sincronización

Registrar `/consultas` en la composición autenticada de `App`. Activar el menú,
la tarjeta «Próxima consulta» y el acceso del panel «Próximas consultas». La
pantalla reutiliza los patrones de fichas, navegación y foco de Exámenes y
Medicamentos. Ofrece alta y edición con etiquetas y errores de campo, y un
diálogo de confirmación de retiro que devuelve el foco a un control disponible.

Usar los controles de sesión y transporte de las pantallas privadas actuales.
La UI separa vacío, carga y error. Cancela o ignora lecturas al salir o cambiar
de sesión. Ante una respuesta incierta usa el comprobante con una lectura GET.
Mientras comprueba, conserva en memoria el UUID y los valores enviados, por
encima del montaje de la pantalla y ligados a la cuenta de origen. Una pestaña
oculta o una sesión incierta retira los datos del DOM. Al confirmar de nuevo la
misma cuenta y volver a Consultas, consultar por GET el comprobante antes de
habilitar otro envío. Descartar el estado pendiente al confirmar cierre de
sesión u otra cuenta. Si el comprobante aún no existe, ofrecer volver a comprobar
o reenviar explícitamente con el mismo UUID y los mismos datos. Usar plazos
acotados en escritura, renovación de CSRF y lectura de comprobante, siguiendo
Medicamentos. Al recargar toda la aplicación se vuelve a leer la agenda guardada
y se pierde el estado del envío que solo estaba en memoria.

Tras confirmar un cambio, releer la lista y recuperar una página válida si se
retiró su última ficha. Inicio lee el resumen al volver a la ruta. Tanto la
navegación como la recarga usan datos del servidor y descartan respuestas de una
ubicación o sesión anterior. La hora, la fecha y el contenido de las fichas se
mantienen fuera de las URL y del almacenamiento web persistente.

## 5. Verificación prevista

Ejecutar los controles de backend y frontend del [README](../../../README.md#controles-integrados),
en PostgreSQL aislado con datos ficticios. Verificar la migración aditiva, la
privacidad entre cuentas, los límites de fecha y hora con zonas distintas, el
orden y la paginación, y las escrituras simultáneas o con respuesta perdida.
Comprobar el recorrido en Chromium con teclado en móvil y escritorio, incluida
una edición o retiro que cambia la primera consulta, un cambio de sesión y la
coincidencia entre la agenda y el resumen.

Usar las versiones y servicios fijados en el repositorio. Comprobar que el
backend de Compose dispone de datos IANA para las zonas de prueba.
La revisión independiente de diseño se realiza con especificación, plan y tareas
disponibles, según la [guía de revisión](../../../docs/development/technical-review.md).

## 6. Aprobación del plan y autorización de tareas — 2026-12-01

El usuario respondió «si» a la pregunta «¿Apruebas el plan para que prepare el
desglose de tareas?». Quedó aprobado este plan y autorizada la preparación de
[las tareas](tasks.md). La autorización de ejecución quedó registrada después
en el [documento de tareas](tasks.md#5-aprobación-e-implementación--2026-12-01).

## 7. Revisión técnica independiente del diseño — 2026-12-01

`technical-reviewer` contrastó la especificación, el plan y las 14 tareas con la
constitución y los flujos actuales de Salud, autenticación e Informes, sobre la
rama de FEAT-025 con base `dd7765d`. La revisión se hizo por lectura de documentos
y código. Los controles de aplicación corresponden a la implementación.

| Hallazgo | Severidad | Tratamiento y verificación prevista |
| --- | --- | --- |
| FEAT025-D01. Ordenar por fecha y hora local puede poner una consulta posterior primero en Inicio cuando hay zonas distintas. | Alta | Ordenar por límite UTC y precisar el día de una ficha sin hora en su zona. T05 compara dos zonas que invierten el orden local y comprueba el resumen. |
| FEAT025-D02. Ocultar la pestaña puede desmontar la vista y perder el UUID de una escritura en curso. | Media | Mantener la operación en memoria por cuenta por encima de la ruta. T09 y T11 comprueban el GET al revalidar la misma cuenta y el retiro de datos al cambiar de sesión. |
| FEAT025-D03. Una huella que solo considere el cuerpo puede reutilizar el comprobante para otra consulta o versión. | Media | Incluir acción, recurso, versión esperada y contenido normalizado. T06 verifica repetición exacta y conflictos al cambiar el recurso o la versión. |

El 2026-12-01 el mismo revisor comprobó las correcciones de los tres hallazgos
por lectura y los dio por resueltos en diseño, sin bloqueos técnicos pendientes.
El usuario aprobó las tareas con estas precisiones en la autorización de
implementación.
