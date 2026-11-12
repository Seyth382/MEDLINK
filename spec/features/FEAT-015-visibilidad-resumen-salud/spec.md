# FEAT-015 — Visibilidad del resumen de salud

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-11. Última actualización: 2026-11-12.
Autorización actual: Implementar spec, plan y tareas aprobados por el usuario el 2026-11-11.
Aprobación del documento completo: Usuario, 2026-11-11; sección 12.
Decisiones parciales confirmadas por el usuario: 2026-11-11; sección 10.
Implementación autorizada por el usuario el 2026-11-11; revisión final y cierre
aprobados el 2026-11-12, con registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-12).

## 1. Problema y objetivo

El titular puede consultar y editar sus antecedentes declarados en Mi perfil y
ver su resumen en el dashboard. Todavía no puede elegir qué partes del resumen
serán visibles para otras cuentas ni comprobar el resultado de esa elección.

Permitir configurar la visibilidad de las cinco secciones actuales de salud y
consultar una vista previa de la parte de salud que vería otra cuenta con sesión.
Esta entrega prepara esa selección; la búsqueda, identificación del titular y
consulta real de perfiles ajenos se definirán en una feature posterior.

## 2. Fuentes y base comprobada

- [Misión](../../constitution/mission.md#3-cuenta-perfil-y-participación): el
  titular decide los datos visibles; la consulta ajena requiere sesión y no
  concede permisos sobre documentos, historial ni aportes.
- [Roadmap, fase 4](../../constitution/roadmap.md#fase-4--resumen-y-perfiles):
  resumen, visibilidad e identificación y búsqueda pendientes.
- [Arquitectura](../../constitution/architecture.md#6-identidad-permisos-y-visibilidad),
  [stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): autorización y filtrado en
  backend, procedencia, sesión, integridad y referencia visual existente.
- [FEAT-004](../FEAT-004-navegacion-rutas/spec.md): navegación protegida,
  enlaces directos, revalidación y retirada de datos.
- [FEAT-005](../FEAT-005-perfil-resumen-inicial/spec.md) y
  [FEAT-006](../FEAT-006-dashboard-inicio/spec.md): datos declarados, estados,
  límites, actualización y resumen propio.
- [FEAT-012](../FEAT-012-extraccion-revision-laboratorio/spec.md) y
  [FEAT-013](../FEAT-013-historial-cronologico/spec.md): confirmados de laboratorio
  e historial privados, separados del resumen declarado.
- [FEAT-014](../FEAT-014-ampliacion-perfil-personal/spec.md): vista general y
  edición por sección, profesión declarada y cuestionario separado.
- [Perfil implementado](../../../docs/modules/profiles.md),
  [dashboard](../../../docs/modules/dashboard.md),
  [AGENTS.md](../../../AGENTS.md) y
  [guía de revisión técnica](../../../docs/development/technical-review.md).

La inspección por lectura confirma lo siguiente; no acredita una nueva
ejecución de la aplicación ni de sus pruebas:

| Fuente inspeccionada | Base relevante |
|---|---|
| [Perfil frontend](../../../src/frontend/src/features/profile/ProfilePage.tsx), [cliente](../../../src/frontend/src/features/profile/api.ts) y [coordinador](../../../src/frontend/src/features/profile/useProfile.ts) | Mi perfil y editores propios, seis pasos separados y recuperación de guardados. No existen controles de visibilidad ni vista previa. |
| [Presentación del dashboard](../../../src/frontend/src/features/dashboard/presentation.ts) | Cinco secciones de salud declarada, con estados y metadatos; listas iniciales de tres entradas. No usa confirmados documentales. |
| [Modelos de perfil](../../../src/backend/apps/profiles/models.py), [salud](../../../src/backend/apps/health/models.py), [servicios](../../../src/backend/apps/profiles/services.py), [vistas](../../../src/backend/apps/profiles/views.py) y [rutas](../../../src/backend/apps/profiles/urls.py) | Datos propios sin preferencias de visibilidad. Lectura y comandos identifican al titular desde la sesión. Medicamentos y terapias tienen contenido separado y revisión de guardado conjunta. |
| [Navegación](../../../src/frontend/src/app/App.tsx) y [rutas backend](../../../src/backend/config/urls.py) | No hay búsqueda ni detalle de perfiles ajenos. |
| [Pruebas de perfil backend](../../../src/backend/apps/profiles/tests/test_profile.py) y [frontend](../../../src/frontend/src/features/profile/ProfilePage.test.tsx) | Cobertura existente de estados, edición, conflictos, sesión, CSRF y aislamiento. Se consulta como antecedente, sin volver a ejecutarla en esta etapa. |

## 3. Usuarios y alcance

El usuario de esta feature es el titular con sesión válida. Puede configurar y
previsualizar su resumen aunque haya omitido el cuestionario, lo tenga pendiente
o en curso, lo haya completado o no tenga respuestas guardadas.

Alcance confirmado:

- Controles de visibilidad por sección y persistencia de la elección del titular.
- Vista previa propia de la parte visible del resumen de salud.
- Cinco secciones: alergias, condiciones, medicamentos, otras terapias y grupo
  sanguíneo. Medicamentos y terapias tienen controles independientes.
- Las cinco secciones comienzan visibles para cuentas nuevas y existentes.
- Los cambios posteriores de datos conservan la elección de visibilidad y se
  reflejan desde el contenido guardado actual, sin una segunda publicación.
- Búsqueda y consulta real de otras cuentas quedan para después.

Las reglas de detalle y criterios siguientes quedaron aprobados con el documento
completo el 2026-11-11. Las cuatro respuestas parciales de la sección 10 se
conservan como antecedentes; la aprobación completa consta en la sección 12.

## 4. Datos, estados y significado de visible

| Sección configurable | Contenido de una sección visible |
|---|---|
| Alergias | Estado declarado y todas las entradas actuales, en su orden guardado. |
| Condiciones de salud | Estado declarado y todas las entradas actuales, en su orden guardado. |
| Medicamentos | Su estado y todas sus entradas actuales, sin incluir otras terapias. |
| Otras terapias | Su estado y todas sus entradas actuales, sin incluir medicamentos. |
| Grupo sanguíneo | Su estado y grupo informado cuando exista. |

Visible significa seleccionada para la futura consulta de cualquier otra cuenta
con sesión válida, conforme a la misión. No significa publicada en Internet ni
accesible sin sesión. No hay selección de destinatarios en esta feature.

Las fuentes son los mismos datos declarados de FEAT-005/014, sin duplicar su
contenido. Se conservan estados, valores, límites y orden existentes. Una
sección visible incluye su declaración negativa o de desconocimiento, cuando
corresponda. Sin responder no equivale a no tener; sangre no admite negación.
No se deducen diagnósticos, dosis, eficacia, vigencia clínica ni información
ausente. La procedencia y última actualización disponibles se identifican como
declaradas y técnicas, sin acreditar validación clínica ni fecha de diagnóstico.

Las listas de la vista previa permiten leer todas las entradas, hasta los
límites existentes. El límite inicial de tres entradas del dashboard propio no
debe impedir comprobar qué contenido de la sección está seleccionado.

Nombre, nacimiento y profesión no forman parte de estos cinco controles ni de
esta vista previa de salud. Los datos para identificar y distinguir perfiles
siguen pendientes de la futura feature de búsqueda y consulta. No se sustituye
un nombre ausente por correo ni se añaden identificadores personales.

## 5. Estado inicial y cambios posteriores

Por elección expresa del usuario, las cinco secciones comienzan visibles tanto
en cuentas nuevas como en cuentas existentes, también sin respuestas guardadas.
No se exige una activación inicial para habilitar esa preferencia. Las pantallas
explican el estado inicial, a quién se destina la visibilidad y cómo ocultar
secciones; no presentan la elección como un consentimiento previo del titular.

Una preferencia guardada de ocultar se conserva al recargar, volver a ingresar
y cambiar los datos de la sección. La ausencia inicial de preferencias se
distingue de una elección expresa de ocultar; no se restablece lo visible sobre
una elección ya guardada. Consultar no modifica preferencias ni antecedentes.

Una sección visible refleja las altas, correcciones, retiros y cambios de estado
guardados posteriormente, incluida la primera respuesta de una sección antes
vacía. No se vuelve a pedir que se active. Ocultar una sección no elimina sus
datos y no limita su consulta o edición por el titular en Mi perfil y dashboard.

El cambio confirmado de visibilidad se aplica a las consultas posteriores de la
vista previa. La futura consulta entre cuentas deberá respetar la configuración
vigente; esta feature no la habilita. No se promete retirar información que
alguien ya hubiera visto o copiado.

El carácter privado de FEAT-005/014 describe su alcance implementado. Esta
feature añade preferencias para una futura vista ajena; no convierte la API
propia en una API de consulta de otras cuentas. Documentos, confirmados,
historial y datos personales conservan sus permisos actuales.

## 6. Configuración, guardado y vista previa propuestos

Se propone un acceso identificable desde Mi perfil para configurar la
visibilidad y consultar la vista previa. La pantalla explica que la consulta
real de otras cuentas todavía no está disponible. Rutas concretas, contratos
y composición se resolverán en el plan posterior autorizado.

La configuración muestra explícitamente el estado de cada una de las cinco
secciones. Cambiar controles prepara una selección; una acción Guardar confirma
el conjunto. Cancelar conserva lo guardado. Salir con cambios mediante la
aplicación ofrece guardar, descartar o continuar editando, siguiendo las
convenciones existentes. No se promete recuperar borradores tras cerrar o
recargar el navegador.

El guardado es coherente: un fallo no deja una parte del conjunto aplicada ni
se informa como éxito. Una vista desactualizada no sobrescribe sin aviso una
elección posterior de otra pestaña. Si se pierde la respuesta, se consulta lo
persistido antes de permitir repetir; no se reenvían escrituras automáticamente.
Los mecanismos se concretarán en el plan, sin fijarlos desde esta especificación.

La vista previa representa las preferencias y los datos guardados, no controles
todavía sin guardar. Se identifica como vista previa de salud para otra cuenta
con sesión; no simula estar conectado como otra persona ni permite elegir un
titular ajeno. Abrirla no guarda cambios ni modifica respuestas o cuestionario.

Las secciones ocultas se omiten de la proyección de la vista previa: no incluyen
valores, estados, cantidades ni sus metadatos. Oculto no se representa como
ausencia de antecedentes ni como declaración negativa. Si todas están ocultas,
se comunica que no hay información de salud visible, sin afirmar que el titular
carece de antecedentes. La configuración propia sigue mostrando qué controles
están ocultos y permite volver a cambiarlos.

La proyección se determina en backend antes de devolverla para la vista previa,
conforme a la arquitectura. No basta con ocultar elementos de React. La lectura
privada propia conserva su contenido para consultar y editar los datos del
titular; no debe confundirse con esta proyección limitada.

## 7. Permisos, integridad, fallos y presentación

- Solo el titular autenticado puede leer o modificar sus preferencias y obtener
  su vista previa. La identidad proviene de la sesión. Manipular solicitudes no
  permite configurar ni previsualizar otra cuenta; profesión y roles técnicos
  no conceden excepciones.
- Mantener sesión, CSRF en escrituras, respuestas privadas `no-store`, retirada
  de contenido durante sesión incierta y descarte de respuestas obsoletas al
  cambiar de cuenta o ubicación. No incluir salud en URL, logs o almacenamiento
  persistente del navegador.
- Distinguir carga, error, incertidumbre y ausencia de información visible. Un
  fallo de consulta no equivale a todas las secciones ocultas ni a contenido
  vacío; ofrece recuperación explícita sin modificar la selección guardada.
- Cambiar visibilidad no edita antecedentes, revisiones de datos, documentos,
  intentos de extracción o confirmados; tampoco consume el ofrecimiento del
  cuestionario ni altera su avance. Medicamentos y terapias conservan su
  guardado de datos conjunto, con preferencias de visibilidad independientes.
- Dashboard y perfil propios siguen mostrando los datos guardados del titular,
  aunque estén ocultos en la vista previa. No se abre una vía de lectura de
  recursos ajenos ni una excepción de emergencia.
- Extender la referencia visual del dashboard y Mi perfil, con textos en
  español, controles con nombre y estado accesibles, foco y teclado. Verificar
  lectura completa y ausencia de desbordamiento a 360 y 1280 px en el entorno
  disponible. Windows y la matriz real conservan el diferimiento del roadmap.

## 8. Fuera de alcance

- Búsqueda, identificadores de perfil, resultados y consulta real de otra cuenta.
- Configuración de visibilidad de nombre, nacimiento o profesión; avatar, edad,
  biografía y otros datos personales nuevos.
- Permisos por destinatario, compartición de originales o historial, propuestas
  de informes y aceptación de aportes.
- Selección por entrada individual y reglas de publicación separada por versión.
- Alimentar el resumen desde extracciones, nuevos campos clínicos, inferencias,
  recomendaciones o verificación profesional.
- Acceso sin sesión, QR, acceso sin conexión, notificaciones y despliegue.
- Cambios al contenido del cuestionario, su obligatoriedad o su ofrecimiento;
  eliminación de datos y migraciones destructivas.

## 9. Criterios de aceptación propuestos

| ID | Resultado comprobable para una futura implementación |
|---|---|
| CA-01 | El titular accede a configuración y vista previa desde Mi perfil, con enlace directo, recarga y navegación protegida. El recorrido funciona en los cuatro estados del cuestionario y sin respuestas. |
| CA-02 | Existen exactamente cinco controles independientes para alergias, condiciones, medicamentos, otras terapias y sangre. Mostrar una lista incluye todas sus entradas y estado; controlar medicamentos no cambia la elección de terapias. |
| CA-03 | Cuentas nuevas y existentes parten con las cinco secciones visibles, también antes de responder. La interfaz explica alcance y valor inicial, y una elección expresa de ocultar persiste sin restablecerse al consultar o volver a ingresar. |
| CA-04 | Guardar confirma el conjunto de preferencias; cancelar no lo cambia. La navegación con modificaciones pendientes ofrece una decisión explícita. Consultar y previsualizar no realizan cambios. |
| CA-05 | La vista previa utiliza solo preferencias y datos guardados. Backend omite de su proyección contenido, estados, cantidades y metadatos de secciones ocultas. Todas ocultas produce un mensaje de falta de información visible, sin negar antecedentes. |
| CA-06 | Las secciones visibles conservan valores, orden, estados negativos/desconocidos/sin responder, procedencia y actualización disponibles. Todas las entradas son legibles; no se muestran correo, nombre, nacimiento, profesión ni información documental. |
| CA-07 | Altas, correcciones, retiros y cambios de estado mantienen la preferencia vigente y se reflejan al consultar de nuevo. Se comprueba la primera respuesta de una sección visible vacía y la edición de otra oculta; guardar salud no restablece visibilidad. |
| CA-08 | Preferencias guardadas sobreviven a recarga y nuevo ingreso. Fallos no dejan cambios parciales ni anuncian éxito; conflictos e incertidumbre permiten recuperar el estado sin reenvíos automáticos ni sobrescritura silenciosa. |
| CA-09 | Otra cuenta o una solicitud sin sesión no lee ni modifica preferencias o vista previa ajenas, tampoco mediante identificadores manipulados o privilegios de personal. Se mantienen CSRF, `no-store`, retirada de contenido y rechazo de resultados tardíos entre cuentas. |
| CA-10 | Cambiar preferencias no altera datos, marcas o avance del cuestionario, documentos, extracciones ni confirmados. El dashboard y Mi perfil propios conservan la consulta de secciones ocultas. Búsqueda y consulta ajena siguen sin habilitarse. |
| CA-11 | Carga, error, vacío visible, cambios pendientes, guardado y recuperación se distinguen. Controles, textos largos y vista previa son utilizables por teclado, a 360 y 1280 px, con estilo coherente con el dashboard. |
| CA-12 | La evidencia futura usa datos ficticios y cubre permisos, persistencia, fallos, concurrencia, estados y regresiones relevantes. Se actualiza la documentación y se realizan las revisiones técnicas y la revisión final humana del flujo SDD. |

Estos criterios quedaron aprobados con la especificación completa, pero todavía
no están verificados. Su aprobación no inicia la implementación.

## 10. Decisiones parciales confirmadas — 2026-11-11

Las consultas incluyeron alternativas, consecuencias y recomendación. El usuario
respondió expresamente:

| ID | Decisión | Respuesta |
|---|---|---|
| Q01 | Preparar controles y vista previa; identificación, búsqueda y consulta real ajena después. | «Controles y vista previa; búsqueda y consulta ajena después (recomendado)». |
| Q02 | Visibilidad por las cinco secciones actuales, con medicamentos y terapias independientes; incluye todas las entradas y el estado de cada sección. | «Por sección, con medicamentos y otras terapias separados (recomendado)». |
| Q03 | Las cinco secciones comienzan visibles para cuentas nuevas y existentes. Se explicó la alternativa de activación expresa y que comenzar visible prepara la exposición sin una selección previa del titular. | «Resumen visible inicialmente». |
| Q04 | Conservar la elección de visibilidad y reflejar los datos actuales guardados, incluidas entradas nuevas y la primera respuesta de una sección visible antes vacía. | «Conservar visibilidad y reflejar los datos guardados actuales (recomendado)». |

La elección de Q03 es del usuario y difiere de la recomendación presentada de
comenzar oculto. No se registra como aprobación de todo el documento ni como
autorización para habilitar consulta entre cuentas en esta entrega.

## 11. Estado de preparación y revisión

El usuario autorizó preparar únicamente `spec.md`, revisar las fuentes locales
y consultar decisiones necesarias. Los enlaces con nombres `AGENTS.md`,
`roadmap.md` y `spec.md` de la solicitud se interpretan como documentos del
repositorio. No se crean plan ni tareas ni se modifica código de aplicación.

No se ha identificado una tecnología o herramienta nueva necesaria para definir
esta capacidad. La vista previa es una presentación limitada a los datos de
salud seleccionados, que permite al titular comprobar su elección. Persistencia,
contratos, rutas y mecanismos de concurrencia se tratarán al preparar el plan,
una vez aprobada la especificación y autorizada esa etapa.

La revisión de esta preparación es documental y por lectura de código y
pruebas; no constituye revisión técnica independiente ni ejecución de la
aplicación. La revisión independiente del SDD completo se realizará cuando
existan spec, plan y tareas, antes de solicitar aprobación para implementar.
En esa entrega, el documento completo quedó pendiente de revisión y aprobación
del usuario. La aprobación posterior se registra en la sección 12.

Comprobación documental del 2026-11-11: cinco Markdown en UTF-8/LF, sin espacios
finales; 242 enlaces locales y 49 anclas válidos. Doce criterios consecutivos,
cuatro decisiones parciales registradas y solo `spec.md` en la nueva carpeta.
Diff revisado y `git diff --check` correcto. No se ejecutaron pruebas de
aplicación por este cambio exclusivamente documental.

## 12. Aprobación de la especificación y autorización del plan — 2026-11-11

El usuario indica «Spec.md queda aprobado. Ahora prepara plan.md». Se registra
la aprobación expresa del documento completo, incluidas las reglas propuestas
y CA-01–CA-12. Autoriza preparar únicamente una hoja de ruta técnica de alto nivel,
sin redundancia con esta especificación y consultando antes de redactarla las
decisiones técnicas relevantes todavía no definidas.

No autoriza generar `tasks.md` ni implementar código. Esta aprobación no acredita
cumplimiento de criterios ni aprueba anticipadamente el plan.

## 13. Decisión técnica confirmada antes del plan — 2026-11-11

Se consultó dónde persistir los cinco controles y cómo detectar cambios
concurrentes sin acoplarlos al cuestionario. Se comparó un registro propio en
el módulo de salud, con versión conjunta, frente a ampliar el perfil y sus
revisiones actuales. Se explicó que la versión permite detectar una selección
modificada por otra pestaña antes de guardar, que la primera opción requiere
una tabla nueva mediante migración y que la segunda acopla la visibilidad al
perfil y sus secciones editables.

El usuario eligió «Registro propio de visibilidad en salud (recomendado)».
Se confirma ese enfoque para preparar el plan; conserva el guardado conjunto y
los valores iniciales aprobados. No aprueba el resto del plan ni autoriza tareas,
migraciones ejecutadas o implementación.

## 14. Aprobación del plan y autorización de tareas — 2026-11-11

El usuario indica «Plan.md queda aprobado. Ahora crea tasks.md» exclusivamente
desde spec y plan, con tareas pequeñas, ordenadas, verificables y resultado
observable, sin decisiones nuevas. Si faltara una decisión necesaria se detiene
el desglose afectado y se consulta, sin resolverla desde las tareas.

Se registra la aprobación completa del plan y la autorización limitada para
preparar el desglose. Las [tareas](tasks.md) quedan en borrador para revisión;
su preparación no las aprueba ni autoriza implementación.

## 14. Aprobación y autorización de implementación — 2026-11-11

El usuario indica «feat015 aprobada, marcala e implementala»: aprueba las tareas
y autoriza implementar el alcance de spec, plan y tareas, después de la revisión
independiente del SDD completo sin hallazgos. Se inicia la implementación;
esta autorización no representa revisión final ni cierre de la feature.
