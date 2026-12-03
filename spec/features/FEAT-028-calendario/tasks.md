# FEAT-028 — Tareas de Calendario

Estado del documento: 14 de 15 tareas completadas. Pendiente de revisión final del usuario.
Ajuste de horarios: 12 de 12 tareas completadas. Pendiente de revisión final del usuario.
Fecha de preparación: 2026-12-02.
Fuentes: [especificación](spec.md) y [plan técnico](plan.md) aprobados el 2026-12-02.
Autorización de preparación: [aprobación del plan](plan.md#6-aprobación-del-plan-y-autorización-de-tareas--2026-12-02).

[Revisión técnica independiente de diseño](plan.md#7-revisión-técnica-independiente-del-diseño--2026-12-02).

## 1. Persistencia y consultas

- [x] **T01 — Preparar la migración aditiva de Salud.**

  Incorporar periodos, marcas y comprobantes. Aplicar las restricciones de
  fechas, versión, claves únicas y referencias protegidas, y los índices del
  plan. Distinguir la fecha civil de la toma del instante de su registro.
  Añadir el índice de consultas propias sin retiro por fecha local.
  Verificar la migración en PostgreSQL con citas, fichas y comprobantes
  anteriores. Las fichas existentes aparecen en el selector de Calendario.

- [x] **T02 — Exponer el mes y el día privados.**

  Compartir la selección propia de citas sin retiro con Consultas. Proyectar
  en el mes las fechas con cita o medicamento, a partir de intervalos
  acotados al mes y de marcas archivadas. Usar una sentencia por lectura de
  medicamentos para que un archivado concurrente tenga una vista coherente.
  En el día, devolver citas por hora local con desempate, medicamentos con
  orden estable y su estado según la fecha local calculada por el servidor.
  Distinguir citas pasadas con el límite guardado. Devolver el instante de
  registro de las tomas. Validar filtros y forma de fechas en las rutas del
  plan y aplicar la precondición de identidad. Depende de T01.

## 2. Escrituras y recuperación

- [x] **T03 — Guardar y corregir periodos de medicamentos.**

  Reusar las operaciones de Medicamentos para seleccionar una ficha propia o
  crearla junto al periodo en la misma transacción. Con el bloqueo del titular,
  comprobar titularidad, versión, fechas inclusivas, superposición y marcas
  fuera del nuevo intervalo. Validar el alta con exactamente una forma de
  identificar la ficha y permitir dar término a un periodo permanente.
  Estas operaciones se integran con los comprobantes en T06. Depende de T01.

- [x] **T04 — Guardar y quitar una marca diaria.**

  Aplicar el cambio dentro del intervalo del periodo, con el mismo bloqueo
  y versión que sus correcciones. Validar fecha y zona IANA al marcar, el
  booleano estricto y una sola marca por periodo y día. Una marca existente
  se muestra como «Tomado» incluso cuando cambia el día local del dispositivo.
  Admitir la corrección de marcas activas y archivadas, y limpiar las
  etiquetas archivadas cuando se quite la última. Guardar el instante de
  registro en las altas de marcas. Esta operación se integra con los
  comprobantes en T06. Depende de T01.

- [x] **T05 — Integrar el archivado con la eliminación de fichas.**

  Desvincular los periodos, actualizar su versión y conservar las etiquetas
  de los que tengan marcas dentro de la transacción de eliminación y su
  comprobante. Verificar que los periodos archivados aparecen solo en sus
  días marcados. Mantener la recuperación de eliminación y el tratamiento de
  un reenvío de alta de ficha eliminada. Depende de T01 y del servicio de
  eliminación de Medicamentos.

- [x] **T06 — Exponer comandos privados y sus comprobantes.**

  Usar sesión activa, JSON estricto, CSRF y `no-store`. Dentro del bloqueo y
  de la transacción del cambio, comprobar primero el UUID propio y la huella
  normalizada con acción, destino, versión y campos. Devolver el comprobante
  para el reenvío idéntico y 409 para un UUID con otros datos. Exponer la
  recuperación por UUID propio con la misma respuesta ante recurso ajeno
  o inexistente. Exigir que la cuenta de origen coincida con la autenticada
  antes de consultar comprobantes o mutar. Aplicar la misma comprobación
  cuando el encabezado esté presente en los GET de los selectores reutilizados.
  Integrar los comandos de T03 y T04 y sus errores previstos. Depende de T01,
  T03 y T04.

- [x] **T07 — Verificar lecturas e integración de consultas y medicamentos.**

  Probar citas anteriores a la migración, citas nuevas, reprogramaciones, retiro,
  paso del tiempo, zonas, hora ausente y empates. Comparar con las consultas
  vigentes de Inicio. Probar meses de distinta duración, febrero bisiesto,
  extremos del rango de años, periodos de un día y permanentes, término y
  periodos sucesivos, y que una ficha sin periodo no aparece. Comparar
  indicadores del mes con el detalle diario, incluidos periodos archivados y
  días vacíos. Depende de T02 a T06.

- [x] **T08 — Verificar integridad, privacidad y recuperación en PostgreSQL.**

  Usar datos ficticios y dos titulares. Probar sesión, CSRF, `no-store`, UUID
  y tratamientos ajenos, y el alcance del perfil visible. Verificar rechazo
  de intervalos superpuestos, marca futura, edición que excluye una toma y
  versión anterior. Simular concurrencia de periodos superpuestos, alta
  repetida, edición, marca y eliminación, además de un fallo que revierta el
  alta compuesta. Verificar recuperación después de archivar y tras quitar la
  última toma, marcas cerca de medianoche y dos fichas sucesivas archivadas
  del mismo nombre con toma para la misma fecha. Quitar una y comprobar que
  la otra permanece. Repetir las lecturas, selectores, recuperación y alta
  compuesta con sesión B y encabezado de A, incluso con un CSRF válido para B.
  Comprobar el rechazo y la ausencia de datos o mutaciones cruzadas. Cubrir
  parámetros inválidos o repetidos y errores de lectura. Depende de T02 a T06.

## 3. Interfaz y navegación

- [x] **T09 — Integrar cliente HTTP y estado por sesión.**

  Validar el JSON de mes, día y comprobantes según sus contratos. Cancelar
  o descartar respuestas de una selección o cuenta anterior. Enviar la cuenta
  de origen en las solicitudes y selectores. Conservarla junto al comando
  pendiente en memoria, también al renovar CSRF o comprobar y reenviar con
  el mismo UUID. Retirar y revalidar sesión ante `account_changed`, y recuperar
  solo si vuelve la misma cuenta. Distinguir error de lectura y día vacío.
  Recargar mes y día cuando se confirme un cambio. Depende de los contratos
  de T02 y T06.

- [x] **T10 — Habilitar la pantalla mensual y el detalle diario.**

  Abrir `/calendario` desde el menú y la URL protegida, incluso con perfil
  incompleto. Construir la vista con mes anterior, siguiente, «Hoy» y día
  seleccionado. Mostrar indicadores de citas y medicamentos por texto o
  etiquetas, fechas locales y estados de carga, vacío y error con reintento.
  Incluir la salida a Consultas para gestionar las anotaciones. Adaptar el
  contenido y el foco a teclado y móvil. Depende de T09.

- [x] **T11 — Integrar periodos, marcas y confirmación de eliminación.**

  Incorporar el selector paginado de fichas y la opción de crear una con
  tratamiento opcional. Ofrecer edición de fechas, fin de periodo permanente
  y confirmación de guardado. Permitir marcar o corregir una toma según el
  estado devuelto. Mostrar la fecha y hora de registro de una marca archivada
  junto a su acción de retiro, con etiquetas accesibles distintas cuando las
  marcas coincidan en los datos visibles.
  Explicar en la confirmación existente de Medicamentos el efecto de eliminar
  una ficha sobre el calendario. Depende de T05, T09 y T10.

- [x] **T12 — Verificar la interfaz y los cambios de contexto.**

  Probar mes anterior y siguiente, febrero bisiesto, «Hoy» y carga de días
  sin transformar sus fechas al cambiar de zona. Probar alta, edición,
  toma, corrección, retiro archivado y confirmación de eliminación. Simular
  dos marcas archivadas con la misma hora visible y quitar solo la elegida.
  Cubrir respuestas desordenadas, cambio de cuenta con lecturas pendientes,
  revalidación tras ocultar la pestaña y rotación de cookie y CSRF antes del
  reenvío. Simular pérdida de respuesta y fallo de CSRF o conexión en el
  reenvío. Comprobar que el comando original sigue pendiente hasta confirmar
  su resultado o el cambio de cuenta. Depende de T09 a T11.

## 4. Verificación y entrega

- [x] **T13 — Ejecutar los controles y recorrer Calendario en Chromium.**

  Aplicar la migración en desarrollo aislado, comprobarla con datos previos
  ficticios y ejecutar los [controles integrados](../../../README.md#controles-integrados).
  Recorrer en Chromium un ancho móvil y otro de escritorio, con teclado y
  perfil incompleto. Confirmar una cita reprogramada desde Consultas, el alta
  de un medicamento, su toma, término y eliminación con una toma conservada.
  Verificar recuperación visible y regreso desde otra ruta. Registrar
  comandos, resultados y limitaciones. Depende de T07, T08 y T12.

- [x] **T14 — Documentar el funcionamiento y revisar la implementación.**

  Documentar Calendario, su vínculo con Consultas y el efecto de la
  eliminación en Medicamentos. Actualizar el roadmap y el changelog con
  el estado real y enlazar la evidencia. Delegar a `technical-reviewer` la
  revisión del código, las pruebas y los resultados. Registrar y tratar
  los hallazgos según la [guía de revisión](../../../docs/development/technical-review.md).
  Depende de T13.

- [ ] **T15 — Entregar para revisión final del usuario.**

  Presentar el recorrido disponible y las verificaciones. Registrar el cierre
  y actualizar el estado cuando el usuario apruebe la revisión final.
  Depende de T14.

## 5. Cobertura de aceptación

| Criterio | Tareas que aportan evidencia |
| --- | --- |
| CA-01 — Acceso, navegación mensual y accesibilidad | T10, T12, T13 |
| CA-02 — Consultas guardadas, reprogramadas o retiradas | T07, T13 |
| CA-03 — Zona, hora y vigencia de las citas | T07, T12 |
| CA-04 — Fichas, intervalos inclusivos y superposición | T07, T08, T12 |
| CA-05 — Periodo permanente, término y corrección | T07, T08, T12, T13 |
| CA-06 — Marca diaria y corrección | T08, T12, T13 |
| CA-07 — Retiro de la ficha y marcas conservadas | T08, T12, T13 |
| CA-08 — Titularidad y ciclo de sesión | T08, T12 |
| CA-09 — Fallos de lectura y recuperación de escrituras | T08, T12, T13 |

## 6. Aprobación de tareas e implementación — 2026-12-02

El usuario respondió «si» a la solicitud de aprobar las 15 tareas y autorizar
la implementación y verificación de Calendario.

## 7. Implementación y verificación — 2026-12-02

Calendario está disponible en desarrollo local con `health.0011_calendar`
aplicada. Pasaron 694 pruebas de backend, 35 casos focalizados en la versión
final de las lecturas, 434 pruebas de frontend, los controles de ambos
componentes, la compilación y el recorrido en Chromium a 360 y 1280 px.
La [evidencia](../../../docs/evidence/FEAT-028/README.md) registra los comandos,
el alcance de cada ejecución y las capturas.

## 8. Revisión técnica independiente de implementación — 2026-12-02

`technical-reviewer` inspeccionó código, migración, pruebas y evidencia
frente a la base `ee3bd30` y al diseño aprobado. Contrastó la precondición
de cuenta y la corrección independiente de las marcas archivadas.

| Hallazgo | Severidad | Tratamiento |
| --- | --- | --- |
| C-028-01. «Hoy» podía reutilizar la fecha de una lectura anterior cuando la página seguía abierta al cruzar medianoche. | Media | Se calcula la fecha al pulsar y se recarga si ya estaba seleccionada. La prueba verifica el cambio de año y mes y un GET adicional para el mismo día. |
| C-028-02. Un reenvío rechazado podía descartar el UUID de un primer intento aún incierto. | Media | El comando conserva su UUID y vuelve a consultar ante el rechazo del reenvío. La prueba simula un conflicto 409 y recupera un comprobante tardío sin otro POST. |

El revisor confirmó ambos cambios por inspección y el ajuste de la prueba de
medianoche para usar fechas controladas sin depender del día del entorno.
Pasaron los controles de frontend, 434 pruebas y Chromium tras los cambios de
código. Se repitieron los diez casos de Calendario tras ajustar la prueba. El
seguimiento quedó sin hallazgos pendientes. Queda la revisión final del usuario.

## 9. Tareas del ajuste de horarios

Fecha de preparación: 2026-12-02.
Fuentes: [alcance aprobado](spec.md#9-ajuste-de-horarios-de-medicamentos-en-revisión-final--2026-12-02) y [plan técnico aprobado](plan.md#8-plan-técnico-del-ajuste-de-horarios).
Autorización de preparación: [aprobación del plan](plan.md#9-aprobación-del-plan-de-horarios-y-autorización-de-tareas--2026-12-02).

[Revisión técnica del ajuste](plan.md#10-revisión-técnica-independiente-del-diseño-de-horarios--2026-12-02).

### Persistencia, ocurrencias y API

- [x] **TH01 — Migrar periodos y marcas sin hora.**

  Añadir la zona IANA al periodo, las reglas de horario y la hora civil,
  instante UTC y desplazamiento programados de la marca según corresponda.
  Aplicar unicidad por fecha y hora para tomas civiles y por instante UTC
  para intervalos. Inicializar reglas «Sin hora» y conservar fechas,
  valores de registro, versiones, etiquetas y comprobantes de
  `health.0011_calendar`. Verificar que una ficha
  archivada y sus marcas siguen disponibles.

- [x] **TH02 — Proyectar horarios e intervalos en un rango civil.**

  Validar horas fijas distintas y resolver el ancla UTC de un intervalo
  con la validación de zona y hora de Consultas. Aplicar la regla vigente
  dentro de cada tramo. Calcular el primer múltiplo en la ventana UTC
  acotada y devolver únicamente las ocurrencias cuya fecha local cae
  dentro del rango. Identificar las horas repetidas por su desplazamiento
  y conservar las horas fijas durante cambios de reloj. Descartar solo
  los candidatos que desbordan al convertirse a la zona del periodo.
  Depende de TH01.

- [x] **TH03 — Leer el mes y agrupar las tomas del día.**

  Consultar en una misma sentencia por lectura las reglas y marcas del
  rango. Proyectar los indicadores mensuales y agrupar el detalle por
  periodo. Consultar las marcas por fecha civil y las de intervalo por
  instante UTC en la ventana de proyección. Mostrar las confirmadas en su
  fecha y hora guardadas y suprimir una ocurrencia reproyectada del mismo
  instante, incluso si cae en otra fecha. Ofrecer edición de un periodo
  activo cuando no tiene una toma ese día. Mostrar solo las tomas de un
  periodo archivado que siguen guardadas. Depende de TH01 y TH02.

- [x] **TH04 — Crear periodos y cambiar horarios desde una fecha.**

  Extender el alta para que guarde la zona y la regla inicial en la misma
  transacción que la ficha cuando corresponda. El alta compatible con el
  contrato anterior crea su regla «Sin hora» dentro de esa transacción.
  Cambiar la regla desde una fecha válida bajo el bloqueo y versión del
  periodo. Conservar las reglas anteriores y devolver la última fecha
  marcada si el cambio afecta alguna confirmación. Mantener el ancla al
  corregir solo fechas del periodo y verificar los límites, las marcas y
  otros periodos de la ficha.
  Depende de TH01 y TH02.

- [x] **TH05 — Guardar, corregir y archivar cada toma.**

  Para fecha, periodo y clave, verificar titularidad y versión y resolver la
  ocurrencia válida. Guardar las horas programadas junto con la marca y
  separar el instante de registro. Impedir duplicar un instante UTC si ya
  está registrado para otra fecha civil. Al retirar una marca, usar su
  identidad guardada aunque deje de coincidir con la proyección actual.
  Conservar cada toma confirmada al archivar la ficha y
  aplicar el bloqueo común a la carrera entre una marca y la eliminación.
  Depende de TH01 y TH02.

- [x] **TH06 — Integrar el contrato de API y los comprobantes.**

  Distinguir el contrato actualizado mediante su encabezado, aplicar
  `X-Calendar-Account`, CSRF y el alcance privado, y exponer el nuevo comando
  de horario. Guardar fecha, clave de toma y aviso de hora repetida en el
  comprobante cuando correspondan. Resolver el reenvío con la misma huella
  antes de validar el estado actual. Mantener las lecturas y mutaciones
  anteriores para periodos compatibles y devolver el error de recarga
  para los que requieren el contrato nuevo. Depende de TH03 a TH05.

- [x] **TH07 — Verificar la persistencia y la API en PostgreSQL.**

  Probar migración desde `0011` con una marca activa, una archivada y
  comprobantes previos. Probar horas fijas, intervalos que cruzan medianoche
  y mes, días sin tomas, horarios repetidos o inexistentes y orden. Probar
  los límites del año 1 con desplazamiento negativo y del año 9999 con
  desplazamiento positivo, con tomas válidas en las mismas consultas para
  comprobar que siguen visibles. Verificar dos marcas el mismo día, cambio
  con conflicto, corrección de fechas, archivado, aislamiento, CSRF, reenvíos
  y carreras entre marcar, cambiar el horario o archivar. Incluir contrato anterior
  con un horario configurado, alta anterior con su regla inicial y reenvío
  de comandos confirmados anteriores. Simular un cambio de reglas IANA
  que reproyecte un instante ya registrado a otra fecha. Verificar que no
  se duplica la marca, que la fecha guardada conserva el indicador y que
  se puede quitar la marca activa desde esa fecha. Depende de TH03 a TH06.

### Interfaz y entrega

- [x] **TH08 — Construir el formulario de horarios.**

  Agregar «Sin horario», «Horas fijas» y «Cada X horas» en el alta, con una
  zona visible. Incorporar el cambio de horario desde una fecha y la
  corrección de fechas como acciones identificables. Mostrar el aviso
  sobre la hora inicial repetida y el mensaje con la fecha válida cuando
  un cambio alcance una toma confirmada. Depende del contrato de TH06.

- [x] **TH09 — Mostrar y operar cada toma.**

  Consumir el contrato actualizado, mostrar la hora y el estado de cada toma
  agrupada por ficha y enviar la clave al marcar o quitar. Incluir hora,
  desplazamiento y referencia de archivo en las etiquetas accesibles cuando
  correspondan. Reusar la recuperación de guardados y revalidación de cuenta.
  Después de confirmar leer mes y día. Depende de TH06.

- [x] **TH10 — Verificar el recorrido y los estados del frontend.**

  Probar el formulario con sus tres modalidades y las validaciones, el alta
  y la edición con fecha de vigencia, los estados y la marca independiente
  de las 12:00 y las 20:00. Cubrir una toma archivada, un día sin tomas
  con el periodo disponible para editar, hora repetida, errores, reenvío y
  cambio de cuenta. Depende de TH08 y TH09.

- [x] **TH11 — Ejecutar controles integrados y recorrer el ajuste.**

  Aplicar la migración en un entorno aislado. Ejecutar los
  [controles integrados](../../../README.md#controles-integrados), compilar
  y recorrer en Chromium móvil y escritorio con teclado. Usar un horario
  fijo, dos marcas del mismo día y un intervalo con salto de día. Cambiar el
  horario, quitar una marca y volver a guardarla. Eliminar una ficha para
  verificar el archivo de ambas marcas. Reproducir el error genérico en una
  pestaña con el frontend anterior y comprobar que la recarga completa abre el cliente
  actualizado. Registrar comandos, resultados y limitaciones. Depende de
  TH07 y TH10.

- [x] **TH12 — Documentar la entrega y revisar la implementación.**

  Actualizar la documentación de Calendario, el changelog y el roadmap.
  Indicar cómo recargar completamente una pestaña abierta antes del ajuste.
  Delegar a `technical-reviewer` la revisión de código, pruebas y evidencia.
  Registrar y resolver los hallazgos aplicables y entregar para revisión
  del usuario. El cierre se registra en T15 cuando el usuario lo apruebe.
  Depende de TH11.

### Cobertura de aceptación del ajuste

| Criterio | Tareas que aportan evidencia |
| --- | --- |
| CA-H01 — Horas fijas y validación | TH07, TH10, TH11 |
| CA-H02 — Frecuencia, límites y días sin tomas | TH07, TH10, TH11 |
| CA-H03 — Marcas separadas y persistencia | TH07, TH10, TH11 |
| CA-H04 — Cambio de horario y conservación de tomas | TH07, TH10, TH11 |
| CA-H05 — Datos anteriores y archivo de varias tomas | TH07, TH10, TH11 |
| CA-H06 — Zona y cambios de reloj | TH07, TH10 |
| CA-H07 — Titularidad y recuperación | TH07, TH10, TH11 |

## 10. Aprobación de tareas de horarios e implementación — 2026-12-02

El usuario respondió «si» a la solicitud de aprobar las 12 tareas y autorizar
la implementación y verificación del ajuste.

## 11. Implementación y verificación de horarios — 2026-12-02

El ajuste está disponible en desarrollo local con
`health.0012_medication_schedules` aplicada. Pasaron 700 pruebas de backend
en la suite completa y 43 focalizadas tras corregir el orden por intervalo.
Pasaron 437 de frontend, la compilación y el recorrido integrado en Chromium
en 360 y 1280 px. Se reprodujeron la lectura y el reintento diarios del
cliente anterior y la recarga con el actualizado. Los comandos
y resultados están en la
[evidencia del ajuste](../../../docs/evidence/FEAT-028/horarios.md).

## 12. Revisión técnica independiente de horarios — 2026-12-02

`technical-reviewer` inspeccionó el código, la migración, las pruebas y la
evidencia en el workspace. La base Git `ee3bd30` antecede la entrega inicial
de Calendario.

| Hallazgo | Severidad | Tratamiento |
| --- | --- | --- |
| H-028-01. Las referencias de tomas archivadas con la misma hora visible se ordenaban solo por UUID. | Media | Se ordenan por instante UTC con precisión de microsegundos y luego por UUID y clave. La prueba usa dos marcas con UUID inversos y verifica qué toma retira «registro 1». |
| H-028-02. Ordenar las tomas por hora civil podía invertir su secuencia durante un retroceso de reloj. | Media | Se ordenan por hora civil en las horas fijas y por instante UTC en los intervalos. La prueba cubre el retroceso de tres horas de `Antarctica/Casey`, antes y después de marcar y archivar. |

El revisor confirmó por inspección las dos correcciones. Se repitieron
los controles de frontend y backend focalizado y el recorrido integrado.
La verificación de compatibilidad en navegador reprodujo la lectura diaria
anterior. El paquete completo anterior queda fuera de la evidencia. Queda
pendiente la revisión final y cierre del usuario en T15.
