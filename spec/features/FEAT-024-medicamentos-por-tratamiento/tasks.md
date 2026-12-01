# FEAT-024 — Tareas de Medicamentos por tratamiento

Preparadas y aprobadas el 2026-11-30. Véase la sección 5.
Fuentes aprobadas el 2026-11-30. [Especificación](spec.md) y [plan técnico](plan.md).
Autorización de preparación. [Aprobación del plan](plan.md#7-aprobación-del-plan--2026-11-30).
Revisión de diseño completada. [Informe y resolución](plan.md#8-revisión-independiente-de-diseño--2026-11-30).

## 1. Salud y API privada

- [x] **T01 — Crear el modelo y la migración de medicamentos.**

  Sin dependencias. Añadir `TreatmentMedication` con titular, tratamiento
  obligatorio, nombre, clave Unicode, versión, fecha técnica de creación y
  datos de la operación de alta. Revisar la migración aditiva y las restricciones
  de nombre por tratamiento, clave de operación por titular y versión positiva.
  Verificar la actualización desde el esquema anterior con tratamientos y
  respuestas de perfil ficticias, cuyos datos y vínculos se deben conservar.

- [x] **T02 — Implementar la consulta propia y su proyección.**

  Depende de T01. Filtrar por titular del registro y del tratamiento en la
  lista, el detalle y la recuperación del alta. Devolver solo `id`, `name`,
  `version` y `treatment` con `id` y `name`. Cargar el nombre vigente del
  tratamiento junto con las fichas y el recuento. Comprobar paginación de
  veinte, orden estable y que el número de consultas evita crecer por ficha.

- [x] **T03 — Implementar el alta transaccional e idempotente.**

  Depende de T01 y T02. Derivar el titular de la sesión, bloquear la cuenta
  activa y validar el tratamiento propio y el nombre según el plan. El mismo
  UUID de operación y huella devuelve el registro vigente. Un contenido
  diferente con la misma clave produce `operation_conflict`. Rechazar nombres
  equivalentes dentro de un tratamiento y aceptar el mismo nombre en otro.

- [x] **T04 — Implementar la edición versionada.**

  Depende de T01 a T03. Bajo el mismo bloqueo, validar el registro propio,
  el tratamiento elegido, la unicidad del nombre y la versión observada.
  Un cambio efectivo incrementa la versión y conserva la identidad y huella
  del alta. Una edición con versión obsoleta devuelve `version_conflict` y
  conserva el último estado confirmado. Un envío igual con versión vigente
  conserva la versión.

- [x] **T05 — Exponer lista, detalle y recuperación.**

  Depende de T02 a T04. Registrar `/api/history/medications/`, el recurso por
  `id` y la recuperación por `operation_id`. Validar cuerpos y UUID, comprobar
  sesión y CSRF, y aplicar `no-store`. Usar los estados HTTP y códigos del plan
  para altas, repeticiones, validación, conflictos, indisponibilidad, recursos
  y páginas. El selector reutilizará el listado existente de tratamientos.

- [x] **T06 — Verificar privacidad y continuidad de datos.**

  Depende de T05. Con dos cuentas ficticias, verificar sesión ausente, CSRF,
  listas y enlaces directos propios, lectura y cambios ajenos rechazados,
  tratamiento ausente o ajeno y recuperación de alta ajena. Comprobar que
  un mismo UUID de alta en dos cuentas recupera la ficha de cada titular.
  Verificar el alcance de los permisos de compartición y de visibilidad del
  perfil y que editar cualquiera de los dos recorridos conserva los datos del
  otro. Incluir paginación, renombre del tratamiento y la comprobación de la
  migración de T01.

- [x] **T07 — Verificar conflictos y reintentos en PostgreSQL.**

  Depende de T05. Con conexiones separadas, probar altas simultáneas con la
  misma operación y con claves distintas para el mismo par nombre/tratamiento.
  Comprobar un único registro, y que dos ediciones concurrentes desde la misma
  versión conservan un solo cambio confirmado. Cubrir comprobación del alta
  por UUID, reintento tras una respuesta perdida, conflicto al cambiar su
  contenido y recuperación después de una edición posterior. Comprobar que el
  recorte del nombre quita U+0085 en los extremos, conserva U+FEFF y produce
  la misma huella para nombres equivalentes por el recorte acordado.

## 2. Navegación y pantalla

- [x] **T08 — Habilitar los accesos a Medicamentos.**

  Sin dependencias de backend para la configuración de la ruta. Registrar
  `/medicamentos` en la composición privada. Apuntar a esa ruta la tarjeta y
  el menú de Inicio y respetar el estado de la sesión. Conservar la fuente del
  indicador «Entradas declaradas», el Resumen de salud y el editor del perfil.

- [x] **T09 — Presentar las fichas con el patrón de Exámenes.**

  Depende de T05 y T08. Crear el adaptador con validación de datos y la lista
  de pantalla completa, paginada por `?pagina=N`. Mostrar recuento, nombre y
  enlace al tratamiento vigente, con «Editar medicamento» en cada ficha.
  Cubrir estado inicial, primera página vacía, página inválida, errores de
  lectura y reintento. Al montar o cambiar de página, llevar el foco al
  encabezado según el patrón de Exámenes.

- [x] **T10 — Implementar el formulario y el selector de tratamiento.**

  Depende de T05 y T09. Permitir registrar y editar con nombre y tratamiento
  obligatorios. Tomar las opciones paginadas de Historial, conservar la
  selección al cambiar de página y mostrar el tratamiento actual al editar.
  Distinguir una consulta fallida de una lista de opciones vacía, con acceso
  a Historial para crear el primer tratamiento. Comunicar errores de campo
  y comprobar el foco al abrir, cancelar y guardar. Aplicar el recorte del
  plan al validar nombres recibidos en fichas y opciones.

- [x] **T11 — Integrar guardado, recuperación y vigencia de sesión.**

  Depende de T09 y T10. Usar el flujo privado de escritura y evitar dobles
  envíos. Ante un resultado incierto, comprobar la ficha por su UUID o la
  clave de alta según el plan. Usar el nombre recortado con la regla del plan
  para comparar la ficha devuelta con el envío, tanto al guardar como al
  recuperar. Mostrar los datos vigentes y exigir revisión cuando difieran del
  envío. Conservar la clave al reintentar el alta tras un 404 y ofrecer
  «Comprobar guardado» si falla la lectura. Tras un alta
  confirmada, actualizar la primera página. Tras editar, actualizar la página
  actual y devolver el foco a la ficha o al encabezado. Ignorar respuestas
  de rutas o cuentas abandonadas y mantener borradores fuera de URL, logs y
  almacenamiento web.

- [x] **T12 — Verificar navegación, formularios y regresiones en frontend.**

  Depende de T08 a T11. Cubrir menú y tarjeta, acceso directo con y sin sesión,
  recarga, Atrás y Adelante, paginación de fichas y opciones, selección requerida,
  edición, restauración de foco, errores y recuperación. Simular tanto una
  respuesta perdida como una respuesta tardía tras cambiar de cuenta. Verificar
  el guardado y la recuperación con U+0085 y U+FEFF en los extremos del nombre.
  Verificar que una ficha o un tratamiento cuyo nombre guardado consta solo de
  U+FEFF se puede leer sin invalidar la página de resultados.
  Comprobar que Exámenes y las respuestas del cuestionario, Inicio y Mi perfil
  conservan los recorridos y proyecciones previos.

## 3. Verificación, evidencia y entrega

- [x] **T13 — Ejecutar los controles y el recorrido integrado.**

  Depende de T06, T07 y T12. Ejecutar los comandos del plan para backend,
  migraciones y frontend. Recorrer la aplicación con datos ficticios a 360 y
  1280 px, comprobando teclado, textos largos, retorno desde Historial, cambios
  persistentes y ausencia de desbordamiento horizontal. Registrar los comandos,
  resultados y limitaciones, junto con la evidencia de aceptación pertinente.

- [x] **T14 — Documentar el funcionamiento entregado.**

  Depende de T13. Describir el recorrido de Medicamentos, el vínculo a Historial
  y la fuente del indicador de Inicio en los módulos correspondientes. Actualizar
  roadmap y changelog según la evidencia obtenida.

- [x] **T15 — Obtener la revisión independiente de implementación.**

  Depende de T13 y T14. Encargar a `technical-reviewer` la revisión del código,
  las pruebas y la evidencia frente al diseño aprobado. Registrar hallazgos y
  tratamiento en este documento. Corregir los hallazgos críticos o altos antes
  de avanzar y solicitar una nueva revisión de los hallazgos afectados cuando
  corresponda.

- [x] **T16 — Entregar para revisión final y registrar el cierre.**

  Depende de T15. Presentar al usuario el resultado, los criterios verificados
  y cualquier limitación. Registrar la revisión final con fecha y cerrar la
  feature cuando el usuario la apruebe.

## 4. Cobertura de aceptación

| Criterio | Tareas que lo verifican |
| --- | --- |
| CA-01 | T08, T09, T12 y T13. |
| CA-02 | T03, T04, T06, T10, T12 y T13. |
| CA-03 | T05, T06, T10 y T12. |
| CA-04 | T01, T06, T08 y T12. |
| CA-05 | T02, T05, T06 y T12. |
| CA-06 | T07, T09, T11 y T12. |

## 5. Aprobación de tareas e implementación — 2026-11-30

El usuario respondió «implementa» a la solicitud de aprobar las tareas y
autorizar su implementación y verificación. Se registra la aprobación de las
16 tareas y la autorización para implementar y verificar FEAT-024.

## 6. Implementación y verificación — 2026-11-30

La rama local `codex/FEAT-024-medicamentos-por-tratamiento` parte de `a7d4f20`,
donde ya estaban Exámenes y el editor de perfil separado. La rama principal
remota todavía se encontraba tres commits detrás de esa base.

La pantalla, su API privada y la migración aditiva están disponibles en el
desarrollo local. Pasaron 653 pruebas de backend, 371 de frontend y los
controles de migraciones, lint, formato, tipos y build. La
[evidencia](../../../docs/evidence/FEAT-024/README.md) registra el recorrido en
Chromium, la verificación de titularidad y la recuperación de un conflicto.

## 7. Revisión independiente de implementación — 2026-11-30

`technical-reviewer` revisó la implementación, las pruebas y la evidencia frente
al SDD y a la base `a7d4f20`. Inspeccionó código y capturas por lectura. Contrastó
la titularidad, la migración aditiva, el guardado concurrente, la recuperación,
la paginación, el tratamiento de nombres Unicode y la continuidad del dashboard.

- **M-01, medio, resuelto.** El formulario habilita los campos si el reintento
  de un alta incierta recibe un rechazo definitivo. Conserva la clave al repetir
  los mismos datos y genera otra al corregirlos.
- **B-01, bajo, resuelto.** Registrar desde una página posterior lleva a la
  primera y anuncia allí la confirmación, junto a la nueva ficha.
- **B-02, bajo, resuelto.** La confirmación se muestra una vez en esa navegación.
  La ficha sigue disponible tras revalidar la sesión o recorrer el historial del
  navegador.

El revisor confirmó resueltas las tres observaciones en las revisiones de
seguimiento. Las regresiones de frontend y los recorridos en Chromium pasaron.
Completadas 15 de 16 tareas. La revisión final del usuario queda pendiente.

## 8. Tareas del ajuste de revisión final — 2026-11-30

Preparadas a partir del [alcance aprobado](spec.md#8-aprobación-del-ajuste-de-especificación--2026-11-30)
y del [plan del ajuste](plan.md#9-plan-del-ajuste-de-revisión-final--2026-11-30).
Revisión independiente completada. [Informe](plan.md#10-revisión-independiente-del-diseño-del-ajuste--2026-11-30).
El plan y estas tareas fueron aprobados el 2026-11-30. Véase la sección 9.

- [x] **TA01 — Permitir tratamiento nulo y preservar las fichas anteriores.**

  Añadir la migración posterior a `0007`. En PostgreSQL, comprobar unicidad
  por titular y nombre para fichas sin tratamiento y unicidad por tratamiento
  y nombre para las vinculadas. Verificar que la migración conserva IDs,
  vínculos, versiones y huellas de fichas anteriores.

- [x] **TA02 — Admitir el alta sin vínculo y la edición en ambos sentidos.**

  Depende de TA01. Aplicar la consulta propia actualizada y la validación de
  titularidad en servicios y vistas. Aceptar `treatment_id` nulo u omitido al
  crear y exigir UUID o `null` explícito al editar. Exponer `treatment: null`
  en lista, detalle, escrituras y recuperación. Comprobar que el enlace se
  puede agregar, cambiar o quitar con control de versión y recuperación.

- [x] **TA03 — Proyectar un resumen privado para Inicio.**

  Depende de TA02. Leer los dos orígenes bajo el bloqueo de cuenta, contar
  nombres equivalentes una vez y proyectar `count`, `names` y `state` en la
  API privada. Devolver hasta tres nombres registrados por recencia y completar
  con declaraciones sin ficha, respetando su orden. Comprobar la respuesta
  vacía, la ausencia de lecturas por ficha y el manejo de errores y permisos.

- [x] **TA04 — Hacer opcional el selector en el formulario.**

  Depende de TA02. Actualizar el adaptador y el editor para precargar el valor
  actual, ofrecer «Sin tratamiento», mantener la selección paginada y admitir
  el alta con un nombre aun si faltan opciones o falla su consulta. Cubrir
  recuperación de altas y ediciones tanto vinculadas como sin vínculo.

- [x] **TA05 — Mostrar todas las fichas y refrescar el contador.**

  Depende de TA02 y TA04. Presentar «Sin tratamiento» para fichas nulas y
  enlaces a Historial para las demás. Comprobar que `count` incluye ambas,
  sube tras un alta confirmada desde cualquier página y conserva el último
  valor confirmado ante un guardado rechazado.

- [x] **TA06 — Actualizar el indicador y el Resumen de salud de Inicio.**

  Depende de TA03. Usar una consulta y un estado compartido entre ambos
  espacios. Probar nueva lectura al volver, recargar o cambiar de sesión,
  reintento tras fallos y descarte de respuestas tardías. Verificar el total
  único, hasta tres nombres y el recuento adicional sin asociarlo a Mi perfil.
  Comprobar revalidación ante `session_required` y lectura de una respuesta
  combinada con una declaración previa que contiene saltos de línea.

- [x] **TA07 — Verificar integridad, privacidad y proyección.**

  Depende de TA01 a TA03. Cubrir migración y recuperación de fichas anteriores,
  alta simultánea con el mismo UUID, altas equivalentes sin tratamiento,
  conflictos al desvincular y errores de versión. Verificar más de una página
  de fichas, equivalencia Unicode, recencia, declaraciones largas o con saltos
  de línea y estados de perfil con y sin altas. Probar una declaración así junto
  con un registro, dos cuentas ficticias, CSRF, acceso directo,
  proyección pública y permiso de documentos.

- [x] **TA08 — Verificar el recorrido integrado.**

  Depende de TA04 a TA07. Ejecutar los controles de backend, frontend y
  migración. En Chromium a 360 y 1280 px registrar sin tratamiento, observar el
  contador, vincular, volver a Inicio y comprobar tarjeta y Resumen de salud.
  Probar declaración previa con nombre equivalente y comprobar el resultado
  tras recargar. Comprobar que la API y el frontend actualizados permiten abrir
  fichas anteriores y nuevas al recargar una pestaña con la versión previa.
  Registrar resultados y el límite de compatibilidad entre versiones.

- [x] **TA09 — Documentar el resultado del ajuste.**

  Depende de TA08. Actualizar el funcionamiento de Inicio, Medicamentos e
  Historial. Registrar evidencias de los cuatro criterios y estado en roadmap
  y changelog.

- [x] **TA10 — Completar la revisión técnica del ajuste implementado.**

  Depende de TA08 y TA09. Encargar a `technical-reviewer` la revisión del
  código, pruebas y evidencia. Registrar el informe y el tratamiento de los
  hallazgos. Tras la revisión técnica, presentar el ajuste para la revisión
  final del usuario prevista en T16.

### Cobertura del ajuste

| Criterio | Tareas |
| --- | --- |
| CA-A01 | TA01, TA02, TA04, TA05, TA07 y TA08. |
| CA-A02 | TA02, TA04, TA05, TA07 y TA08. |
| CA-A03 | TA03, TA06, TA07 y TA08. |
| CA-A04 | TA01, TA02, TA03, TA06, TA07 y TA08. |

## 9. Aprobación e implementación del ajuste — 2026-11-30

El usuario respondió «implementa» a la solicitud de aprobar el plan y las diez
tareas y autorizar la implementación y verificación del ajuste. La respuesta
se registra como aprobación de ambas etapas y autorización de implementación.

## 10. Verificación del ajuste — 2026-11-30

Pasaron 658 pruebas de backend y 376 de frontend, además de Ruff, lint,
formato, tipos, comprobaciones de migraciones y build. Se aplicó
`health.0008_optional_medication_treatment` en el entorno aislado y en
desarrollo local, con `migrate --check` correcto. Las comprobaciones de
Chromium reprodujeron el alta sin vínculo, los recuentos de fichas y nombres
únicos, la recarga y la privacidad entre cuentas ficticias. La
[evidencia del ajuste](../../../docs/evidence/FEAT-024/README.md#ajuste-de-revisión-final--2026-11-30)
registra las mediciones, la compatibilidad con el lector anterior y el aviso
de tamaño del paquete de Vite.

## 11. Revisión independiente de implementación del ajuste — 2026-11-30

`technical-reviewer` contrastó `0008`, los servicios y la API, Inicio, las
pruebas y la evidencia con el diseño aprobado. La revisión por lectura cubrió
titularidad, unicidad, reintentos, equivalencia Unicode y los recuentos con o
sin tratamiento. El informe inicial pidió precisar el punto de partida de la
prueba de recarga. El ensayo posterior reprodujo únicamente el lector anterior
de fichas en Chromium y verificó la recuperación al cargar el lector actualizado.
El revisor confirmó que la evidencia cubre el cambio de contrato de TA08 y
cerró la revisión sin observaciones técnicas pendientes.

Completadas las diez tareas del ajuste. T16 queda pendiente de revisión final
del usuario.

## 12. Tareas de eliminación — 2026-12-01

Preparadas a partir del [alcance aprobado](spec.md#10-aprobación-del-alcance-de-eliminación--2026-12-01)
y del [plan de eliminación](plan.md#11-plan-de-eliminación--2026-12-01).
Revisión técnica completada. [Informe](plan.md#12-revisión-independiente-del-diseño-de-eliminación--2026-12-01).
El usuario aprobó el plan y las tareas para implementar el 2026-12-01.

- [x] **TE01 — Añadir el comprobante técnico de eliminación.**

  Crear la migración posterior a `0008`. Verificar que solo contiene los UUID
  de ficha y alta y el titular, y que la migración conserva las fichas y los
  vínculos anteriores.

- [x] **TE02 — Implementar borrado y comprobación privados.**

  Depende de TE01. Registrar `GET` y `POST` en `medications/:id/deletion/`,
  validar versión y CSRF y reutilizar el filtro propio y el bloqueo de cuenta.
  Confirmar con 204 tras retirar la ficha y guardar su comprobante dentro de
  una transacción, o al repetir un borrado confirmado. Distinguir el estado
  vigente, el borrado propio y los UUID ajenos o inexistentes según el plan.

- [x] **TE03 — Impedir que se reproduzca un alta eliminada.**

  Depende de TE01 y TE02. El alta y la recuperación reconocen el comprobante
  propio con 410 `medication_deleted`. La recuperación lee ficha y comprobante
  bajo el bloqueo común. El cliente cierra ese reintento y permite
  iniciar un alta nueva a petición del titular. La ficha anterior no reaparece
  al repetir su clave. Una nueva operación puede registrar el mismo nombre.

- [x] **TE04 — Añadir confirmación accesible por ficha.**

  Depende de TE02. Mostrar el nombre y tratamiento cuando corresponda.
  «Cancelar» recibe el foco inicial. Verificar cancelación por botón y Escape,
  foco devuelto y conservación de la lista. El envío requiere confirmación
  explícita y evita duplicados y acciones sobre otra ficha mientras está activo.

- [x] **TE05 — Recuperar el resultado sin borrar una versión nueva.**

  Depende de TE02 y TE04. Solo un 204 o un comprobante propio muestra éxito.
  Ante conflicto o fallo incierto, leer el estado vigente. Si la ficha existe,
  mostrar su versión actual y pedir otra confirmación. Si falla la consulta,
  ofrecer comprobar de nuevo. Distinguir un 404 del comprobante confirmado,
  y descartar respuestas tardías al cambiar de cuenta o pantalla. Verificar
  los plazos del envío y la lectura con peticiones que quedan pendientes,
  confirmación posterior y comprobación manual disponible sin reenviar el POST.

- [x] **TE06 — Refrescar lista, foco e Inicio después del borrado.**

  Depende de TE04 y TE05. Consultar el total actualizado, volver a una página
  disponible o mostrar la lista vacía y anunciar la retirada. Dar foco al
  encabezado cuando desaparezca la ficha. Verificar que Inicio cuenta un nombre
  por sus registros restantes y las respuestas del cuestionario. Conservar
  la recuperación de página después de un 503 si la primera lectura tras
  el borrado confirmado falla. El reintento que reciba `invalid_page` debe
  abrir una página válida y anunciar el borrado.

- [x] **TE07 — Probar integridad y recuperación.**

  Depende de TE01 a TE06. Probar borrado con y sin tratamiento, aislamiento de
  dos cuentas, CSRF y fallo de transacción en PostgreSQL. Probar repetición del
  borrado, carrera con edición y alta, versión obsoleta, error de red, resultado
  desconocido y alta anterior eliminada. Intercalar recuperación del alta y
  borrado con conexiones separadas y comprobar que se obtiene ficha previa o
  comprobante confirmado. Cubrir una última página, el fallo transitorio de
  su primera lectura y un nombre que permanezca por otra ficha o declaración.

- [x] **TE08 — Ejecutar los controles y registrar evidencia.**

  Depende de TE07. Ejecutar los controles integrados y probar en Chromium a
  360 y 1280 px con fichas ficticias. Registrar cancelación, confirmación,
  recarga, rutas, contador y resumen de Inicio. Aplicar la migración en
  desarrollo local y comprobar su estado. Actualizar funcionamiento, roadmap
  y changelog con los resultados y limitaciones.

- [x] **TE09 — Obtener revisión técnica de la eliminación implementada.**

  Depende de TE08. Encargar a `technical-reviewer` la revisión del código,
  las pruebas y la evidencia. Registrar las observaciones y su tratamiento.
  Presentar el resultado para la revisión final del usuario de T16.

### Cobertura de eliminación

| Criterio | Tareas |
| --- | --- |
| CA-E01 | TE02, TE04, TE06, TE07 y TE08. |
| CA-E02 | TE06, TE07 y TE08. |
| CA-E03 | TE02, TE05 y TE07. |
| CA-E04 | TE01, TE02, TE03, TE05, TE07 y TE08. |

## 13. Aprobación de la implementación de eliminación — 2026-12-01

El usuario respondió «implementa» después de recibir el plan y las nueve tareas
revisados. La respuesta autoriza implementar y verificar ese alcance.

## 14. Verificación de eliminación — 2026-12-01

Pasaron 664 pruebas de backend y 384 de frontend, Ruff, lint, formato, tipos,
comprobaciones de migraciones y build. Se aplicó `health.0009` en el entorno
aislado y en desarrollo local, con `migrate --check` correcto. En Chromium se
verificaron el borrado, la cancelación, el foco, la paginación, el contador de
Inicio, la privacidad, los conflictos de versión y la respuesta perdida con
datos ficticios. La [evidencia](../../../docs/evidence/FEAT-024/README.md#eliminación-de-fichas--2026-12-01)
incluye capturas a 360 y 1280 px y el aviso de tamaño del paquete de Vite.

## 15. Revisión independiente de la eliminación — 2026-12-01

`technical-reviewer` contrastó la migración, los servicios, la interfaz
y las pruebas con los cuatro criterios de aceptación. La revisión por
lectura cubrió titularidad, versión, concurrencia, recuperación y recuentos.

- **M-IE01, medio, resuelto.** Una renovación CSRF pendiente tras un 403
  podía mantener ocupado el diálogo. La renovación en este flujo usa el
  mismo plazo de 15 segundos y la señal de cancelación del diálogo. La
  prueba verifica que se informe el error, se libere «Cancelar» y se
  emita un único POST.
- **B-IE02, bajo, resuelto.** Un regreso manual con Atrás podía reactivar
  una recuperación de página anterior. Si Medicamentos proporciona una
  continuación, el lector la exige para interpretar la llegada automática.
  La prueba sale a Inicio tras recuperar la página 2 y vuelve cuando esa
  página ya no existe. Aparece el aviso de página no disponible sin
  redirección ni aviso anterior de borrado.

El revisor comprobó las dos correcciones y sus pruebas por lectura y cerró
la revisión sin observaciones técnicas pendientes. Completadas las nueve
tareas de eliminación.

## 16. Revisión final y cierre — 2026-12-01

El usuario aprobó el cierre de FEAT-024 y autorizó los commits y su publicación
en la rama de trabajo de GitHub. Se completa T16. El cierre incluye la
pantalla de Medicamentos, el tratamiento opcional, los recuentos en
Medicamentos e Inicio y la eliminación por ficha con confirmación.
La [evidencia](../../../docs/evidence/FEAT-024/README.md) recoge las 664 pruebas
de backend, las 384 de frontend y la verificación en Chromium.
Completadas las 16 tareas iniciales, las 10 del ajuste y las 9 de eliminación.
