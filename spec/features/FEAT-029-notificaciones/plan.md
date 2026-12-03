# FEAT-029 — Plan técnico de Notificaciones

Estado del documento: plan técnico aprobado por el usuario.
Fecha de preparación: 2026-12-03.
Base: [Especificación aprobada](spec.md#7-aprobación-de-la-especificación).
Aprobación: Usuario, 2026-12-03. Véase la sección 5.

## 1. Consulta privada de avisos

- Incorporar en Salud `GET /api/notifications/?time_zone=…` como una lectura
  de las anotaciones y tomas guardadas. Usar el reloj UTC del servidor una vez
  por lectura. La ruta se apoya en los modelos existentes y el stack fijado en
  los manifiestos. La proyección se calcula bajo demanda, sin tablas, tareas
  programadas en el servidor ni dependencias adicionales.
- Aplicar los controles de sesión y `Cache-Control: no-store` de `AccessView`,
  incluidos los errores. Comprobar un encabezado obligatorio
  `X-Notifications-Account` contra `request.user.pk`. Reutilizar la validación
  de coincidencia de cuenta de Calendario, conservando su encabezado y
  contrato público. El origen de todas las consultas es `request.user`. Una
  discrepancia devuelve `409 account_changed`; un encabezado inválido o
  parámetros inválidos, repetidos o desconocidos devuelven 400. Validar la
  zona con el mismo validador IANA de Calendario. [Control de cuenta de Calendario](../../../src/backend/apps/health/calendar_access.py).
- Devolver `appointments`, `medications` y `refresh_after_ms`, una demora
  positiva hasta la próxima lectura. Cada consulta incluye `id`, `title`,
  `local_date`, `local_time` anulable y `time_zone`. Cada toma incluye
  `period_id`, `occurrence_key`, `name`, `treatment_name` anulable, `local_date`,
  `local_time` anulable, `time_zone` efectiva y `utc_offset_seconds` anulable.
  Usar fechas `YYYY-MM-DD` y horas `HH:MM`. Ordenar las consultas por el límite
  UTC de vigencia y su identificador, y las tomas por activación UTC con
  desempate estable por fecha, periodo y ocurrencia.

## 2. Proyección de consultas y tomas

- Leer `own_appointments` con `upcoming_until > now` y acotar las candidatas
  a las fechas civiles cercanas que puedan entrar en la ventana en alguna
  zona IANA. Aplicar a cada cita su propio inicio local dos fechas antes y el
  `upcoming_until` guardado. Si la zona omite el comienzo de la ventana, abrirla
  en el primer instante real que lo alcanza o lo cruza. Una vez abierta se
  mantiene hasta el vencimiento, incluso si el reloj repite una hora. Usar el
  mismo límite que Consultas para el caso «Sin hora». [Fechas de Consultas](../../../src/backend/apps/health/appointment_dates.py).
- Cargar en una sola consulta acotada los periodos vigentes o candidatos en
  torno a la fecha UTC, sus fichas y los horarios y marcas de los días cercanos.
  Reusar `range_periods` y la proyección `daily_medication` de Calendario. La
  selección incluye las fechas locales que pueden ser hoy o empezar antes de
  la próxima lectura en cualquiera de las zonas aplicables. Excluir periodos
  archivados y, para cada periodo, comprobar sus fechas inclusivas contra hoy
  en su zona guardada. Usar la zona del dispositivo para los periodos
  anteriores que carezcan de zona. Mantener la lectura conjunta de horario,
  marcas y ficha para que un cambio concurrente se refleje de forma coherente
  en cada proyección. [Servicio de Calendario](../../../src/backend/apps/health/calendar_service.py) · [Django 5.2, `ArraySubquery`](https://docs.djangoproject.com/en/5.2/ref/contrib/postgres/expressions/#arraysubquery-expressions).
- Presentar las tomas sin registrar de hoy cuya activación ya pasó o coincide
  con el reloj del servidor. Conservar la identidad por periodo, fecha y clave
  de ocurrencia. Para un intervalo, usar el instante UTC y el desplazamiento
  de la ocurrencia de Calendario. Para una hora fija, comprobar las posibles
  conversiones de la hora guardada a UTC y elegir la primera coincidencia.
  Si la hora cae en un salto, localizar la transición y comprobar que su primer
  horario posterior sigue en el mismo día. Mostrar la etiqueta horaria
  guardada. Para «Sin hora», la condición de activación es que la fecha local
  corresponda a la toma. Mantener las reglas de selección y registro de
  Calendario. [Ocurrencias de Calendario](../../../src/backend/apps/health/calendar_schedules.py) · [Python 3.13, `zoneinfo`](https://docs.python.org/3.13/library/zoneinfo.html) · [PEP 495, horas repetidas e inexistentes](https://peps.python.org/pep-0495/#summary-of-rules-at-a-transition).
- Calcular la demora hasta el próximo cambio previsto en la lista, con un
  máximo de 60 segundos para detectar cambios guardados en otra pestaña o
  dispositivo. Considerar el inicio y vencimiento de avisos de consulta, la
  activación de una toma y los cambios de fecha civil de los periodos
  candidatos, incluidos los desplazamientos a través de medianoche. Calcular
  la demora en el servidor para evitar depender de la hora del dispositivo.

## 3. Integración con Inicio y Calendario

- Montar el control de Notificaciones dentro de `DashboardPage`, ligado a la
  cuenta que `App` ya comprobó. Habilitar el botón aunque el perfil esté
  incompleto. Mantener su acceso visible en móvil. Desplegar una sección
  anclada al encabezado sin bloquear Inicio. La misma campana alterna el
  panel con `aria-expanded`. Escape lo cierra y devuelve el foco a la
  campana. Cerrar al pulsar fuera o mover el foco a otro control, dejando esa
  interacción disponible. Mostrar los dos grupos y sus enlaces. Distinguir
  carga, vacío y error con «Reintentar». Al actualizar
  una lista visible, conservar el foco en la fila mientras exista y
  devolverlo a la campana si desaparece.
- Calcular en la interfaz el número de avisos vigentes sin ver. Registrar
  como vistos los avisos que se muestran mientras el panel está abierto.
  Distinguir las tomas por su clave de ocurrencia en el periodo y fecha, y
  las citas por identificador y horario guardado. Conservar esas referencias
  en memoria de `App` por cuenta al navegar y al revalidar la misma sesión.
  Retirarlas al confirmar una salida o cuenta distinta. Una nueva carga de
  la aplicación empieza con el contador sin historial de avisos vistos.
- Validar la respuesta y las fechas en TypeScript antes de presentarlas.
  Leer al montar la pantalla y programar la lectura siguiente incluso con la
  campana cerrada. Mantener una sola solicitud y un solo temporizador de
  próxima lectura por instancia. Descontar el tiempo transcurrido desde el
  inicio de la solicitud con un reloj monotónico al programar el plazo del
  servidor. Si ya venció, programar una nueva lectura al terminar la actual,
  con una demora mínima breve para evitar encadenarlas. Al abrir la campana,
  actualizar si no hay una lectura ya en curso. La revalidación de sesión de
  `useAccess` retira Inicio al ocultar la página y
  lo vuelve a montar tras recuperar una sesión válida. Cancelar las lecturas
  y el temporizador al ocultar, salir o iniciar un cierre de sesión. Descartar
  respuestas invalidadas y revalidar la sesión ante `session_required` o
  `account_changed`. Aplicar un plazo de diez segundos a cada lectura, incluida
  la lectura del JSON. Si se agota, abortar la solicitud e invalidar cualquier
  resultado tardío. Al fallar o agotar el plazo, retirar los datos del contador
  y la lista, mostrar el error y ofrecer «Reintentar». Si Inicio sigue visible,
  intentar recuperar automáticamente tras 30 segundos. Mantener la respuesta
  en memoria de la pantalla. [Ciclo de sesión](../../../src/frontend/src/features/auth/useAccess.ts).
- Usar `BroadcastChannel` para que `useAccess` emita una señal de revisión de
  sesión sin datos de cuenta ni de salud al resolverse el POST de ingreso o
  salida que pudo cambiar la sesión. Emitir también ante una confirmación
  perdida o un resultado incierto, antes de esperar la reconciliación de la
  ventana emisora. En otra ventana visible de MEDLINK, invalidar la sesión
  local y retirar el contenido privado antes de iniciar su revalidación,
  aunque la ventana mantenga el foco.
  Desmontar Inicio invalida la lectura pendiente y su resultado. Reutilizar la
  revalidación que ya coordina las escrituras en curso y las pestañas ocultas.
  La recepción de una señal revalida sin volver a emitirla. Mantener la
  comprobación del encabezado de cuenta en cada solicitud. [Estándar HTML, `BroadcastChannel`](https://html.spec.whatwg.org/multipage/web-messaging.html#broadcasting-to-other-browsing-contexts).
- Enlazar las citas a `/consultas` y las tomas a `/calendario`. Pasar solo la
  fecha civil del aviso de medicamento mediante una selección en memoria en
  `App`, asociada a la cuenta de origen y a esa navegación. Entregarla a
  Calendario una sola vez, después de verificar que la sesión corresponde a
  esa cuenta. Limpiarla si se abandona esa navegación o cambia la cuenta.
  La URL guarda la ruta y el historial puede guardar un identificador local
  de navegación sin datos del aviso. Calendario valida la fecha con
  `isCivilDate` y abre el día y mes correspondientes al abrir el aviso en la
  pestaña actual. Una pestaña nueva abre la ruta normal en hoy. Conservar el
  flujo actual de selección de días y de registro de tomas. [Pantalla de Calendario](../../../src/frontend/src/features/calendar/CalendarPage.tsx).

## 4. Verificación prevista

- PostgreSQL con datos ficticios y reloj controlado. Cubrir los criterios
  relativos a las fuentes de avisos desde la API y la interfaz: plazos de citas
  con y sin hora, reprogramación y retiro, horas fijas e intervalos, marcas y
  correcciones, saltos con desplazamientos distintos de una hora, fechas y
  zonas diferentes, periodos archivados, validación y aislamiento entre cuentas.
  Comprobar que ampliar la cantidad de periodos candidatos no añade una
  consulta por periodo.
- Vitest con reloj simulado para las lecturas automáticas con la campana
  cerrada, contador, error y reintento, solicitudes colgadas y resultados
  tardíos, latencia cerca de una transición y navegación a la fecha de
  Calendario. Verificar que abrir la lista retire el contador, que se conserve
  el estado al volver a Inicio y que los avisos nuevos vuelvan a contarse.
  Verificar en dos ventanas visibles el cambio de cuenta con una
  respuesta pendiente, el retiro de datos antes de revalidar, la emisión aunque
  se demore la reconciliación de la ventana emisora y el historial de
  navegación después de cambiar de cuenta. Verificar con Chromium el
  recorrido de Inicio, Consultas y Calendario en escritorio y vista móvil,
  incluyendo teclado y recuperación de pestaña.
- Ejecutar los controles de backend y frontend establecidos en el repositorio
  y las regresiones de Consultas, Calendario e Inicio. Documentar comandos,
  resultados y evidencia antes de solicitar la revisión de implementación.
  [Comandos existentes](../../../docs/evidence/FEAT-028/horarios.md).

## 5. Aprobación del plan técnico

El 2026-12-03 el usuario aprobó el plan y autorizó la preparación de las
[tareas](tasks.md) y su revisión técnica independiente. La autorización para
implementar corresponde a la revisión de las tareas.

## 6. Revisión técnica independiente del diseño

El 2026-12-03, `technical-reviewer` contrastó `spec.md`, `plan.md` y `tasks.md`
sobre la base `5e17b12` con la constitución, los servicios de Consultas y
Calendario, el ciclo de sesión y las pruebas existentes. La revisión estática
cubrió los plazos, la identidad de las ocurrencias, la privacidad y la
navegación. La implementación y sus pruebas quedan para la etapa posterior.

| Hallazgo | Tratamiento incorporado al diseño |
| --- | --- |
| NTF-01, alto. Una lectura pendiente podía bloquear las actualizaciones y dejar avisos caducos. | Plazo para la solicitud y el cuerpo JSON, invalidación de resultados tardíos, error recuperable, reintento y ajuste de la demora por tiempo transcurrido. T05 y T09. |
| NTF-02, alto. Un cambio de cuenta en otra ventana podía dejar avisos anteriores visibles o aceptar una respuesta tardía. | Señal de revalidación entre ventanas del mismo origen sin datos privados, retiro del contenido y cancelación o descarte antes de revalidar. T05 y T09. |
| NTF-03, medio. La fecha derivada de una toma podía quedar en el historial accesible desde otra cuenta. | Transferencia temporal de la selección en memoria, vinculada a la cuenta y a esa navegación. Verificación de Atrás y Adelante con cambio de cuenta. T07. |

Se incorporó también el caso de `America/St_Johns` a T01 y T03 para verificar
ambos cruces de medianoche y el retroceso intermedio.

En la revisión de cierre del 2026-12-03, `technical-reviewer` confirmó los
tres hallazgos resueltos en diseño. Verificó que la señal entre ventanas se
emita también ante un resultado incierto del POST y antes de esperar la
reconciliación de la ventana emisora. La revisión fue documental y no ejecutó
pruebas. Las precisiones técnicas se presentan al usuario junto con las tareas.
