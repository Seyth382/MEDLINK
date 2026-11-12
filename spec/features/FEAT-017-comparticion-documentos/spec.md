# FEAT-017 — Compartición selectiva de documentos

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-12.
Autorización actual: Revisión final y cierre aprobados; commits y publicación de la rama autorizados el 2026-11-12.
Aprobación del documento completo: Usuario, 2026-11-12; sección 12.
Confirmaciones parciales: Q01–Q07, usuario, 2026-11-12; sección 9.

Las reglas y CA-01–CA-14 quedaron aprobados con el documento completo.
Los encabezados que conservan «propuestos» corresponden a su preparación;
las secciones 10–11 conservan la entrega original y el intento de revisión.

## 1. Problema y objetivo

MEDLINK permite guardar originales privados, revisar resultados de laboratorio,
consultar el historial propio y encontrar perfiles con sus datos visibles. Sin
embargo, localizar una cuenta todavía no permite compartir con ella un documento.

Esta feature inicia la fase 5 del roadmap: el titular selecciona un documento
propio y otra cuenta, le concede consulta y descarga y puede revocar ese acceso.
El destinatario encuentra lo recibido dentro de MEDLINK, separado de sus propios
documentos. No recibe acceso al historial completo ni permiso para aportar.

El borrador integra las siete decisiones parciales confirmadas en esta preparación.
Las reglas complementarias y los criterios se proponen para la aprobación del
documento completo; no se atribuyen anticipadamente a esas respuestas parciales.

## 2. Fuentes y estado actual comprobado

- [Misión](../../constitution/mission.md), secciones 3–6 y 8: control del titular,
  permisos sobre información seleccionada, consulta separada del aporte y ausencia
  de acceso recíproco implícito.
