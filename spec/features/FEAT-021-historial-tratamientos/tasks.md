# FEAT-021 — Tareas de historial por tratamientos

Estado: Aprobado. 20/20 tareas base y 10/10 de color completadas.
Aprobación de las 20 tareas: Usuario, 2026-11-23, sección 5.
Revisión final y cierre: Usuario, 2026-11-23, sección 11.
Fecha de preparación: 2026-11-23.
Fuentes: [especificación](spec.md) y [plan técnico](plan.md), aprobados el 2026-11-23.
Autorización de preparación: [plan, sección 6](plan.md#6-aprobación-del-plan-y-autorización-de-tareas--2026-11-23).

Las 20 tareas registran el trabajo aprobado. Las comprobaciones usan cuentas
y documentos ficticios en el entorno aislado definido en el plan.
La [revisión independiente del diseño](plan.md#7-revisión-independiente-del-diseño-sdd--2026-11-23)
precede a la aprobación humana para implementar. T19 corresponde a la
revisión posterior del código y la evidencia. T20 requiere la aprobación
final del usuario.

## 1. Persistencia, consultas y API

- [x] **T01 — Añadir tratamientos y asociaciones en Salud.**

  Dependencias: ninguna.

  Resultado observable. La migración aditiva crea las dos tablas vacías con
  titular, nombre, clave de comparación, versión y datos de creación en el
  tratamiento. PostgreSQL impide duplicar el nombre normalizado o el UUID
  de creación dentro de una cuenta y el par tratamiento/documento. La tabla
  de asociaciones tiene un índice por documento y ambas referencias están
  protegidas.

- [x] **T02 — Verificar la migración sobre datos previos.**

  Dependencias: T01.

  Resultado observable. Desde el esquema anterior, la migración conserva
  documentos, resultados y referencias de informes de las cuentas ficticias.
  Las dos tablas quedan vacías, las restricciones rechazan duplicados y
  modelos y migraciones quedan alineados.

- [x] **T03 — Implementar creación, renombrado y recuperación de creación.**

  Dependencias: T01.

  Resultado observable. El servicio recorta y valida los nombres, aplica la
  normalización del plan, preserva el nombre visible y bloquea la cuenta activa
  en la transacción. La creación repetida con clave y nombre compatibles
  devuelve el tratamiento vigente. Se rechaza la reutilización incompatible
  y el renombrado con versión anterior. La recuperación por UUID queda
  limitada al titular.

- [x] **T04 — Implementar comandos y lectura de pertenencia.**

  Dependencias: T01.

  Resultado observable. El servicio resuelve un tratamiento propio y un
  documento propio guardado. Una sola consulta devuelve la versión y si el
  vínculo existe. Fijar pertenencia exige la versión observada. Una solicitud
  que ya coincide con el estado vigente conserva la versión, un cambio real
  la incrementa y una versión obsoleta genera conflicto. Quitar un vínculo
  conserva el original y las asociaciones del mismo documento a otros grupos.

- [x] **T05 — Obtener tratamientos y documentos con su estado.**

  Dependencias: T01.

  Resultado observable. Las consultas privadas obtienen tratamientos con
  recuentos, documentos de un grupo, candidatos para agregar y «Sin tratamiento».
  Usan únicamente vínculos propios y documentos guardados, con el orden y las
  proyecciones del plan. La versión que entrega el detalle corresponde al
  mismo estado de organización que su página y recuento. La fila de cada
  documento contiene su estado de procesamiento y el número de informes
  aceptados. Se usan consultas por conjunto y
  subconsultas, con una fila por documento y sin abrir originales.

- [x] **T06 — Consultar informes aceptados por documento.**

  Dependencias: T01.

  Resultado observable. Para un documento propio guardado se obtienen
  resúmenes paginables de informes aceptados, con identificador, título,
  autoría y fecha, en el orden del plan. Los informes siguen abriéndose
  mediante el detalle privado de Informes.

- [x] **T07 — Exponer las rutas privadas del plan.**

  Dependencias: T03, T04, T05 y T06.

  Resultado observable. Las siete rutas relativas a `/api/history/` aplican
  sesión, CSRF en comandos, tipos estrictos, respuestas JSON y `no-store`.
  Distinguen validación, conflicto, página inválida, recurso no disponible
  y fallo de servicio. Las listas usan páginas de veinte. El recurso ajeno,
  inexistente o mal formado recibe la misma respuesta de no disponible.
  La cronología sigue respondiendo en la raíz de la API.

- [x] **T08 — Verificar reglas y contratos en PostgreSQL.**

  Dependencias: T02 y T07.

  Resultado observable. Las pruebas cubren dos cuentas, documentos compartidos
  y recibidos, recursos no guardados, sesión, CSRF, recuentos y respuestas
  privadas. Verifican nombres duplicados y equivalentes Unicode, varios grupos
  por documento, repetición, retiro, versión obsoleta y carreras con dos
  conexiones, incluida la coherencia entre versión y pertenencia o lista
  ante un cambio concurrente. Con más de veinte elementos comprueban páginas
  completas, empates y fechas ausentes. Cubren procesamiento, solo informes
  aceptados, procedencia y regresión de la API cronológica.

## 2. Navegación e interfaz

- [x] **T09 — Incorporar las rutas protegidas y conservar la cronología.**

  Dependencias: ninguna.

  Resultado observable. El acceso desde el dashboard llega al índice de
  `/historial`. Las rutas del plan admiten enlace directo, recarga y
  Atrás/Adelante. `/historial/cronologia` conserva la consulta existente, y
  `/historial?page=N` recupera la página cronológica correspondiente.
  Los enlaces a página anterior, siguiente y primera apuntan a la cronología.

- [x] **T10 — Implementar la lectura privada en el cliente.**

  Dependencias: T07 y T09.

  Resultado observable. El cliente valida las respuestas de las consultas
  y los metadatos de paginación. Cada vista distingue carga, vacío, error
  y página inválida. La navegación cancela o descarta lecturas obsoletas.
  Los datos y las selecciones se retiran al cambiar de cuenta o ante una
  sesión incierta.

- [x] **T11 — Integrar escrituras y recuperación de estado.**

  Dependencias: T07 y T09.

  Resultado observable. Las operaciones usan `privateWrite` y aplican la
  respuesta solo en la vista vigente. Un conflicto o una respuesta incierta
  consulta el recurso exacto. La creación conserva el UUID cuando se
  reintenta de forma explícita. Renombrado y pertenencia requieren la versión
  comprobada y otro envío explícito. Un fallo de recuperación ofrece
  reintentar la lectura y mantiene bloqueado otro envío de ese cambio.

- [x] **T12 — Construir el índice de tratamientos.**

  Dependencias: T10 y T11.

  Resultado observable. El índice muestra nombre y cantidad por grupo,
  accesos a «Sin tratamiento» y «Cronología», y permite crear un grupo
  vacío. El formulario presenta validación y estado guardado. Con más de
  una página se pueden recorrer todos los tratamientos desde la vista.

- [x] **T13 — Construir el detalle de tratamiento y su selector.**

  Dependencias: T10 y T11.

  Resultado observable. Al abrir un grupo se muestran sus documentos y
  sus estados. Se puede renombrar, agregar un documento desde el selector
  paginado y quitar un vínculo. Después de guardar se consultan los datos
  afectados. Si `invalid_page` indica que una página posterior se vació,
  se consulta la primera para obtener el conteo y volver a la última
  disponible. Se distingue ese caso de un recurso no disponible o un fallo.

- [x] **T14 — Construir «Sin tratamiento».**

  Dependencias: T10 y T11.

  Resultado observable. La vista distingue el conjunto vacío de un fallo.
  Permite recorrer los documentos sin vínculo y elegir un tratamiento existente
  de una lista paginada. Obtiene la versión del tratamiento elegido antes
  de asociar. El recuento y la lista se actualizan después de comprobar la
  operación, con la misma recuperación de página inválida que el detalle.

- [x] **T15 — Conectar las tarjetas con originales, resultados e informes.**

  Dependencias: T10, T13 y T14.

  Resultado observable. Desde cada tarjeta se abre el detalle documental y
  su descarga vigente. Cuando existen, se enlaza a resultados confirmados
  y a la lista paginada de informes aceptados, con autoría y acceso al detalle
  de cada informe. Se identifican el estado de los documentos y las fechas
  sin alterar la procedencia.

- [x] **T16 — Verificar interfaz, rutas y recuperación de sesión.**

  Dependencias: T12, T13, T14 y T15.

  Resultado observable. Las pruebas cubren altas, renombrado, asociación,
  retiro y estado actualizado, incluido el último elemento de una página.
  Comprueban el retorno con un conteo recién consultado y el caso en que
  otra reducción concurrente invalida también el destino calculado.
  Cubren estados vacíos y de error, confirmación perdida, conflicto,
  respuestas tardías tras navegación, cierre, cambio de cuenta y `pagehide`.
  Verifican enlaces vigentes, foco, controles con teclado y compatibilidad
  de la cronología, incluidos sus enlaces de paginación y retorno al inicio
  de la cronología.

## 3. Verificación integrada, documentación y entrega

- [x] **T17 — Ejecutar el recorrido integrado y los controles.**

  Dependencias: T08 y T16.

  Resultado observable. El proyecto aislado usa PostgreSQL y datos ficticios
  para comprobar migración, persistencia tras recarga y otra sesión,
  permisos, concurrencia y recuperación. Con un original inaccesible se
  comprueba que el fallo se informa y el vínculo permanece consultable.
  Verificar desarrollo y preview a 360 y 1280 px con navegación, teclado,
  foco y títulos largos. Registrar resultados y limitaciones junto a los
  controles del [README](../../../README.md#controles-integrados).

- [x] **T18 — Actualizar documentación y registrar evidencia.**

  Dependencias: T17.

  Resultado observable. La documentación explica consultas, estados,
  permisos, recuperación y navegación. El registro de evidencia contiene
  comandos, entorno, resultados, fallos y límites. Actualizar roadmap,
  índices y changelog con el avance comprobado.

- [x] **T19 — Revisar código, pruebas y evidencia de forma independiente.**

  Dependencias: T18.

  Resultado observable. `technical-reviewer` contrasta implementación y
  resultados con los documentos aprobados. Su informe, el tratamiento de
  hallazgos y el seguimiento quedan en estas tareas, según la
  [guía del proyecto](../../../docs/development/technical-review.md).

- [x] **T20 — Registrar revisión final y cierre.**

  Dependencias: T19.

  Resultado observable. Se presenta al usuario el recorrido, las verificaciones
  y sus límites. Después de la aprobación final expresa, registrar fecha,
  completar la última tarea y actualizar el estado de FEAT-021.

## 4. Cobertura de criterios de aceptación

| Criterio | Tareas principales |
|---|---|
| CA-01 | T05, T07, T09, T12, T17 |
| CA-02 | T01, T03, T07, T08, T11, T12, T13, T16 |
| CA-03 | T05, T07, T08, T10, T13, T17 |
| CA-04 | T01, T04, T07, T08, T11, T13, T14, T16 |
| CA-05 | T02, T04, T05, T08, T14, T16, T17 |
| CA-06 | T05, T06, T07, T08, T15, T16, T17 |
| CA-07 | T07, T08, T09, T16, T17 |
| CA-08 | T03, T04, T05, T06, T07, T08, T17 |
| CA-09 | T07, T10, T11, T16, T17 |
| CA-10 | T03, T04, T07, T10, T11, T14, T16, T17 |
| CA-11 | T09, T12, T13, T14, T15, T16, T17, T18, T19, T20 |

## 5. Aprobación de tareas y autorización de implementación — 2026-11-23

El usuario respondió «apruebo, marca e implementa» a la entrega de las 20
tareas y de la revisión independiente del diseño. Se registran su aprobación
y la autorización para implementar y verificar el alcance aprobado.

## 6. Evidencia de implementación — 2026-11-23

- T01–T08. Migración aditiva de Salud 0005, comandos con versión,
  proyecciones privadas y rutas bajo `/api/history/`. PostgreSQL aislado
  comprobó conservación de documento, laboratorio e informe aceptado,
  idempotencia, pertenencia múltiple y carreras con dos conexiones. Una
  versión antigua no sobrescribe un cambio simultáneo. Un fallo de
  descarga conserva el vínculo y el antecedente confirmado.
- T09–T16. Índice, detalle, selector, «Sin tratamiento», informes y
  cronología enlazados. Vitest cubre el ciclo de los vínculos, el reintento
  de creación con la misma clave, la respuesta perdida, el conflicto de
  nombre, la página que desaparece, el cambio de cuenta y `pagehide`.
- T17–T18. Recorrido con dos cuentas ficticias en Chromium, desarrollo y
  preview a 360 y 1280 px. Sin desbordamiento horizontal en ocho mediciones.
  Se verificaron recarga, navegación, PDF, informe aceptado y aislamiento.
  Contratos y funcionamiento en el [módulo de Historial](../../../docs/modules/history.md).
  [Resultados y capturas](../../../docs/evidence/FEAT-021/README.md).

Pasaron las suites completas de backend (624 pruebas) y frontend (327),
controles y build. Las comprobaciones posteriores pasaron 7 pruebas de
tratamientos en PostgreSQL y 23 de Historial en Vitest. Se conserva el
alcance y los resultados de cada corrida en la evidencia.

La instancia local de desarrollo quedó con Salud 0005 aplicada. Se comprobó
que era la única migración pendiente y que `migrate --check` pasó después.

Tras las comprobaciones y la revisión independiente se completaron 19/20
tareas. El cierre requiere revisión final del usuario.

## 7. Revisión independiente de implementación — 2026-11-23

`technical-reviewer` inspeccionó el árbol de FEAT-021 frente a `993c214`,
incluidos código nuevo, migración, pruebas y evidencia. Contrastó el alcance
aprobado, los permisos, la procedencia, la concurrencia y el recorrido. La
revisión usó el sandbox heredado y fue por inspección, sin editar el árbol
ni volver a ejecutar suites.

| Hallazgo | Tratamiento |
|---|---|
| REV-021-IMP-01 · Media | «Sin tratamiento» podía mezclar un recuento anterior y una página de filas posterior. Las listas nuevas cuentan y seleccionan filas en una misma sentencia PostgreSQL. Agregada una prueba que intercala una asociación desde otra conexión cuando desaparece la segunda página. |
| REV-021-IMP-02 · Media | Abrir, guardar o cerrar editores podía desmontar el control enfocado. El foco pasa al editor o selector y se devuelve a un control visible al cerrar, guardar o quitar. Verificado con Vitest y con Enter/Tab en Chromium a 360/1280 px. |

La revisión inicial no encontró hallazgos altos o críticos. La verificación
posterior cubre solo el código y las pruebas afectados por los ajustes.
Pasaron 79 pruebas de Salud e Informes en PostgreSQL, 23 de Historial en
frontend, controles estáticos, comprobaciones de migraciones y build.
Se repitieron los cuatro recorridos y las ocho mediciones en Chromium.

El seguimiento confirmó resueltos REV-021-IMP-01 y REV-021-IMP-02.
Identificó REV-021-IMP-03, de severidad baja. Si la recuperación manual
confirmaba que una creación no estaba guardada, el formulario persistía
y el botón enfocado desaparecía. El formulario devuelve el foco al nombre
cuando recupera la posibilidad de reenviar. Se comprobó con Vitest y
una [simulación de interrupción con Enter y Tab](../../../docs/evidence/FEAT-021/focus-recovery.json).

`technical-reviewer` confirmó también resuelto REV-021-IMP-03 y no encontró
observaciones pendientes en el alcance del seguimiento. T19 queda completa.

## 8. Cuadrícula del índice — 2026-11-23

El ajuste visual solicitado aplica al índice de tratamientos. Toda la
tarjeta enlaza al detalle. El nombre completo identifica el enlace y
el recuento se comunica como descripción. Las tarjetas cuadradas ganan
altura cuando el nombre necesita más espacio para leerse completo.

Pasaron 23 pruebas de Historial, formato, tipos, lint y build. Cuatro
recorridos en Chromium con datos ficticios verificaron las dimensiones,
dos nombres largos con el mismo comienzo y finales distintos, navegación por toque o clic fuera del texto y Enter, vuelta al índice
y ancho adaptable a 360/1280 px. [Evidencia](../../../docs/evidence/FEAT-021/README.md#cuadrícula-de-tratamientos--2026-11-23).

La elección persistente de color se registra como ampliación
en [la especificación](spec.md#10-ampliación-de-presentación-y-color--2026-11-23).
[Su plan](plan.md#8-plan-de-color-por-tratamiento--2026-11-23) fue aprobado el 2026-11-23.
FEAT-021 conserva pendiente la revisión final.

La revisión independiente identificó REV-021-VIS-01, de severidad baja.
Dos nombres largos quedaban indistinguibles al recortar sus finales.
El ajuste inicial de tamaño todavía permitía solapamientos en Chromium.
El ajuste final usa una base cuadrada y permite que el contenido aumente
la altura sin recortar el nombre. Las mediciones se repitieron en desarrollo
y preview a 360/1280 px.
`technical-reviewer` confirmó resuelto el hallazgo y no identificó
observaciones pendientes en el alcance de la cuadrícula.

## 9. Tareas de color por tratamiento — 2026-11-23

Estado de la ampliación: implementada y verificada. Revisión técnica completa.
Las diez tareas C01–C10 se aprobaron el 2026-11-23. Se derivan de la
[especificación](spec.md#10-ampliación-de-presentación-y-color--2026-11-23)
y del [plan aprobado](plan.md#8-plan-de-color-por-tratamiento--2026-11-23).
La aprobación del plan consta en su sección 8. Los identificadores C
corresponden a la ampliación. Las tareas base conservan sus casillas, y
el cierre requiere la revisión final del usuario.

La [revisión independiente del diseño](plan.md#revisión-independiente-del-diseño-de-color)
confirmó resueltas las dos observaciones. Las ejecuciones y mediciones
corresponden a la implementación.

- [x] **C01 — Guardar el color en Salud y migrar tratamientos existentes.**
  Sin dependencias. Añadir `color` al tratamiento, con catálogo de seis
  valores y restricción en PostgreSQL. La migración aditiva asigna
  `neutral` a los tratamientos existentes y conserva nombres, versiones,
  identificadores de creación y asociaciones.

- [x] **C02 — Incorporar el color al servicio de creación.**
  Depende de C01. Validar catálogo, usar neutro cuando se omite y guardar el
  valor elegido. Conservar la huella antigua para neutro. Para otro color,
  incluir el color y el nombre visible recortado en la huella con el formato
  del plan. El mismo identificador y contenido recuperan el tratamiento
  vigente aunque después se haya recoloreado. Cambiar el contenido en ese
  identificador produce conflicto.

- [x] **C03 — Exponer la lectura y edición privadas del color.**
  Depende de C01 y C02. Las respuestas privadas de tratamientos incluyen
  `color`. Alta admite el campo opcional y la ruta de color acepta solo
  `color` y `version`. El servicio resuelve al titular y aplica bloqueo y
  versión. Cambiar incrementa la versión, repetir con la versión actual
  conserva la versión y la versión anterior da conflicto. Renombrar y
  asociar documentos mantienen el color. Conservar sesión, CSRF, `no-store`
  y errores de recurso no disponible.

- [x] **C04 — Verificar compatibilidad, permisos y concurrencia en backend.**
  Depende de C03. En PostgreSQL aislado comprobar migración aditiva,
  restricción, los seis colores, alta anterior sin color creada antes de
  migrar con su huella original, reutilización
  compatible e incompatible y recuperación tras recolorear. Comprobar
  versión obsoleta y que un cambio de nombre o vínculo no pueda sobrescribir
  el color. Verificar aislamiento de dos cuentas, operaciones sin CSRF y
  valores fuera del catálogo. Confirmar que guardar el mismo color con
  versión vigente conserva esa versión.

- [x] **C05 — Extender el cliente privado de tratamientos.**
  Depende de C03. Validar el campo del catálogo en cada representación que
  consume el cliente. Enviar el color al crear o cambiar, recuperar una alta
  o el detalle por las rutas vigentes y conservar errores de sesión,
  validación, conflicto y respuesta incierta.

- [x] **C06 — Incorporar el selector y la vista previa al alta.**
  Depende de C05. «Nuevo tratamiento» conserva el foco inicial en el nombre.
  «Elegir color» abre el selector de radio con los seis nombres y muestras y
  enfoca la opción seleccionada. Al cerrarlo, devuelve el foco a ese control.
  La vista previa cambia con el borrador. Al confirmar, el
  índice pinta el color devuelto por el servidor. Cancelar descarta el
  borrador. Reintentar el mismo nombre y color conserva el identificador
  de creación. Si la recuperación del alta devuelve el grupo con otro
  color, mostrar su nombre y color vigentes y enlazar al detalle para
  permitir el cambio explícito con la versión actual.

- [x] **C07 — Permitir cambiar y restablecer el color en el detalle.**
  Depende de C05 y C06. Reutilizar el selector en «Cambiar color», con
  el valor confirmado como punto de partida y opción neutra. Usar la
  versión observada y el coordinador de sesión. Ante fallo incierto o
  conflicto, contrastar el detalle recuperado y pedir otra acción explícita
  si el valor difiere. Cancelar conserva el color anterior. Al abrir se
  enfoca la opción seleccionada y al cerrar o guardar se vuelve al disparador.

- [x] **C08 — Aplicar la paleta y verificar la interfaz.**
  Depende de C06 y C07. Usar la misma correspondencia local de colores en
  tarjetas y vista previa. La tarjeta completa sigue siendo un enlace y
  conserva nombre completo y recuento. Las pruebas de interfaz cubren
  elección con flechas, cancelación, restablecimiento, respuesta perdida,
  conflicto, foco de alta y edición, activación de la tarjeta con teclado
  y descarte del borrador al cambiar de cuenta o perder la sesión.
  Incluir una alta con respuesta perdida y otro color al consultar su
  identificador. Mostrar el valor consultado y comprobar que recuperar el
  alta no cree otro grupo, sobrescriba el color ni confirme el solicitado.

- [x] **C09 — Ejecutar el recorrido integrado y registrar evidencia.**
  Depende de C04 y C08. En el entorno ficticio asignar colores distintos
  a dos tratamientos, recargar, comprobarlos en otra sesión y modificar
  solo uno conservando sus vínculos y recuentos. Verificar el contraste
  del texto y de los indicadores de selección y foco con los umbrales
  del plan, en toda la paleta a 360 y 1280 px. Ejecutar
  controles, suites pertinentes y build. Actualizar la documentación
  modular y registrar resultados y límites.

- [x] **C10 — Obtener revisión independiente de la implementación.**
  Depende de C09. Registrar el informe de `technical-reviewer` sobre
  código, pruebas y evidencia, junto con el tratamiento y seguimiento
  de los hallazgos. La revisión final del usuario corresponde al cierre.

| Criterio | Tareas principales |
|---|---|
| CA-C01 | C01, C02, C03, C04, C06, C07, C09 |
| CA-C02 | C02, C03, C04, C05, C06, C07, C08, C09 |
| CA-C03 | C06, C07, C08, C09 |
| CA-C04 | C01, C03, C04, C05, C07, C08, C09, C10 |

### Aprobación de tareas de color — 2026-11-23

El usuario respondió «si» a la solicitud de aprobar las tareas y autorizar
la implementación del selector de color. Se registra la autorización para
implementar y verificar las tareas C01–C10.

### Evidencia de implementación del color — 2026-11-23

- C01–C04. Salud 0006 añade la preferencia y su restricción. Pasaron 87
  pruebas de Salud e Informes en PostgreSQL aislado, incluidas migración
  anterior, privacidad, reintentos, versiones y no-op. Pasaron Ruff,
  comprobación Django y coherencia de migraciones.
- C05–C08. El selector y el tablero muestran el estado confirmado, con
  recuperación de creación o edición y foco en los controles. Pasaron
  332 pruebas de frontend, formato, tipos, lint y build. El ajuste final
  de estilos pasó las 27 pruebas de Historial, formato, lint y build.
- C09. Cuatro recorridos en Chromium a 360 y 1280 px, en desarrollo y
  preview. Se probaron seis colores con teclado, nueva sesión, enfoque,
  cancelación y conservación de vínculos, con mejores valores que los
  umbrales del plan. [Evidencia](../../../docs/evidence/FEAT-021/README.md#color-por-tratamiento--2026-11-23).
- En la instancia local se verificó que Salud 0006 era la única migración
  pendiente. Se aplicó y pasó `migrate --check`. Las pruebas se hicieron
  en instancias aisladas con datos ficticios.

### Revisión independiente del color — 2026-11-23

`technical-reviewer` contrastó la especificación, el plan y las tareas
aprobadas con el código, las pruebas y la evidencia. Revisó migración,
compatibilidad, privacidad, concurrencia y accesibilidad del selector.

| Hallazgo | Tratamiento |
|---|---|
| COLOR-01 · Media | El aviso pide revisar el color guardado. Solo el detalle muestra ese color y usa la versión de la misma consulta. La prueba simula dos lecturas con colores y versiones diferentes y exige otro envío explícito con la versión correspondiente al color mostrado. |
| COLOR-02 · Baja | Si se rechaza el guardado, el foco vuelve a la opción de radio elegida. Chromium comprobó el rechazo demorado tras iniciar sesión, la conservación del color y el reintento explícito con Enter. [Evidencia](../../../docs/evidence/FEAT-021/rechazo-color.json). |
| COLOR-03 · Baja | La prueba de PostgreSQL inicia sesión por la API, comprueba `csrf_failed` y consulta de nuevo el color y la versión. |
| COLOR-04 · Baja | Las pruebas con el selector abierto esperan el formulario de inicio de sesión o la respuesta de detalle no disponible de la otra cuenta. Comprueban que se retira el borrador y que no hay escrituras. Se agregó también la recuperación de una edición con respuesta perdida. |

En el seguimiento, `technical-reviewer` confirmó resueltos los cuatro
hallazgos y no reportó otros dentro del alcance revisado. Pasaron las 87
pruebas de Salud e Informes en PostgreSQL, los controles del backend y las
336 de frontend, incluidas las 31 de Historial, con formato, tipos, lint y
build. La revisión final del usuario sigue pendiente en T20.

## 10. Ajuste del selector en revisión final — 2026-11-23

Solicitud directa del usuario en revisión: círculo con color actual, paleta
al activarlo y guardado automático tras elegir. Se aplica dentro de FEAT-021.
[Alcance](spec.md#11-selector-compacto-con-guardado-al-elegir--2026-11-23) ·
[Plan](plan.md#9-selector-compacto-con-guardado-al-elegir--2026-11-23).

- [x] Sustituir los dos controles de color por un selector compacto con
  cinco alternativas, cierre por teclado y foco visible. Comprobar cero
  escrituras al abrir, recorrer o cerrar con Escape, y retorno del foco al
  círculo tras elegir en el alta.
- [x] Guardar la elección en el detalle al activar una opción. En el alta,
  esperar «Crear tratamiento» para escribir. Comprobar un solo POST por
  activación en el detalle. Si falla la consulta de recuperación, bloquear
  opciones, comprobar mediante GET y usar la versión recuperada solo tras
  una nueva selección explícita.
- [x] Verificar el recorrido con pruebas y Chromium a 360 y 1280 px.
  Registrar la revisión independiente y actualizar la documentación de uso.

Pasaron 337 pruebas de frontend, incluidas las 32 de Historial, lint,
formato, tipos y build. Chromium verificó el guardado, el uso con teclado,
el foco y la persistencia a 360 y 1280 px con datos ficticios.
[Evidencia](../../../docs/evidence/FEAT-021/README.md#selector-compacto-y-guardado-al-elegir--2026-11-23).

`technical-reviewer` identificó COMPACTO-01, de severidad media. Tras una
recuperación válida seguida de un refresco fallido, el círculo podía
mostrar el color anterior. Se conserva la proyección recuperada y se
enfoca «Consultar de nuevo» si el detalle queda desactualizado. La
regresión verificó el estado y un nuevo envío versionado únicamente tras
otra elección. El seguimiento confirmó el hallazgo resuelto. T20 queda
pendiente de revisión final del usuario.

En el ajuste visual solicitado el mismo día, el círculo incorporó un
ícono de paleta en el color elegido. Pasaron las 32 pruebas de Historial,
los controles y el build. Chromium verificó el ícono y la interacción en
móvil y escritorio. `technical-reviewer` cerró la revisión visual sin
hallazgos.

## 11. Revisión final y cierre — 2026-11-23

Tras revisar el selector actualizado, el usuario respondió «me gusta como
se ve, vamos a hacer los commit a github». Se registra la revisión final
de FEAT-021 y la autorización para crear y publicar los commits.
Quedaron completadas las 20 tareas base, las 10 de color y las tres del
ajuste compacto. La revisión técnica de cada ajuste concluyó sin hallazgos
pendientes. La [evidencia](../../../docs/evidence/FEAT-021/README.md) reúne
las suites, controles y recorridos con datos ficticios.
