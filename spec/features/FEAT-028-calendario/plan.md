# FEAT-028 — Plan técnico de Calendario

Estado del documento: plan técnico aprobado por el usuario.
Plan del ajuste de horarios: aprobado por el usuario. Véanse las secciones 8 y 9.
Fecha de preparación: 2026-12-02.
Base: [Especificación aprobada](spec.md#8-aprobación-de-la-especificación--2026-12-02).
Aprobación: Usuario, 2026-12-02. Véase la sección 6.

## 1. Fuentes y lecturas de Calendario

- Incorporar la API en Salud, donde se guardan las citas y fichas actuales.
  Compartir con Consultas una selección base de `PersonalAppointment` propia
  y sin retiro. Calendario filtra por `local_date`; Consultas e Inicio aplican
  su filtro de vigencia y orden actuales. Para un día, presentar la fecha,
  hora y zona guardadas, con orden por hora local, nulos al final y desempate
  por UUID. Calcular `is_past` con `upcoming_until` y el reloj del servidor.
  Agregar un índice parcial por titular y fecha para las anotaciones sin retiro.
- Leer por rango de mes inclusivo. El mes devuelve los días y dos indicadores
  de presencia por fecha. Para medicamentos, consultar solo los periodos
  activos que cruzan ese rango y las fechas marcadas de periodos archivados
  dentro de él. Proyectar las fechas en memoria dentro de ese mes. Una lectura
  de medicamentos usa una sola sentencia con fechas de marcas en subconsulta,
  para que el archivado concurrente no mezcle estados activo y archivado.
  El detalle consulta las citas y medicamentos del día seleccionado, en un
  orden estable entre fichas. [Django 5.2, `ArraySubquery`](https://docs.djangoproject.com/en/5.2/ref/contrib/postgres/expressions/#arraysubquery-expressions).
- Conservar las fechas civiles como `DateField` y `YYYY-MM-DD`. El navegador
  envía su zona IANA para las operaciones que consultan el día local actual.
  La API valida la zona y calcula hoy con el reloj del servidor y `ZoneInfo`.
  Aplicar esa comparación para marcar y mostrar Programado o Sin registrar.
  Una marca guardada tiene prioridad al viajar a una zona donde todavía no
  empieza ese día. Quitar una marca existente sigue permitido por tratarse
  de una corrección. [Python 3.13, `zoneinfo`](https://docs.python.org/3.13/library/zoneinfo.html).

## 2. Periodos, marcas y conservación del historial

- Añadir con una migración aditiva un periodo privado con UUID, titular,
  referencia opcional a `TreatmentMedication`, `start_date`, `end_date`
  anulable y `version`. Una ficha vinculada identifica un periodo activo.
  La base de datos exige fechas válidas en orden y versión positiva. Indexar
  las búsquedas por titular y rango y por ficha. La marca referencia el periodo
  y tiene una fecha civil, con unicidad por periodo y fecha, y un `recorded_at`
  asignado por el servidor al guardarla. Solo se crea una fila al marcar
  «Tomado». Quitarla vuelve a dejar el día sin registrar para un periodo
  activo. Un periodo permanente usa `end_date = null`.
- En cada escritura, tomar el bloqueo de titular de Salud, validar su sesión
  activa y resolver la ficha y el periodo desde esa cuenta. La creación y la
  corrección rechazan la superposición con otros periodos de la misma ficha,
  incluso en los días de inicio y término. La corrección verifica que todas
  las marcas sigan dentro de las nuevas fechas. Comprobar y escribir dentro
  de la misma transacción. Las mutaciones del periodo y de sus marcas usan
  la misma versión. Incrementarla solo al cambiar el estado. El cambio con
  una versión anterior pide recargar antes de volver a guardar.
- Para crear la ficha y programarla en el mismo formulario, reutilizar la
  validación y persistencia de Medicamentos. El alta de la ficha, su periodo
  y el comprobante se guardan en una transacción. El servicio de Calendario
  asigna una clave interna a la creación de la ficha y solo expone el UUID
  del comando de Calendario para su recuperación. Al elegir una ficha
  existente se mantiene su identidad y se muestra su nombre y tratamiento
  vigentes. [Servicio de Medicamentos](../../../src/backend/apps/health/medications.py) ·
  [Django 5.2, transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/#controlling-transactions-explicitly).
- En `delete_medication`, con el mismo bloqueo y transacción que la eliminación
  y su comprobante, desvincular los periodos e incrementar su versión antes
  de retirar la ficha. Usar una relación `PROTECT` para exigir ese paso. Los
  periodos archivados solo se muestran en fechas marcadas, con el nombre y,
  si existe, la etiqueta del tratamiento que los distinguía al eliminar la
  ficha. Guardar esas etiquetas únicamente si hay marcas y limpiarlas cuando
  se quite la última. Se admite corregir una marca archivada quitándola. La
  referencia vacía impide crear marcas en esos periodos o reactivar sus fechas
  si se registra otra ficha con el mismo nombre. Los periodos guardan su
  identidad para recuperar comprobantes anteriores. [Django 5.2, `ForeignKey.on_delete`](https://docs.djangoproject.com/en/5.2/ref/models/fields/#django.db.models.ForeignKey.on_delete).

## 3. API, autorización y recuperación

Seguir los patrones de sesión activa, `AccessView`, JSON estricto, protección
CSRF en escrituras y `Cache-Control: no-store`. El titular procede de
`request.user`. Aplicar sus filtros en cada lectura, comando y comprobante,
incluidas las relaciones con ficha y tratamiento. Responder igual ante un UUID
ajeno o inexistente. Reutilizar el listado paginado de Medicamentos para el
selector y el de tratamientos propios para el formulario de ficha nueva.

Todas las solicitudes a `/api/calendar/` incluyen `X-Calendar-Account` con
la cuenta validada que inició el recorrido. La API exige la igualdad con
`request.user.pk` antes de resolver datos o comprobantes. Un encabezado ausente
o inválido devuelve 400. Una diferencia devuelve `409 account_changed` sin
identificadores de cuenta ni datos privados. El encabezado solo actúa como
precondición. Los dos listados reutilizados también comprueban la identidad
cuando reciben ese encabezado en un GET. Las consultas y escrituras obtienen
el titular de la sesión autenticada.

| Método y ruta bajo `/api/calendar/` | Operación y contrato |
| --- | --- |
| `GET /month/?month=YYYY-MM` | Devuelve `month` y los días de ese mes con `date`, `has_appointments` y `has_medications`. |
| `GET /day/?date=YYYY-MM-DD&time_zone=…` | Devuelve la fecha consultada, `today`, y las listas `appointments` y `medications`. Una fecha vacía devuelve ambas listas vacías. |
| `POST /medication-periods/` | Crea un periodo con `start_date`, `end_date`, `operation_id` y exactamente una opción entre `medication_id` o `new_medication` con `name` y `treatment_id` opcional. |
| `POST /medication-periods/{id}/` | Actualiza `start_date` y `end_date` con `version` y `operation_id`. Dar término es una actualización de esas fechas. |
| `POST /medication-periods/{id}/intake/` | Marca o quita una toma para `local_date` mediante el booleano estricto `taken`, con `time_zone`, `version` y `operation_id`. |
| `GET /operations/{operation_id}/` | Recupera el comprobante de un comando confirmado del titular. |

El detalle diario proyecta de cada cita `id`, `title`, `local_date`,
`local_time`, `time_zone` e `is_past`. De cada medicamento incluye `period_id`,
`version`, `name`, `treatment_name` anulable, `start_date`, `end_date`,
`archived`, `status` (`scheduled`, `unrecorded` o `taken`) y `recorded_at`
como instante UTC para una toma guardada o `null` para los otros estados.
Validar en el servidor fecha, mes y zona, y rechazar parámetros no reconocidos
o repetidos.
Devolver 400 para campos inválidos y 409 con códigos diferenciados para
periodos superpuestos, marcas que quedarían fuera, versión desactualizada y
reutilización incompatible de la clave. La interfaz informa cómo corregirlo.

Guardar en la misma transacción un comprobante por `(titular, operation_id)`
con la huella del comando normalizado, incluida acción, destino, versión,
campos y zona cuando se use. El comprobante devuelve UUID de operación,
acción, periodo y versión resultante. Consultarlo antes de validar el estado
vigente de un comando repetido, incluso tras la eliminación de la ficha.
Un reenvío idéntico devuelve el mismo comprobante. Un 404 de recuperación
significa que en ese momento no hay comprobante visible. El cliente ofrece
reenviar el mismo comando con el mismo UUID, pues el intento anterior puede
seguir en curso. Si el reenvío tampoco confirma el resultado, conservar el
comando y volver a consultar su comprobante. Tras confirmar, volver a leer
el mes y el día vigentes.

## 4. Integración de la interfaz

- Habilitar el acceso «Calendario» del menú y proteger `/calendario` con el
  control de sesión vigente. Usar una vista mensual de siete columnas con
  botones nativos de día, foco visible, mes anterior y siguiente y «Hoy».
  Cargar el detalle al seleccionar una fecha y anunciar la fecha seleccionada,
  los indicadores y el resultado de cada guardado. Abrir `/consultas` desde
  el detalle para gestionar citas próximas según el flujo existente.
- Mostrar la lista de medicamentos con el estado diario, enlace a la edición
  del periodo activo y un formulario para agregar una ficha existente o nueva.
  Integrar en la confirmación de borrado de Medicamentos el efecto sobre
  la programación y las marcas. Para una marca archivada, ofrecer solo la
  acción «Quitar marca» y mostrar su fecha y hora de registro para distinguirla
  de otras anotaciones del mismo nombre, tratamiento y fecha de toma. Incluir
  esta referencia en la etiqueta accesible de la acción. Ordenar los casos
  coincidentes por instante de registro y UUID del periodo, con un número
  visible y accesible en caso de que la fecha y hora mostradas coincidan.
  Presentar fechas civiles sin convertirlas a la zona del navegador y usar
  la fecha local del dispositivo para abrir en «Hoy».
- Distinguir carga, vacío real y error en el mes y el día. Abortar o descartar
  lecturas anteriores al cambiar la fecha o la sesión. Revalidar en cada
  entrada a la ruta y al recuperar la sesión. Guardar en memoria, por encima
  de la ruta y asociado a la cuenta de origen, el comando pendiente de
  comprobación con su identidad inmutable en renovaciones de CSRF, recuperación
  y reenvíos. Ante `account_changed`, retirar la vista y revalidar. Si se
  confirma la misma cuenta, recuperar el comprobante antes de otro envío.
  Al cerrar sesión o confirmar un cambio de cuenta, descartar el comando y
  las lecturas vinculadas a la anterior. Una recarga completa vuelve a leer
  el estado persistido. Reusar el cliente HTTP
  y el patrón de Consultas. [Ruta y sesión](../../../src/frontend/src/app/App.tsx) ·
  [Recuperación de Consultas](../../../docs/modules/appointments.md#recuperación-en-la-interfaz).

## 5. Verificación prevista

| Criterios | Evidencia esperada |
| --- | --- |
| CA-01 | Probar la ruta con y sin sesión y con perfil incompleto. Recorrer la navegación mensual, la selección de día y «Hoy» con teclado y en un viewport móvil de Chromium. |
| CA-02 y CA-03 | Probar en PostgreSQL citas existentes, altas, cambios de mes por reprogramación, retiros, paso del tiempo, citas sin hora, dos zonas y empates. Comprobar que el resumen de Inicio conserva sus resultados por vigencia. |
| CA-04 y CA-05 | Probar alta con ficha existente y nueva, reversión del alta compuesta ante un fallo, límites inclusivos, febrero bisiesto, periodos sucesivos y superposición concurrente. Probar correcciones y término con marcas conservadas o fuera del nuevo rango. |
| CA-06 y CA-07 | Probar persistencia, duplicados, cambio de zona cerca de medianoche, retiro de marca activa y archivada, eliminación con y sin marcas y carreras entre eliminar, editar y marcar. Eliminar dos fichas sucesivas del mismo nombre y tratamiento con una toma para el mismo día, distinguirlas en la vista y comprobar que corregir una conserva la otra. |
| CA-08 y CA-09 | Probar dos titulares, referencias y comprobantes ajenos, acceso sin sesión, CSRF y `no-store`. Cambiar la cookie de sesión entre el alta, la comprobación y el reenvío, incluida la renovación de CSRF, y mientras están pendientes el mes, el día y los selectores. Simular respuesta perdida, recuperación antes o después del commit, reenvío exacto, UUID reutilizado, error de lectura y navegación rápida. |

Usar las versiones fijadas de Python 3.13.18, Django 5.2.18, DRF 3.18.3,
PostgreSQL 17.11 con Compose y uv 0.13.6. En frontend, Node.js 24.22.1,
pnpm 12.15.0, React 19.3.1, React Router 8.5.1, TypeScript 6.0.3,
Vite 8.3.3 y Tailwind 4.3.3. La propuesta usa las dependencias existentes.
Ejecutar las pruebas temáticas, controles integrados y compilación, comprobar
la migración en un entorno aislado con datos ficticios y registrar el recorrido
en Chromium. Actualizar la documentación de funcionamiento, el roadmap y
el registro de cambios en la entrega. [Controles integrados](../../../README.md#controles-integrados).

## 6. Aprobación del plan y autorización de tareas — 2026-12-02

El usuario respondió «si» a «¿Apruebas el plan para que prepare las tareas y las
pase a revisión técnica independiente?». Quedó aprobado el plan y se autorizó
preparar las [tareas](tasks.md) y delegar la revisión del diseño.

## 7. Revisión técnica independiente del diseño — 2026-12-02

`technical-reviewer` revisó la especificación, el plan y las tareas frente a
la constitución y el funcionamiento de Consultas, Medicamentos y sesión en
la base `ee3bd30`. Contrastó los bloqueos, transacciones y comprobantes con
el código y las pruebas por inspección.

| Hallazgo | Severidad | Tratamiento y verificación prevista |
| --- | --- | --- |
| FEAT028-D01. La cookie puede cambiar de cuenta en otra pestaña antes de que la pantalla se revalide. Una lectura podría mostrar datos de la nueva cuenta y un alta reenviada tras renovar CSRF podría guardarse en ella. | Alta | Exigir la coincidencia entre cuenta autenticada y cuenta de origen de Calendario antes de leer, escribir o recuperar, incluidos los selectores. T08 y T12 cubren la sustitución de cookie y CSRF y comprueban que la otra cuenta no recibe datos ni cambios. |
| FEAT028-D02. Dos fichas sucesivas del mismo nombre, tratamiento y periodo pueden dejar marcas archivadas indistinguibles para un mismo día. | Media | Conservar el instante de registro de la marca y mostrarlo con su acción de corrección. T08 y T12 comprueban que se pueden distinguir y quitar de forma independiente, incluso si coinciden las horas mostradas. |

El mismo revisor verificó el tratamiento de ambos hallazgos por inspección el
2026-12-02 y confirmó que quedaron resueltos en el diseño. La revisión no
dejó hallazgos técnicos pendientes. Las pruebas de aplicación corresponden
a la implementación y su evidencia se registrará en las tareas.

## 8. Plan técnico del ajuste de horarios

Preparado el 2026-12-02 a partir del
[alcance aprobado](spec.md#10-aprobación-del-ajuste-de-horarios--2026-12-02).

### 8.1 Periodos, cambios de horario y tomas confirmadas

- Mantener el UUID y la versión de `MedicationPeriod`. Añadir su zona IANA,
  guardada al crear un periodo o al configurar el horario por primera vez
  en un periodo anterior. Hasta entonces, un periodo anterior usa la zona
  de la consulta para decidir qué día es hoy. La zona guardada se conserva
  al editar y al archivar el periodo.
- Añadir reglas de horario asociadas al periodo. Cada periodo tiene una
  regla inicial con `effective_date = null`. Las siguientes tienen una
  fecha civil de vigencia y se elige la última que comienza en la fecha
  consultada o antes. La regla inicial se aplica dentro de los límites del
  periodo antes del primer cambio. Un índice único por periodo y fecha,
  con nulos no distintos, permite una sola regla inicial y un solo cambio
  por fecha. Cada regla guarda su modalidad `untimed`, `fixed` o
  `interval`, las horas fijas canónicas o el intervalo entero positivo y
  su ancla UTC, según corresponda. Validar el intervalo dentro del rango
  de un entero positivo de PostgreSQL y hacer los cálculos acotados antes
  de construir duraciones o instantes. En un intervalo guardar también la
  fecha y hora locales que ingresó el titular. Las fechas del periodo
  acotan la proyección. Editar solo esas fechas conserva el ancla del
  intervalo. Cambiar la hora de inicio requiere editar el horario.
  [Django 5.2, restricciones únicas](https://docs.djangoproject.com/en/5.2/ref/models/constraints/#django.db.models.UniqueConstraint.nulls_distinct).
- Al aplicar un horario nuevo, validar que su fecha esté dentro del periodo y
  sea hoy o posterior en la zona del periodo. Sustituir las reglas desde esa
  fecha y conservar las anteriores. Si hay una toma marcada con fecha igual
  o posterior, devolver la última fecha marcada para que el titular pueda
  elegir una fecha posterior. El editor avisa de que el nuevo horario se
  aplicará desde esa fecha a la programación posterior. Una corrección de
  fechas del periodo mantiene la validación de marcas fuera del rango y
  la comprobación de solapamientos de la misma ficha.
- Extender `MedicationIntake` con la hora civil programada, el instante UTC
  programado solo para intervalos y su desplazamiento cuando corresponda.
  Para tomas civiles, la base de datos exige unicidad por periodo, fecha y
  hora local, con nulos no distintos para la toma sin hora. Para intervalos
  exige unicidad por periodo e instante UTC, independiente de la fecha civil
  guardada. La API deriva la clave de ocurrencia de esos campos. Las marcas
  conservan la fecha, hora y desplazamiento que mostró Calendario al
  guardarlas. `recorded_at` sigue siendo el instante técnico de guardado.
  La eliminación de la ficha conserva esas marcas y las correcciones quitan
  una sola. El mes y el día de un periodo archivado se leen desde las marcas
  que conserva.
- Después de `health.0011_calendar`, la migración añade los campos y las
  reglas y asigna «Sin hora» a los periodos y marcas anteriores. Se conservan
  fechas, versiones, vínculos, etiquetas archivadas y comprobantes previos,
  incluida la recuperación de sus UUID. La nueva unicidad admite varias
  tomas de un día después de migrar. Se verifica el avance con datos ficticios
  de la versión anterior, incluidos periodos archivados.

### 8.2 Cálculo de las tomas del mes y el día

- Proyectar dentro del rango civil solicitado y de los límites del periodo
  y de cada regla. Las horas fijas se proyectan como horas civiles,
  incluidas las que coinciden con un salto del reloj. Se muestran con la
  hora configurada y se confirman por la fecha civil. El intervalo resuelve
  la primera fecha y hora local con la validación de Consultas. Se rechaza
  una primera hora inexistente y se guarda la primera ocurrencia de una
  hora repetida junto con el desplazamiento que se mostrará al confirmar.
  [Validación de Consultas](../../../src/backend/apps/health/appointment_dates.py) ·
  [Python 3.13, `ZoneInfo`](https://docs.python.org/3.13/library/zoneinfo.html#using-zoneinfo).
- Para «Cada X horas», avanzar desde el ancla por múltiplos enteros del
  intervalo en UTC. Calcular el primer múltiplo de la ventana solicitada
  mediante división entera. Acotar la ventana UTC con un día de margen a
  cada extremo del rango civil, convertir solo los candidatos de esa ventana
  y filtrar por fecha local. Así se cubren medianoches desplazadas y horas
  repetidas sin recorrer desde el primer día del periodo. Acotar los
  cálculos a las fechas UTC representables antes de construir instantes y
  descartar cada candidato cuya conversión produzca una fecha local fuera
  de los límites, conservando los demás candidatos del día o mes.
  El detalle muestra la hora local y distingue coincidencias usando su
  desplazamiento UTC. [Python 3.13, límites del desplazamiento UTC](https://docs.python.org/3.13/library/datetime.html#datetime.tzinfo.utcoffset).
- Usar una sola lectura de medicamentos por mes o día, con subconsultas
  acotadas a reglas vigentes y marcas de ese rango. Por periodo, recuperar
  la regla vigente al inicio del rango y los cambios posteriores dentro de
  él. Esto conserva la coherencia al cambiar o archivar un periodo mientras
  se lee. Calcular la presencia mensual a partir de las ocurrencias y
  marcas. En la misma lectura recuperar marcas por fecha civil guardada y
  marcas por intervalo cuyo instante UTC esté en la ventana acotada de la
  proyección. Dar prioridad a una marca por intervalo sobre una nueva
  proyección del mismo instante, incluso si las reglas IANA han cambiado
  y ahora lo sitúan en otra fecha local. Mostrar la marca únicamente bajo
  su fecha y hora civil guardadas y suprimir la ocurrencia reproyectada
  del detalle y del indicador mensual. El detalle
  permite editar un periodo que cubre esa fecha incluso cuando su intervalo
  cae en días distintos.
  El estado «Programado» se determina con el día de la zona del periodo.
  Una marca existente conserva prioridad sobre el estado calculado.
  [Django 5.2, subconsultas de PostgreSQL](https://docs.djangoproject.com/en/5.2/ref/contrib/postgres/expressions/#arraysubquery-expressions).

### 8.3 Contrato y recuperación

Mantener la verificación de `X-Calendar-Account`, sesión y CSRF. Reusar el
bloqueo por titular para crear, editar fechas, cambiar horarios, marcar,
quitar y archivar. Proyectar o recuperar la toma y verificar que la fecha y la
clave pertenezcan al periodo autenticado antes de cambiarla. Al marcar por
intervalo, comprobar si el instante UTC ya se guardó para ese periodo y
devolver un conflicto con la fecha guardada si difiere de la solicitada.
Para quitar una marca, usar su fecha y clave guardadas aunque la fecha
proyectada haya cambiado. Bajo el mismo bloqueo comparar la versión antes de
actuar. Un cambio confirmado y su
comprobante se guardan juntos. El identificador de la toma y el horario
normalizado forman parte de la huella del comando. El reenvío exacto de un
comando anterior se resuelve antes de comprobar el periodo vigente.

| Ruta bajo `/api/calendar/` | Cambios de contrato |
| --- | --- |
| `GET /day/` | El contrato 2 devuelve periodos activos que cubren el día y periodos archivados con tomas guardadas. Incluye versión, fechas, zona, `today` en esa zona y horario vigente del periodo activo. Cada periodo incluye `intakes` con `occurrence_key`, `local_time`, `utc_offset_seconds`, `status` y `recorded_at`. Los campos ausentes de una toma sin hora son nulos. |
| `POST /medication-periods/` | El contrato 2 agrega `time_zone` y `schedule`. El objeto de horario acepta solo los campos de la modalidad elegida. Las horas fijas se validan como `HH:MM` distintas y un intervalo requiere `interval_hours` y `first_time`. |
| `POST /medication-periods/{id}/` | Edita las fechas conservando el contrato de fechas, versión y comprobante. Antes de guardar mantiene la validación de marcas fuera de rango. |
| `POST /medication-periods/{id}/schedule/` | Registra el nuevo `schedule` desde `effective_date`, con `version` y `operation_id`. Solicita `time_zone` únicamente al configurar por primera vez un periodo anterior. Devuelve 409 con la última fecha marcada si hay tomas en el tramo por cambiar. |
| `POST /medication-periods/{id}/intake/` | El contrato 2 exige `occurrence_key` además de la fecha, versión y acción. Para marcar, valida la ocurrencia proyectada y la unicidad del instante en el periodo. Para quitar, valida la marca guardada de un periodo activo o archivado con su fecha y clave. |
| `GET /operations/{operation_id}/` | Devuelve el comprobante propio. Los comandos de toma del contrato 2 identifican fecha y clave. Una hora inicial repetida devuelve el desplazamiento elegido en el comprobante del alta o del cambio de horario. |

La interfaz actualizada envía `X-Medlink-Calendar-Contract: 2` en las rutas
que usan el nuevo contrato. Las solicitudes anteriores siguen disponibles
para periodos sin horario aún sin zona. Un alta anterior crea su regla
inicial «Sin hora» en la misma transacción. Se conserva la lectura de
comprobantes de la versión anterior y el reenvío exacto de sus comandos.
Si una consulta diaria o una mutación anterior alcanza un periodo que exige
el nuevo contrato, la API devuelve 409 `calendar_refresh_required` con
indicación de recarga. La pestaña con la versión anterior muestra su error
genérico de lectura y permite reintentar. La entrega documenta que en ese
caso debe recargarse la página completa para obtener la versión actualizada.
El indicador mensual conserva su contrato. Comprobar la compatibilidad de
la huella anterior sin incorporar valores implícitos nuevos al comparar
un reenvío.

### 8.4 Interfaz y verificación

Agregar al formulario la modalidad, sus campos y la zona visible. El editor
distingue la acción de editar fechas del periodo y la de cambiar el horario
desde un día. Mostrar las tomas agrupadas por ficha y con controles
independientes. La etiqueta del control incluye medicamento y hora, y el
desplazamiento si se repite. En una toma archivada también incluye la
referencia de guardado para distinguir fichas con el mismo nombre. Reusar
el ciclo de sesión y recuperación de Calendario con un comando por vez.
Tras confirmar, actualizar mes y día.

| Criterios | Verificación prevista |
| --- | --- |
| CA-H01 y CA-H02 | Validar horas fijas, duplicados, intervalos de 8 y 5 horas, un intervalo que deja días sin tomas, inicio y término inclusivos, periodo abierto antiguo y coherencia de día y mes. |
| CA-H03 y CA-H04 | Marcar y quitar 12:00 y 20:00 separadamente. Verificar opciones por fecha, versiones antiguas, cambios con y sin marcas previas y carreras entre marcar, editar y archivar. |
| CA-H05 | Migrar periodos y marcas anteriores activos y archivados. Verificar lectura sin hora, comprobantes previos, alta anterior e incorporación de la regla inicial, y eliminación con dos tomas conservadas. |
| CA-H06 | Probar distintas zonas, cambios de reloj y extremos de los años 1 y 9999 con desplazamientos negativos y positivos. Verificar que se conservan las tomas válidas del rango y que se informa el desplazamiento al confirmar una hora repetida. Simular una reproyección de una marca por intervalo a otra fecha después de un cambio de reglas IANA. |
| CA-H07 | Probar dos cuentas, CSRF, reenvío, respuesta perdida y comprobantes. Reproducir la recarga desde una pestaña con el cliente anterior y verificar que el servidor bloquea las mutaciones incompatibles. Probar que una marca reproyectada conserva una única identidad y se puede quitar desde su fecha guardada. |

Usar las versiones y dependencias vigentes de la sección 5. Ejecutar los
controles integrados, verificar la migración aditiva con PostgreSQL y
recorrer en Chromium el alta de horarios, dos marcas del mismo día, un
intervalo que cruza medianoche y el cambio de horario. Registrar resultados
y actualizar la documentación de Calendario en la entrega.

## 9. Aprobación del plan de horarios y autorización de tareas — 2026-12-02

El usuario respondió «si» a «¿Apruebas el plan para que prepare las tareas y las
pase a revisión técnica independiente?». Quedó aprobado el plan del ajuste y
se autorizó preparar las [tareas](tasks.md#9-tareas-del-ajuste-de-horarios)
y delegar su revisión técnica.

## 10. Revisión técnica independiente del diseño de horarios — 2026-12-02

`technical-reviewer` inspeccionó el alcance, el plan y las tareas del ajuste
junto con Calendario vigente. Consultó la implementación y sus pruebas en
el workspace. La base Git `ee3bd30` es anterior a la entrega inicial.

| Hallazgo | Severidad | Tratamiento y verificación prevista |
| --- | --- | --- |
| H-D01. Una pestaña con el cliente anterior muestra un error genérico al leer horarios con el nuevo contrato. Su reintento repite la lectura anterior. | Media | El plan explicita ese comportamiento y la recarga manual de la página completa. TH11 comprueba la transición con la versión anterior y TH12 incorpora la indicación a la documentación. |
| H-D02. Un instante UTC representable puede desbordar al convertirse a fecha civil en los extremos admitidos. | Media | Se descartan individualmente los candidatos que desbordan en la zona del periodo. TH07 comprueba los dos extremos con otros candidatos válidos en la misma lectura. |
| H-D03. Si una regla IANA cambia, un mismo instante programado puede proyectarse en una segunda fecha civil. La marca original debe seguir visible y admitir corrección. | Media | La identidad por intervalo es única por periodo e instante UTC. La marca conserva fecha y hora, excluye una segunda proyección del mismo instante y se puede quitar por su identidad persistida. TH07 simula el cambio y comprueba lectura, indicador, unicidad y corrección. |

El mismo revisor confirmó por inspección el tratamiento de los tres hallazgos
el 2026-12-02. El seguimiento de diseño concluyó sin hallazgos pendientes.
Las verificaciones de aplicación quedaron incorporadas en las tareas del ajuste.
