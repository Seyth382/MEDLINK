# FEAT-029 — Tareas de Notificaciones

Estado del documento: ajustes de la campana verificados. Revisión final del usuario pendiente.
Fecha de preparación: 2026-12-03.
Fuentes: [especificación](spec.md) y [plan técnico](plan.md) aprobados el 2026-12-03.
Autorización de preparación: [aprobación del plan](plan.md#5-aprobación-del-plan-técnico).
[Revisión técnica independiente del diseño](plan.md#6-revisión-técnica-independiente-del-diseño).
Aprobación para implementar y verificar: Usuario, 2026-12-03.
[Evidencia de implementación](../../../docs/evidence/FEAT-029/README.md).

## 1. Lecturas de Salud

- [x] **T01 — Proyectar próximos avisos de consultas.**

  Seleccionar las citas propias, vigentes y cercanas con el mismo reloj UTC
  de la lectura. Resolver la activación dos fechas antes en la zona guardada,
  incluidas fechas civiles omitidas o comienzos de día repetidos. Usar el
  límite guardado para retirar el aviso y ordenar, tanto para citas con hora
  como «Sin hora». Verificar límites exactos de activación y vencimiento,
  reprogramación dentro y fuera de la ventana, retiro y zonas distintas de la
  del dispositivo. Usar el caso de `America/St_Johns` de Consultas para
  distinguir el primer comienzo del día del definitivo.

- [x] **T02 — Proyectar tomas vigentes de Calendario.**

  Reutilizar la lectura acotada de periodos, reglas, fichas y marcas y la
  proyección de tomas de Calendario. Mantener una lectura coherente de
  medicamentos y una cantidad de consultas SQL independiente del número de
  periodos. Evaluar la fecha local efectiva por periodo, con respaldo de la
  zona del dispositivo para periodos anteriores sin zona. Usar las fechas
  inclusivas de la programación y excluir periodos archivados. Respetar cada
  clave de ocurrencia y retirar solo la toma que se marque. Verificar periodos
  permanentes y con término, fichas archivadas, cambios de horario, marcas
  anticipadas permitidas por Calendario y corrección de marcas.

- [x] **T03 — Resolver el horario de cada toma y la próxima lectura.**

  Comparar las ocurrencias por intervalo con su instante UTC. Para horas
  fijas repetidas, usar la primera ocurrencia. En un salto de reloj, detectar
  el primer instante posterior de esa fecha. Las tomas «Sin hora» se activan
  desde el comienzo de su fecha local. Combinar próximas activaciones,
  vencimientos y cambios de fecha de las zonas efectivas en una demora
  positiva con un máximo de 60 segundos. Verificar intervalos que cruzan
  medianoche, horas repetidas, saltos inferiores o superiores a una hora y
  retrocesos que cambian la fecha local. En `America/St_Johns`, comprobar
  ambos cruces de medianoche y el retorno intermedio al día anterior.
  Depende de T01 y T02.

- [x] **T04 — Exponer la lectura privada de Notificaciones.**

  Añadir `GET /api/notifications/` con validación estricta de `time_zone`,
  comprobación de `X-Notifications-Account` y `Cache-Control: no-store`.
  Comprobar la cuenta contra la sesión y seleccionar los datos desde
  `request.user`. Serializar los grupos, las horas y fechas civiles, claves
  de ocurrencia, zona y desplazamiento cuando corresponda y `refresh_after_ms`.
  Validar el contrato con respuesta vacía, parámetros inválidos, ausencia
  de sesión y discrepancia de cuenta. Depende de T01 a T03.

## 2. Campana y navegación

- [x] **T05 — Integrar el cliente y el ciclo de actualización.**

  Validar la respuesta, consultar al montar Inicio con una cuenta comprobada
  y usar el plazo del servidor mientras Inicio esté visible. Mantener una
  sola solicitud y un solo temporizador de próxima lectura, incluso al abrir
  la campana o reintentar. Descontar la latencia con un reloj monotónico y
  limitar a diez segundos la solicitud, incluida su lectura de JSON.
  Cancelar al ocultar la pestaña, salir o iniciar el cierre de sesión.
  Retirar las respuestas invalidadas y revalidar la sesión ante
  `session_required` o `account_changed`. Mantener los avisos en memoria de
  Inicio. Ante fallo o vencimiento del plazo, retirar los datos mostrados,
  mostrar el error y permitir recuperar la lista mediante reintento manual o
  tras 30 segundos si Inicio sigue visible. Integrar en `useAccess` la señal
  entre ventanas para retirar los datos y abortar o descartar las lecturas de
  la cuenta anterior antes de revalidar. Emitir al resolverse el POST que pudo
  cambiar la sesión, incluso ante un resultado incierto, antes de esperar la
  reconciliación local. Coordinar la señal con el manejo existente de
  escrituras y pestañas ocultas. Depende del contrato de T04.

- [x] **T06 — Habilitar la campana y su panel en Inicio.**

  Mostrar el control existente con contador de avisos sin ver en escritorio
  y móvil, también con perfil incompleto. Mostrar ambos grupos, etiquetas y
  estados de carga, error, vacío y resultados. Usar controles con nombre
  accesible y foco visible. Usar la campana para desplegar y plegar los avisos,
  con cierre adicional mediante Escape o al pulsar fuera. Mantener el foco en
  un destino accesible si la actualización retira el aviso enfocado.
  Ocultar el número al mostrar la lista, conservar en memoria los avisos
  vistos de la cuenta y contar solo los avisos vigentes sin ver.
  Depende de T05.

- [x] **T07 — Enlazar los avisos con Consultas y Calendario.**

  Abrir `/consultas` desde la cita y `/calendario` en el día y mes de la toma
  desde su aviso. Transferir la fecha únicamente en memoria a la misma cuenta
  y en esa navegación. Validarla y consumirla al seleccionar el día. Comprobar
  la apertura normal en hoy si falta la fecha o es inválida. Probar Atrás y
  Adelante antes y después de un cambio de cuenta. Verificar en Calendario el
  registro individual y la corrección de una toma, con su efecto al regresar a
  Inicio. Depende de T06.

## 3. Verificación y entrega

- [x] **T08 — Verificar proyección, privacidad e integridad en PostgreSQL.**

  Ejecutar las comprobaciones de T01 a T04 con reloj controlado y datos
  ficticios. Probar dos cuentas con datos distintos, sesión ausente, cuenta
  incorrecta, privacidad de los errores y acceso al cambiar de sesión.
  Comparar los avisos con el día de Calendario alrededor de cambios de zona,
  horarios y marcas. Verificar que la lectura conjunta refleja un estado
  coherente si se modifica o archiva la programación mientras se consulta.
  Ejecutar regresiones de Consultas, Calendario y Medicamentos. Depende de T04.

- [x] **T09 — Verificar el ciclo de la campana y el flujo en Chromium.**

  Con Vitest y reloj simulado, comprobar que dos tomas se activan a su propia
  hora con la campana cerrada, que el contador sigue los avisos sin ver y que se
  recuperan consultas y tomas vigentes al volver a Inicio. Probar fallo,
  reintento, una solicitud y un cuerpo JSON que no se resuelven, respuestas
  posteriores al plazo y latencia al cruzar una activación o vencimiento.
  Comprobar el retiro de datos al ocultar o cambiar de sesión y el descarte de
  respuestas anteriores. Probar dos ventanas visibles y una respuesta de la
  cuenta anterior demorada, sin depender del foco ni de que termine la
  reconciliación de la ventana emisora. Incluir una confirmación perdida del
  POST de ingreso o salida. En Chromium, recorrer Consultas, Inicio y
  Calendario con datos ficticios, escritorio, vista móvil y teclado. Probar la
  navegación al día enlazado, el registro de una toma y el efecto al regresar.
  Depende de T07.

- [x] **T10 — Ejecutar controles y registrar evidencia de implementación.**

  Ejecutar los controles del repositorio para backend y frontend, incluidas
  sus suites y compilación. Documentar comandos, resultados, entorno y las
  comprobaciones de los criterios de aceptación. Actualizar las fuentes
  de funcionamiento de Inicio, el changelog y el estado del roadmap cuando
  corresponda. Depende de T08 y T09.

- [x] **T11 — Completar la revisión técnica de implementación.**

  Entregar al revisor independiente el código, las pruebas, sus resultados y
  los criterios aprobados. Registrar el informe y tratar los hallazgos dentro
  del alcance, con nueva verificación y revisión de lo afectado cuando
  corresponda. Depende de T10.

- [ ] **T12 — Registrar la revisión final del usuario.**

  Presentar los recorridos verificados, la evidencia y los pendientes si
  existen. Actualizar el cierre de la feature tras la aprobación final del
  usuario. Depende de T11.

## 4. Revisión técnica independiente de implementación

El 2026-12-03, `technical-reviewer` revisó la API, la proyección de citas y
tomas, el ciclo de sesión, la campana, la navegación y las pruebas sobre la
base `5e17b12`. Evaluó los resultados documentados de PostgreSQL, Vitest y
Chromium. La revisión estática confirmó el recorrido en la misma pestaña,
el aislamiento entre cuentas y el descarte de respuestas de una sesión
anterior.

| Hallazgo | Tratamiento |
| --- | --- |
| NTF-C01, medio. Abrir un aviso de medicamento en una pestaña nueva lleva al día actual. | Se precisó el alcance de la selección temporal en el plan y en el funcionamiento de Inicio. Se verificó en Chromium la selección del día del aviso en la pestaña actual y la apertura en hoy en una pestaña nueva. |
| NTF-C02, bajo. El historial conserva un identificador de navegación además de la ruta. | Se precisó en el plan que ese identificador queda en el historial y que la fecha se transfiere solo en memoria. Se verificó la ausencia de la fecha en el historial. |

El revisor confirmó el tratamiento de ambas observaciones el 2026-12-03.
La revisión concluyó sin bloqueos técnicos. Queda pendiente la revisión
final del usuario.

## 5. Ajuste del panel de la campana

El 2026-12-03, el usuario solicitó desplegar y plegar los avisos desde la
misma campana durante la revisión final. Se actualizó T06; el panel queda
debajo de la campana y permite seguir usando Inicio. Se verificaron posición,
teclado, segunda pulsación, clic fuera y enlaces en escritorio y móvil.
[Evidencia del ajuste](../../../docs/evidence/FEAT-029/README.md#panel-desplegable-desde-la-campana).

`technical-reviewer` observó que una pulsación con ratón podía abrir el
panel con el foco fuera de la campana (NTF-D01, severidad media). Se hizo
explícito el foco en la campana y se añadió a la prueba la apertura desde
otro control y el cierre con Escape.

El revisor confirmó que el hallazgo quedó resuelto en el ajuste del
2026-12-03. Queda pendiente la revisión final del usuario.

## 6. Ajuste del contador de avisos sin ver

El 2026-12-03 se ajustaron T06 y T09 a petición del usuario. Se comprobó
que abrir la campana oculta el número y deja la lista disponible. Al volver
a Inicio se conserva el estado de visto y los avisos nuevos vuelven a
contar. Las pruebas verificaron también la llegada de una respuesta tras
cerrar el panel y el aislamiento al cambiar de cuenta. [Evidencia del contador](../../../docs/evidence/FEAT-029/README.md#contador-de-avisos-sin-ver).

`technical-reviewer` revisó la identidad de los avisos, el ciclo de lectura
y el alcance por cuenta el 2026-12-03. La revisión estática concluyó sin
hallazgos en el ajuste. Queda pendiente la revisión final del usuario.