- [Roadmap, fase 5](../../constitution/roadmap.md#fase-5--colaboración): compartir
  recursos concretos con consulta y revocación antes de autorizar propuestas y
  aceptar informes.
- [Arquitectura](../../constitution/architecture.md), secciones 4 y 6–10: accesos
  compartidos, autorización por recurso y operación, entrega privada, procedencia,
  trazabilidad y prohibición de volver a compartir por ser destinatario.
- [Stack](../../constitution/tech-stack.md),
  [convenciones](../../constitution/conventions.md) y [AGENTS.md](../../../AGENTS.md):
  tecnologías vigentes, sesión/CSRF, persistencia, recuperación y etapas SDD.
- [FEAT-003](../FEAT-003-identidad-acceso/spec.md) y
  [FEAT-004](../FEAT-004-navegacion-rutas/spec.md): cuentas activas, sesión,
  navegación protegida y retirada de datos privados ante identidad incierta.
- [FEAT-009](../FEAT-009-documentos-personales/spec.md), su
  [plan](../FEAT-009-documentos-personales/plan.md),
  [tareas](../FEAT-009-documentos-personales/tasks.md) y
  [módulo documental](../../../docs/modules/documents.md): originales y metadatos,
  descarga protegida, unicidad por contenido, integridad y fallos de almacenamiento.
- [FEAT-012](../FEAT-012-extraccion-revision-laboratorio/spec.md),
  [FEAT-013](../FEAT-013-historial-cronologico/spec.md) y
  [historial implementado](../../../docs/modules/history.md): borradores,
  confirmados e historial propios, separados del original.
- [FEAT-015](../FEAT-015-visibilidad-resumen-salud/spec.md) y
  [FEAT-016](../FEAT-016-busqueda-perfiles/spec.md), con su
  [plan](../FEAT-016-busqueda-perfiles/plan.md) y
  [tareas](../FEAT-016-busqueda-perfiles/tasks.md): salud visible, búsqueda,
  usuario vigente, reservas y retiro de la consulta ajena del perfil.

La siguiente inspección es por lectura de código y pruebas; no acredita una
nueva ejecución de servicios, controles ni recorridos:

| Base inspeccionada | Resultado relevante para esta feature |
|---|---|
| [Modelo documental](../../../src/backend/apps/documents/models.py), [vistas](../../../src/backend/apps/documents/views.py) y [serializers](../../../src/backend/apps/documents/serializers.py) | Original privado y metadatos con titular; listado, detalle y descarga filtran documentos guardados propios. La descarga comprueba tamaño y contenido antes de entregar bytes. |
| [Pruebas documentales](../../../src/backend/apps/documents/tests/test_documents.py) | Comprueban aislamiento incluso ante personal/superusuario, 404 equivalente para ajenos e inexistentes, descarga íntegra y recuperación del original. Todavía no contemplan permisos compartidos. |
| [Búsqueda y usuarios](../../../src/backend/apps/profiles/discovery.py) y [sus pruebas](../../../src/backend/apps/profiles/tests/test_discovery.py) | Cuentas activas con usuario vigente; búsqueda exacta de usuario o parcial de nombre. Usuario canónico modificable/retirable y nombres anteriores reservados al titular. No existe selección de destinatario para un permiso. |
| [Procesamiento](../../../src/backend/apps/processing/views.py) e [historial](../../../src/backend/apps/health/history.py) | Consulta y comandos propios; el original, los borradores, los confirmados y el historial no son el mismo recurso. |
| [Acceso](../../../src/backend/apps/accounts/views.py) y [rutas generales](../../../src/backend/config/urls.py) | Sesión, CSRF, respuestas privadas `no-store` y errores recuperables; no hay módulo ni contratos de compartición. |
| [Pantallas documentales](../../../src/frontend/src/features/documents/DocumentsPage.tsx), [consulta de perfiles](../../../src/frontend/src/features/profile/DiscoveryPage.tsx) y [navegación](../../../src/frontend/src/app/App.tsx) | Recorridos propios y perfil visible separados, sin gestión de permisos ni documentos recibidos. |

Las exclusiones de compartición de las features anteriores describen sus entregas
históricas. FEAT-017 propone añadir una base de autorización específica sin
convertir la visibilidad del perfil en acceso documental.

## 3. Participantes y base heredada

- **Titular:** cuenta a la que pertenece el documento; decide conceder y revocar.
- **Destinatario:** otra cuenta a la que se concede consulta de ese documento.
- Ambas participaciones usan el mismo tipo de cuenta. Una persona puede ser
  titular de sus documentos y destinataria de documentos de otras cuentas.
- Toda operación exige sesión válida y autorización aplicada por el backend.
  La profesión, la visibilidad del perfil y los privilegios técnicos del personal
  no conceden por sí mismos acceso a documentos ajenos.
- Recibir acceso no cambia la titularidad, no permite volver a compartir el
  documento ni concede acceso recíproco al espacio del destinatario.
- El archivo sigue en almacenamiento privado. No se incorpora una ruta pública,
  enlace anónimo, envío por correo ni servicio externo de entrega.

## 4. Alcance confirmado

Las decisiones parciales Q01–Q07 se limitan a lo siguiente:

1. Se comparte **el original y sus metadatos, con descarga**. Los metadatos son
   título, categoría, fecha documental opcional, nombre original, formato, tamaño
   y fecha de carga ya existentes. No se incluyen resultados estructurados,
   borradores, texto crudo, intentos ni historial.
2. El titular concede directamente el acceso dentro de MEDLINK. No hay invitación
   ni aceptación previa del destinatario para poder consultar lo recibido.
3. El permiso no vence automáticamente: permanece hasta revocación del titular.
4. Al crear el acceso, ambas cuentas deben estar activas y tener usuario vigente.
   Elegir usuario no se vuelve requisito para guardar o consultar documentos propios.
5. El permiso queda ligado a las cuentas, no al texto del usuario. Cambiar o
   retirar el usuario no revoca accesos anteriores. Se conserva la identificación
   usada al concederlo si después no hay usuario vigente.
6. Cada operación comparte un documento con un destinatario. El titular puede
   repetirla con otros documentos o cuentas; cada permiso se gestiona por separado.
7. Si el titular pasa a estar inactivo, se suspende la consulta de sus documentos
   compartidos mientras dure ese estado. El permiso se conserva; al reactivar al
   titular vuelve a permitir consulta si no fue revocado. No se añade un panel
   de suspensión o reactivación.

Retirar el usuario sigue bloqueando búsqueda y consulta ajena del perfil según
FEAT-016. No equivale a revocar documentos compartidos. Esta diferencia debe
explicarse tanto al compartir como al retirar el usuario. Los cambios en las
cinco preferencias de salud tampoco modifican los permisos documentales.

## 5. Recorrido y reglas complementarias propuestos

### Conceder y gestionar desde el documento propio

1. Abrir un documento propio completamente guardado y entrar a su gestión de
   acceso compartido. Las cargas incompletas o fallidas no se pueden compartir.
2. Buscar un destinatario con las reglas ya aprobadas de FEAT-016: usuario
   exacto con o sin `@`, o nombre parcial sin distinguir mayúsculas ni tildes.
   No se incorpora búsqueda por correo ni un directorio inicial de cuentas.
3. Seleccionar una cuenta distinta de la propia. Antes de confirmar, ver el
   documento seleccionado, usuario del destinatario y nombre para mostrar y
   profesión declarada cuando existan, sin presentar esos datos como acreditados.
4. Explicar que se autoriza original, metadatos y descarga hasta revocación,
   sin resultados estructurados, aporte ni acceso general al historial. Conceder
   solo por acción explícita; cancelar o consultar candidatos no concede nada.
5. Comprobar de nuevo titularidad, guardado, actividad y usuarios vigentes al
   confirmar. Si la selección dejó de ser válida o cambió el usuario mostrado,
   solicitar revisar el destinatario antes de conceder; nunca sustituirlo por
   otro ni seguir una referencia anterior silenciosamente.
6. Tras confirmación persistida, mostrar el acceso concedido en la gestión del
   documento. El titular puede consultar sus destinatarios, estado y fechas de
   concesión/revocación, y revocar cada acceso vigente de forma independiente.

No se exige responder el cuestionario ni completar nombre o profesión. Si falta
el usuario propio al compartir, se explica cómo elegirlo desde Mi perfil. Para
revocar un permiso anterior no se exige conservar o restaurar el usuario.

### Consulta por el destinatario

Se propone una sección protegida de documentos recibidos, accesible desde
Documentos. No se mezclan con el listado propio ni con el historial confirmado.
El listado tiene orden estable, paginación y acceso a todos los recibidos vigentes;
el detalle identifica el documento y quién lo compartió y permite descargarlo.

La referencia de las partes conserva los usuarios usados al conceder el permiso,
identificados como tales, y el nombre para mostrar disponible en ese momento.
No expone correo, nacimiento, reservas, privilegios ni datos privados del perfil.
Una referencia histórica no habilita un enlace a un perfil retirado ni permite
seguir nombres anteriores. No se atribuye un documento a otra cuenta por cambios
de presentación. La forma concreta de transporte y presentación queda para el plan.

Solo se devuelve el documento seleccionado y sus metadatos autorizados. No se
entregan otros destinatarios del titular ni sus otros documentos. Los conteos y
la paginación se limitan a lo autorizado para la cuenta consultante.

Si el titular está inactivo no se entrega el documento en listas, conteos,
detalle ni descarga. La ausencia se presenta como documento no disponible, sin
revelar el estado privado de la cuenta. Esto suspende la consulta efectiva, no
revoca el permiso ni modifica el original. Al reactivar al titular, el acceso
puede volver a consultarse únicamente si sigue sin revocar; no se reactivan
permisos revocados. La inactividad del destinatario conserva la pérdida de
sesión y acceso ya establecida en FEAT-003.

El permiso no permite editar metadatos, sustituir el original, extraer datos,
ver o modificar borradores/confirmados, abrir el historial privado, cargar en
nombre del titular ni proponer informes. Tampoco crea una copia en los documentos
propios del destinatario ni incorpora antecedentes a su historial.

### Revocar y volver a conceder

La revocación requiere acción explícita del titular sobre un destinatario y
documento concretos. Su confirmación bloquea las consultas y descargas que se
autoricen posteriormente, incluidas aperturas directas o solicitudes manipuladas.
El documento deja de estar disponible para ese destinatario en sus siguientes
consultas. Los demás permisos y el acceso propio del titular se conservan.

No se promete retirar bytes ya entregados o una descarga autorizada antes de
la revocación. La explicación de la descarga debe dejar claro que una copia
guardada fuera de MEDLINK no puede recuperarse mediante este control. Tampoco se
promete actualización instantánea de otras pestañas sin una nueva consulta.

Repetir una concesión ya vigente no multiplica permisos ni cambia su origen.
Repetir la revocación no revoca otros permisos. Una nueva concesión después de
revocar requiere otra confirmación explícita y las condiciones de creación
vigentes, conservando la trazabilidad de las concesiones y revocaciones previas.
Reintentar una operación antigua o recibir una respuesta tardía no debe reactivar
un acceso revocado ni deshacer una concesión posterior.

## 6. Autorización, integridad y recuperación propuestas

- Comprobar recurso, operación y destinatario en cada lista, detalle y descarga;
  no confiar en identificadores, titularidad ni estados aportados por el cliente.
  Un permiso de un documento no sirve para otro, aunque tenga los mismos bytes.
- Sin autorización, no devolver metadatos ni bytes ni distinguir documento ajeno,
  inexistente o acceso retirado. Las consultas propias mantienen su alcance;
  la separación de contratos se resolverá en el plan sin ampliar implícitamente
  el listado propio, procesamiento o historial.
- Al crear el permiso, tomar del contexto autenticado al titular y comprobar al
  destinatario seleccionado. No se permite conceder sobre un documento recibido
  ni compartirse un documento consigo mismo.
- Mantener como máximo un acceso vigente por documento y destinatario, también
  ante solicitudes repetidas o concurrentes. Concesión, revocación y trazabilidad
  se guardan de forma coherente, sin estados parciales ni efectos duplicados.
- Registrar actor, destinatario, documento, operación y momento de concesión o
  revocación como trazabilidad mínima del permiso, sin contenido médico en logs.
  No se incorpora un panel general de auditoría ni una política de eliminación.
- Aplicar la sesión y CSRF existentes a las operaciones de cambio. Una cuenta
  inactiva no puede operar; no se añaden suspensión/reactivación ni permisos de
  personal en esta entrega.
- Conservar `no-store`, retirada de contenido ante sesión incierta y descarte
  de respuestas obsoletas al cambiar de cuenta, documento o destinatario. No
  persistir archivos, contenido médico, títulos, otros metadatos documentales ni
  criterios personales en almacenamiento web, URL o logs. Las URL solo identifican
  pantallas y recursos, sin ese contenido. Las descargas mantienen la entrega
  privada del original.
- No comunicar éxito antes de confirmar persistencia. Ante respuesta incierta,
  ofrecer recuperar el estado guardado antes de otro cambio, sin reenvíos
  automáticos ni sobrescrituras silenciosas desde otra pestaña.
- Un original temporalmente inaccesible o cuya integridad no se pueda comprobar
  mantiene documento, metadatos y permiso. La descarga informa fallo recuperable,
  sin éxito vacío, borrado, copia sustituta ni pérdida de titularidad.
- Consultar lo compartido no modifica originales, perfil, salud, historial,
  extracción ni preferencias. La creación del permiso no publica nuevos documentos
  que el titular cargue después.

## 7. Presentación y exclusiones

Se proponen pantallas navegables con URL propia, enlaces directos, recarga y
Atrás/Adelante bajo el control de sesión existente. Se distinguen carga, vacío,
error recuperable, destinatario no disponible, permiso vigente/revocado, respuesta
incierta y original temporalmente inaccesible. No se confunde un error con no
tener documentos recibidos.

La interfaz mantiene español y la referencia visual del dashboard. Se comprueba
teclado, foco, mensajes y lectura adaptable a 360 y 1280 px sin depender solo del
color. Windows y la matriz real de navegadores/teléfonos conservan su validación
diferida; no se acreditan por esta especificación.

Quedan fuera:

- Permisos de aporte, propuestas de informes, aceptación/rechazo y su incorporación
  al historial; corresponden a los siguientes pasos de la fase 5.
- Compartir todo el historial, resultados estructurados, borradores, resumen de
  salud o categorías completas; concesión automática sobre documentos futuros.
- Invitaciones y aceptación del destinatario, vencimiento automático, permisos
  por lotes, grupos de destinatarios y reenvío del permiso por quien lo recibe.
- Notificaciones, correos, mensajería, enlaces públicos, acceso sin sesión o
  excepciones de emergencia.
- Visor integrado, impedir copias externas, edición, eliminación o sustitución de
  originales y confirmados, y nuevas capacidades de extracción.
- Verificación de identidad o credenciales, nuevas funciones de roles, paneles
  del personal, auditoría general, recuperación de cuentas o despliegue.
- Retención, eliminación, migraciones destructivas o evolución documental del resumen.

## 8. Criterios de aceptación propuestos

Los criterios son resultados exigibles a una futura implementación si se aprueba
el documento; no son pruebas ejecutadas ni tareas iniciadas.

| ID | Resultado observable requerido |
|---|---|
| CA-01 | El titular puede compartir un documento propio guardado con otra cuenta, desde Documentos, seleccionando un destinatario y confirmando el alcance. Una operación concede sobre un documento a una cuenta; cancelar o buscar no concede. |
| CA-02 | La selección reutiliza las reglas de búsqueda de FEAT-016, presenta la identidad permitida y exige cuentas activas y usuarios vigentes en ambas partes al conceder. Una selección obsoleta se revisa antes de crear; no hay permisos sobre documentos ajenos, incompletos ni sobre la propia cuenta. |
| CA-03 | El acceso es directo, sin invitación ni vencimiento automático. El destinatario encuentra en una sección separada los recibidos vigentes, con orden estable, paginación, detalle, identificación de procedencia y descarga de los mismos bytes del original. No se crea una copia propia. |
| CA-04 | Solo se devuelven los metadatos y el original autorizados. Conteos y listas respetan el permiso; no se exponen otros documentos, destinatarios, datos privados del perfil, resultados estructurados, borradores, intentos ni historial ajeno. |
| CA-05 | Consulta no permite editar, procesar, confirmar, aportar ni volver a compartir el documento. Profesión, visibilidad de salud y privilegios de personal no conceden acceso; no hay permiso recíproco ni sobre documentos futuros. |
| CA-06 | Cambiar o retirar usuario conserva los permisos anteriores ligados a las mismas cuentas y su identificación al conceder. Retirar bloquea búsqueda/perfil según FEAT-016, sin impedir revocar accesos; la interfaz explica esta diferencia sin convertir referencias históricas en enlaces a perfiles retirados. |
| CA-07 | El titular consulta destinatarios, estados y fechas y revoca por documento y cuenta. Tras confirmar, las consultas/descargas autorizadas posteriormente no entregan datos; enlaces directos no eluden la revocación. Otros destinatarios y el titular conservan su acceso. Se explica el límite respecto de datos ya entregados. |
| CA-08 | Repeticiones y concurrencia no duplican accesos vigentes ni dejan cambios parciales. Revocar es repetible; volver a conceder exige acción nueva y conserva trazabilidad. Operaciones antiguas y respuestas tardías no revierten decisiones posteriores. |
| CA-09 | Concesiones y revocaciones persisten tras recarga, nuevo ingreso y recreación de servicios con los volúmenes existentes. Fallos no anuncian éxito; respuesta incierta o conflicto permite recuperar el estado sin reenvíos ni sobrescrituras silenciosas. |
| CA-10 | Lista, detalle, descarga y gestión exigen autorización en backend, con sesión/CSRF reales donde corresponda, `no-store` y ausencia equivalente para recursos no autorizados o inexistentes. Cambiar cuenta, recurso o sesión retira contenido e invalida respuestas obsoletas. |
| CA-11 | Un fallo o alteración del original produce error recuperable sin entregar contenido inválido ni eliminar documento, metadatos o permisos. Recuperado el original íntegro, se puede descargar si el permiso sigue vigente. Las consultas no alteran información médica ni preferencias. |
| CA-12 | Carga, vacío, indisponibilidad, errores e incertidumbre se distinguen; navegación protegida, teclado y presentación a 360/1280 px funcionan con estilo coherente. Documentos propios y recibidos no se confunden. |
| CA-13 | La evidencia usa datos ficticios y entornos aislados, con titular, destinatario autorizado y tercera cuenta sin permiso; cubre aislamiento, revocación, persistencia, concurrencia y regresiones pertinentes. Se actualiza documentación y se cumplen revisiones técnicas y revisión final humana conforme a AGENTS.md. |
| CA-14 | Con titular inactivo, sus documentos compartidos no aparecen en listas/conteos ni se entregan por detalle o descarga, sin revelar la inactividad. Se conservan originales y permisos; tras reactivarlo solo vuelven a ser consultables los permisos no revocados. Un destinatario inactivo tampoco accede, conforme a la sesión existente. |

## 9. Decisiones parciales confirmadas — 2026-11-12

Se consultaron alternativas, consecuencias y recomendación. El usuario eligió:

| ID | Decisión | Alternativa no elegida y consecuencia | Respuesta confirmada |
|---|---|---|---|
| Q01 | Contenido compartido y descarga. | Añadir resultados de laboratorio confirmados habría ampliado la consulta de datos estructurados, manteniendo privados borradores e historial completo. | «Original y metadatos, con descarga (recomendado)». Se explicó que revocar no retira una copia ya descargada. |
| Q02 | Forma de conceder. | Invitación con aceptación dentro de MEDLINK habría añadido pendientes y rechazos antes de permitir acceso. | «Concesión directa dentro de MEDLINK (recomendado)». |
| Q03 | Vigencia. | Vencimiento opcional habría añadido accesos temporales y estados vencidos. | «Hasta que el titular revoque (recomendado)». |
| Q04 | Identificación al compartir. | Exigir usuario solo al destinatario habría permitido recibir documentos de un titular sin usuario y quizá sin nombre para mostrar. | «Ambos con usuario vigente al compartir (recomendado)». |
| Q05 | Cambio o retiro de usuario tras conceder. | Revocar automáticamente al retirar habría unido esa acción a la cancelación de comparticiones, además de ocultar el perfil. | «Conservar accesos; revocación separada (recomendado)». Se explicó el vínculo a las cuentas y la conservación de la identificación usada al conceder si falta usuario vigente. |
| Q06 | Tamaño de cada operación. | Varios documentos o destinatarios por envío habrían requerido selección múltiple y recuperación de resultados parciales. | «Un documento y una cuenta por operación (recomendado)». |
| Q07 | Efecto de inactivar al titular sobre lo compartido. | Mantener consulta hasta revocación habría permitido al destinatario acceder aunque el titular no pudiera entrar a gestionar sus permisos. | «Suspender mientras el titular esté inactivo (recomendado)». Se explicó que conserva el permiso y recupera consulta al reactivar, salvo revocación. |

Estas respuestas no aprueban el documento completo ni autorizan el plan. No se
introduce una tecnología o proveedor nuevo: un permiso de consulta es una
autorización entre cuentas para acceder a un documento concreto; no una copia
del original ni un cambio de su titular.

## 10. Estado de preparación y límites

El usuario autorizó comenzar únicamente la especificación de la siguiente feature
el 2026-11-12. Los enlaces con nombres de documentos en su solicitud se interpretan
como archivos locales del proyecto. FEAT-016 conserva su cierre; el estado Git
local inicial mostraba `main` limpio y el merge del PR #14 integrado.

Se trabaja en `codex/FEAT-017-comparticion-documentos`. Solo se crea `spec.md` en
la carpeta de la feature; se actualizan estado e índices documentales. No se
crean `plan.md` ni `tasks.md`, no se modifica código ni se eligen dependencias.
Las verificaciones de esta preparación son documentales, sin suites de aplicación.

Comprobación del principal del 2026-11-12: cinco documentos Markdown en UTF-8/LF,
277 enlaces locales y 51 anclas válidos; catorce criterios y siete decisiones
consecutivos. Solo existe `spec.md` en la nueva carpeta, sin cambios en `src/`;
diff revisado y `git diff --check` correcto. No se ejecutaron pruebas de aplicación.

No quedan consultas de producto pendientes identificadas después de Q01–Q07.
Las reglas complementarias y CA-01–CA-14 se presentan para revisión del usuario.
Si aparece otra decisión necesaria de alcance, permisos o integridad, se consultará.
Rutas concretas, contratos, modelos, restricciones y mecanismos de concurrencia
o recuperación corresponden al plan posterior, una vez autorizado.

La revisión del principal no sustituye la revisión técnica independiente del SDD
completo, que corresponde cuando existan spec, plan y tareas, antes de solicitar
la autorización que habilite implementar. Falta aprobación expresa de esta
especificación; preparar el borrador no autoriza avanzar de etapa.

## 11. Intento de revisión preliminar independiente — 2026-11-12

Se delegó a `technical-reviewer` una revisión limitada a esta especificación,
sus referencias y los cambios documentales de estado. El agente no pudo ejecutar
la revisión: el cliente informó que había alcanzado su límite de uso. No se
recibió un informe ni se acreditan revisión independiente o ausencia de hallazgos.

La comprobación del principal se mantiene como revisión propia. Esta limitación
no se presenta como aprobación técnica ni se resuelve creando documentos de otra
etapa. La revisión independiente obligatoria del SDD completo se conserva antes
de solicitar autorización para implementar, cuando existan spec, plan y tareas.

## 12. Aprobación de la especificación y autorización del plan — 2026-11-12

El usuario indica «Spec.md queda aprobado. Ahora prepara plan.md». Se registra
la aprobación del documento completo, incluidas las reglas complementarias y
CA-01–CA-14. Autoriza únicamente preparar una hoja de ruta técnica de alto nivel,
sin repetir la especificación y consultando antes las decisiones técnicas
relevantes todavía no definidas. No autoriza código ni `tasks.md`.

Se consultan persistencia del permiso y sus eventos y separación de la consulta
recibida respecto de los endpoints propios. Las consultas no son decisiones
confirmadas ni aprobación del futuro plan mientras no haya respuesta.

## 13. Decisiones técnicas confirmadas antes del plan — 2026-11-12

Se presentaron alternativas, consecuencias y recomendación antes de redactar el
plan. El usuario confirmó:

| ID | Decisión | Respuesta |
|---|---|---|
| T01 | Un registro estable por documento y destinatario, con estado y versión, más un registro de eventos que conserva concesiones y revocaciones anteriores; frente a crear un registro distinto por cada ciclo. | «Permiso estable por par y registro de eventos (recomendado)». |
| T02 | Endpoints separados para consulta y descarga de recibidos, conservando los endpoints actuales de documentos para el titular; frente a ampliar detalle y descarga actuales para ambos contextos. | «Endpoints separados para documentos recibidos (recomendado)». |

Se explicó que la versión detecta conflictos entre pestañas y que los eventos
conservan trazabilidad sin sobrescribirla. Los endpoints son direcciones de la
API; su separación mantiene explícita la autorización de cada contexto. Ambas
elecciones utilizan Django y PostgreSQL existentes, sin herramientas nuevas.
Estas confirmaciones permiten redactar el plan; no aprueban su contenido ni
autorizan tareas, migraciones ejecutadas o código.

## 14. Aprobación del plan y autorización de tareas — 2026-11-12

El usuario indica «Plan.md queda aprobado. Ahora crea tasks.md» exclusivamente
desde spec y plan aprobados, con tareas pequeñas, ordenadas, verificables y con
resultado observable. Se registra la aprobación completa del plan y la
autorización limitada para preparar el desglose. Si falta una decisión necesaria,
se detiene el trabajo afectado y se consulta, sin resolverla desde las tareas.

Esta autorización no aprueba anticipadamente `tasks.md` ni permite implementar.

## 15. Aprobación de tareas e implementación — 2026-11-12

El usuario indica «feat017 aprobada, marcala e implementala». Quedan aprobadas
las sesenta tareas y autorizado implementar y verificar el SDD completo. La
revisión independiente previa consta en el plan, sección 5. La aprobación final
de la implementación y el cierre siguen pendientes.

## 16. Revisión final y cierre — 2026-11-12

El usuario confirma la revisión, solicita cerrar FEAT-017 y autoriza los commits
y su publicación en GitHub. Feature completada, 60/60 tareas; aprobación final,
evidencia y límites en [tasks.md, sección 16](tasks.md#16-revisión-final-y-cierre-aprobados--2026-11-12).
La integración en `main` y el despliegue conservan su autorización separada.
