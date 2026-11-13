# FEAT-018 — Aportes de informes y aceptación del titular

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-12.
Autorización actual: Revisión final y cierre aprobados; commit y publicación de la rama en GitHub autorizados el 2026-11-12.
Aprobación del documento completo: Usuario, 2026-11-12; sección 15.
Confirmaciones parciales: Q01–Q08 y Q10–Q12, usuario, 2026-11-12; sección 12.

Las confirmaciones parciales no aprueban el resto del documento ni autorizan
`plan.md`, `tasks.md`, código, dependencias o migraciones. Esta preparación no
inicia implementación ni cierra la fase 5.

El usuario aprobó después el documento completo y autorizó exclusivamente el
plan técnico, con consulta previa de decisiones relevantes. Las reglas y
CA-01–CA-18 quedan aprobados; los encabezados y estados de preparación
conservados en el cuerpo describen esa etapa histórica, sin dejar reglas
pendientes. La aprobación posterior del plan y la autorización vigente se
registran en la sección 17; la aprobación de tareas e implementación, en la 18.

## 1. Problema y objetivo

MEDLINK permite compartir el original y los metadatos de un documento con otra
cuenta, consultar lo recibido y revocar ese acceso. Ese permiso no permite
aportar informes. Tampoco existe un recorrido para que el titular reciba una
propuesta ajena, decida sobre ella y consulte lo aceptado en su historial.

Esta feature continúa la fase 5 del roadmap: autorización explícita de aporte,
presentación de un informe y aceptación del titular antes de incorporarlo al
historial, conservando contenido, autoría y aceptación.

El usuario confirmó que cada informe se refiere a **un documento seleccionado**
y se escribe como **texto dentro de MEDLINK**. No se incorpora la alternativa
de carga de un archivo adjunto como forma de presentar el informe en esta feature.
Las decisiones confirmadas se desarrollan a continuación. Las reglas
complementarias de validación, recorrido y presentación se proponen para la
aprobación del documento completo; no se atribuyen a respuestas parciales que
no las incluyeron.

## 2. Fuentes y estado actual comprobado

- [Misión](../../constitution/mission.md), secciones 3–7: cuenta común, control
  del titular, autorización específica para aportar, propuestas fuera del
  historial aceptado y conservación de autoría. Aceptar no acredita al autor
  ni equivale a validación clínica de MEDLINK.
- [Roadmap, fase 5](../../constitution/roadmap.md#fase-5--colaboración):
  compartición selectiva completada; autorización de informes y revisión con
  aceptación pendientes. Rechazo, corrección y efecto de cambios de permisos
  deben definirse en esta preparación.
- [Arquitectura](../../constitution/architecture.md), secciones 4 y 6–10:
  informes y aportes como responsabilidad propia, autorización por operación
  y recurso, procedencia e incorporación coherente sin duplicados.
- [Stack](../../constitution/tech-stack.md),
  [convenciones](../../constitution/conventions.md) y [AGENTS.md](../../../AGENTS.md):
  base técnica vigente, interfaz en español, referencia del dashboard, recuperación
  de resultados inciertos y autorizaciones de cada etapa SDD.
- [FEAT-003](../FEAT-003-identidad-acceso/spec.md) y
  [FEAT-004](../FEAT-004-navegacion-rutas/spec.md): cuentas activas, sesión,
  CSRF, rutas protegidas y retirada de datos privados ante identidad incierta.
- [FEAT-009](../FEAT-009-documentos-personales/spec.md) y
  [módulo documental](../../../docs/modules/documents.md): originales privados,
  metadatos y consulta del titular; no se sustituyen archivos al aportar.
- [FEAT-012](../FEAT-012-extraccion-revision-laboratorio/spec.md) y
  [FEAT-013](../FEAT-013-historial-cronologico/spec.md): revisión y confirmación
  de laboratorio, procedencia e historial propio. Un informe de otra cuenta
  no es un resultado de extracción ni una corrección del laboratorio confirmado.
- [FEAT-016](../FEAT-016-busqueda-perfiles/spec.md): identidad de cuenta,
  usuario modificable/retirable, búsqueda y consulta limitada del perfil.
- [FEAT-017](../FEAT-017-comparticion-documentos/spec.md), su
  [plan](../FEAT-017-comparticion-documentos/plan.md),
  [tareas](../FEAT-017-comparticion-documentos/tasks.md) y
  [módulo de compartición](../../../docs/modules/sharing.md): consulta y
  descarga por documento/destinatario, referencias históricas, gestión y
  revocación. Sus exclusiones de aporte describen el alcance de aquella entrega;
  no impiden especificarlo ahora como capacidad separada.

Inspección por lectura sobre HEAD `1cb345e`, con FEAT-017 integrada en `main`
mediante el PR #15. No se ejecutaron servicios, suites ni recorridos nuevos.

| Base inspeccionada | Resultado relevante para esta feature |
|---|---|
| [Permisos](../../../src/backend/apps/sharing/models.py) y [servicios](../../../src/backend/apps/sharing/services.py) | Acceso estable por documento/destinatario, concesión y revocación recuperables. No existe facultad de aporte ni propuesta de informe. Consulta vigente no puede interpretarse como autorización para aportar. |
| [Pruebas de compartición](../../../src/backend/apps/sharing/tests/test_sharing.py) | Casos existentes de aislamiento, identidades históricas, revocación, inactividad, recuperación y concurrencia. Su lectura no acredita una nueva ejecución. |
| [Modelo de salud](../../../src/backend/apps/health/models.py) y [consulta de historial](../../../src/backend/apps/health/history.py) | El historial se deriva de laboratorios confirmados por documento. No existe un registro de informe ajeno aceptado; añadirlo debe distinguir las dos procedencias. |
| [Pruebas del historial](../../../src/backend/apps/health/tests/test_history.py) | Comprueban consulta propia, límites, fechas, aislamiento y conservación de confirmados ante indisponibilidad del original. Son base de regresión, no pruebas de informes. |
| [Rutas backend](../../../src/backend/config/urls.py), [navegación](../../../src/frontend/src/app/App.tsx) y [pantalla de historial](../../../src/frontend/src/features/history/HistoryPage.tsx) | Existen documentos propios, recibidos, revisión de laboratorio e historial. No hay API ni pantallas para autorizar aportes, redactar, presentar o aceptar informes. |

## 3. Participantes y límites heredados

- **Titular:** persona a quien pertenece el documento y el historial; autoriza
  aportes y decide si incorpora un informe propuesto.
- **Autor del aporte:** otra cuenta autorizada para presentar un informe sobre
  el documento seleccionado. Conserva su identidad como autora del contenido.
- Las participaciones no son tipos de cuenta nuevos. Una persona puede gestionar
  sus documentos y aportar a otra persona cuando esté autorizada.
- La profesión declarada, la salud visible, ser destinatario de un documento
  o tener privilegios de personal no conceden por sí mismos permiso de aporte.
- La aceptación corresponde al titular, sin facultades implícitas para el autor,
  Soporte, Administrador o superusuario técnico.
- El permiso de aporte no implica acceso general ni recíproco al historial y no
  permite volver a compartir recursos recibidos.

## 4. Autorización de aporte confirmada

- El titular habilita expresamente aportar para un documento propio guardado
  y un destinatario con consulta vigente. No se habilita automáticamente sobre
  permisos existentes ni al conceder una consulta nueva.
- Ambas cuentas deben estar activas y tener usuario vigente al habilitar o
  renovar la facultad. El titular confirma documento, cuenta e identificación
  vigente antes de ampliar permisos; una selección obsoleta debe revisarse.
- La facultad permanece hasta retirarla o revocar la consulta. Retirar solo
  aporte conserva la consulta; revocar consulta impide también aportar. Volver
  a conceder consulta requiere una habilitación explícita nueva para aportar,
  sin revivir la facultad anterior.
- Permisos e informes quedan ligados a las cuentas. Cambiar o retirar usuario
  no revoca facultades anteriores ni cambia autoría. No se exige usuario vigente
  para retirar permisos, consultar el trabajo propio o resolver propuestas.
- Enviar exige consulta y aporte efectivos en ese momento. La inactividad del
  titular impide nuevos envíos mientras dure, sin borrar propuestas ni permisos.
  Reactivarlo permite enviar solo si consulta y aporte siguen vigentes.
- Ninguna autorización concede acceso a otros documentos, resultados de
  laboratorio, historial privado o propuestas de otros autores.

La gestión se propone desde el acceso compartido del documento: identificar
por separado consulta y aporte, explicar el alcance y confirmar sus cambios.
Se conserva la identificación vigente al habilitar y la referencia histórica
cuando corresponda, sin revelar correo, nacimiento, reservas o privilegios.
Revocar mantiene el efecto de FEAT-017 sobre solicitudes posteriores; no retira
copias externas ni promete actualización inmediata de otras pestañas.

## 5. Contenido y preparación del informe

### Campos confirmados

| Dato | Regla |
|---|---|
| Documento | Uno seleccionado, perteneciente al titular que autoriza el aporte. No se vincula un informe a varios documentos. |
| Título | Obligatorio para enviar, hasta 160 caracteres. |
| Contenido | Obligatorio para enviar, texto simple con párrafos, hasta 10.000 caracteres. No es un archivo adjunto. |
| Fecha del informe | Opcional, indicada por el autor; fecha de calendario del informe, distinta de documento, envío y aceptación. Si falta, se mantiene sin fecha. |
| Autor, titular y momentos técnicos | Obtenidos por el sistema del contexto autorizado; el cliente no puede atribuir el informe a otra cuenta ni elegir quién acepta. |

Como validación complementaria propuesta, título y contenido deben contener
al menos un carácter distinto de espacio al enviar; los límites se aplican
tras recortar espacios externos, sin truncamiento silencioso. Se conservan
párrafos como texto, sin interpretar HTML o formato ejecutable. Una fecha
aportada debe ser válida; no se autocompleta con la del documento ni se atribuye
al informe la fecha de una consulta o diagnóstico.

### Borrador privado confirmado

El autor puede guardar explícitamente un borrador editable y retomarlo después
de recargar o volver a entrar. Solo él puede consultarlo; el titular no ve
borradores ni sus conteos. Guardar no envía ni incorpora al historial.

Se propone que un borrador pueda estar incompleto, respetando los límites y
formatos de los campos presentes. Para crearlo, seleccionar el documento desde
una consulta y facultad de aporte vigentes; el vínculo a documento y titular
queda establecido, sin trasladar silenciosamente el borrador a otro recurso.

El autor conserva y puede editar sus borradores aunque pierda los permisos o
la otra cuenta quede inactiva; enviarlos requiere recuperar consulta y aporte
efectivos. Se propone advertir antes de salir con cambios sin guardar, sin
guardarlos automáticamente en el navegador. No se incorpora borrado de
borradores en esta entrega.

## 6. Envío, decisión y correcciones

### Envío y estados

Enviar es una acción explícita distinta de guardar. El backend vuelve a comprobar
cuentas, documento, permisos y contenido. Un envío persistido fija título,
contenido, fecha, autor, titular y referencia documental: no se edita después.

| Situación | Consulta y operaciones |
|---|---|
| Borrador | Solo autor; editable y guardable. Envío sujeto a permisos efectivos. No está en recibidos ni historial. |
| Pendiente | Autor y titular consultan el contenido enviado. El titular puede aceptar o rechazar; el autor puede retirar. No está en el historial aceptado. |
| Aceptado | Se conserva el contenido aceptado, autoría y constancia de aceptación; aparece en el historial del titular. El autor consulta su propio envío y estado. |
| Rechazado | Se conserva la propuesta y la decisión, sin incorporación al historial. El autor puede presentar una corrección nueva con permiso vigente. |
| Retirado | Se conserva el envío y la retirada, sin incorporación ni aceptación posterior. No se presenta como borrado ni como rechazo del titular. |

Las situaciones corresponden a las decisiones confirmadas. Como regla
complementaria, aceptado, rechazado y retirado son resultados definitivos de
esa propuesta; no se reabre, edita o cambia de decisión. El rechazo no incorpora
un hilo de comentarios ni un campo de motivo en esta entrega. Los momentos y
actores de envío, aceptación, rechazo y retirada quedan registrados según la
operación que efectivamente ocurrió.

Antes de enviar se propone mostrar titular, documento, contenido y consecuencias;
antes de aceptar o rechazar, mostrar la propuesta completa e identificar al autor
como cuenta, con profesión declarada cuando exista, sin acreditación profesional.
Aceptar expresa la decisión del titular de incorporar ese texto; no certifica
su validez clínica ni cambia datos de salud por sí mismo.

### Retirada, revocación y corrección confirmadas

El autor puede retirar únicamente una propuesta propia pendiente, incluso
si perdió consulta o aporte. No puede retirar una ya aceptada o rechazada.
El titular puede resolver pendientes recibidos aunque haya revocado permisos
o el autor esté inactivo. Se mantiene la exigencia de sesión activa del actor.

Corregir crea otra propuesta vinculada, con aceptación independiente, sin
sustituir ni modificar automáticamente la anterior. Si la anterior sigue
pendiente, el autor puede retirarla explícitamente; el nuevo envío por sí solo
no lo hace. Si ambas se aceptan, ambas quedan consultables en el historial,
señalando cuál corrige a cuál. No se introduce una versión vigente que oculte
lo previamente aceptado.

Se propone limitar el vínculo de corrección a otro envío del mismo autor,
documento y titular; no permite declarar que se corrige un informe ajeno o un
borrador privado. El título, contenido y fecha de la corrección se presentan
como otro informe. Su enlace al anterior no concede permisos adicionales.

No se impone una única entrada de informe por documento: diferentes propuestas
pueden tener decisiones independientes. Reintentar un mismo envío no debe crear
otra propuesta; esto se distingue de presentar deliberadamente otro informe.

## 7. Consulta, identidad y cambios de disponibilidad

El autor conserva consulta de sus propios envíos y estados después de perder
el permiso documental, sin acceder al original, al historial ajeno o a informes
de otras personas. Su borrador continúa privado. El titular conserva las
propuestas recibidas y lo aceptado; retirar o revocar no borra esos registros.

Se propone mostrar referencias de las cuentas usadas al habilitar/enviar,
identificadas como históricas si corresponde, sin exponer datos privados ni
enlazar un usuario retirado como perfil vigente. Cambiar nombre o profesión no
reatribuye textos; las referencias conservan las cuentas, sin seguir alias
anteriores ni transferir autoría a otra persona.

Consultar el trabajo propio no requiere actividad de la otra cuenta. Una cuenta
inactiva no puede actuar desde una sesión anterior, conforme a FEAT-003. El
informe propio sigue consultable por el participante activo, sin revelar el
estado privado de la contraparte. Sus datos actuales de perfil y documento no
se entregan por esa vía: cada consulta adicional mantiene su permiso específico.

Se propone conservar la consulta del informe y las decisiones del titular ante
indisponibilidad temporal del archivo original. La descarga informa el fallo y
mantiene las reglas de integridad de Documentos; no se sustituye el archivo ni
se afirma que el informe demuestra haber leído un original disponible. El
vínculo y el texto persistido se conservan, como procedencias distintas.

## 8. Historial, navegación y presentación propuestos

Esta sección desarrolla el recorrido aprobado con decisiones locales de
presentación para revisar en el documento completo; Q09 no es una aprobación
humana independiente.

- Añadir una sección protegida «Informes», accesible desde la navegación principal,
  que permita encontrar borradores y envíos propios y, por separado, propuestas
  recibidas. Así se recupera el trabajo propio sin pasar por un documento cuyo
  permiso pudo revocarse. No se agregan notificaciones o correos.
- Desde la gestión del documento propio se habilita/retira aporte por destinatario
  y se accede a los informes recibidos de ese documento. Desde el recibido con
  aporte efectivo se puede iniciar un informe; sin esa facultad no se ofrece envío.
- El titular consulta pendientes y decisiones fuera del historial aceptado.
  El autor encuentra sus borradores y envíos con el estado persistido. Las listas
  tienen orden estable por última actividad e identificador y veinte elementos
  por página, siguiendo las pantallas existentes; no acumulan páginas obsoletas.
- Cada detalle identifica el contexto propio o recibido, título, fecha del informe
  o ausencia, texto completo, partes y fechas técnicas pertinentes, estado y
  vínculo de corrección cuando exista. La consulta del documento de origen
  utiliza los permisos propios o compartidos existentes; el informe no crea
  un permiso documental nuevo.
- Cada informe aceptado añade una entrada «Informe aportado» al historial propio,
  con título, autoría, fecha del informe o ausencia, aceptación y acceso al texto
  y procedencia. No muestra número de analitos ni se presenta como laboratorio.
- El historial reúne laboratorios confirmados e informes aceptados y conserva
  veinte entradas por página. El orden se calcula sobre el conjunto completo:
  fecha de emisión revisada del laboratorio o fecha del informe descendentes,
  ausentes al final; desempate por confirmación/aceptación descendente y una
  identidad de entrada estable. No se usa la fecha del documento como sustituto.
  Se conserva la distinción de fechas corregidas, ausentes y conflictivas del
  laboratorio; las entradas sin fecha se presentan bajo una denominación que
  admita ambos tipos. La consulta previa de resultados sigue disponible.
- Las pantallas navegables tendrán URL propia, recarga y Atrás/Adelante, y conservarán
  la página al volver. Las rutas concretas y contratos se definirán en el plan.
  Una página desaparecida permite volver a la primera, sin fingir un conjunto vacío.

La interfaz conserva español, estilo del dashboard, teclado, foco, lectura a
360/1280 px y mensajes que no dependan solo del color. Distingue carga, vacío,
error recuperable, consulta/aporte no disponibles, borrador guardado, envío
pendiente, decisión, retirada, conflicto y respuesta incierta. Las comprobaciones
de Windows y otros navegadores/teléfonos mantienen su validación diferida.

## 9. Integridad, privacidad y recuperación

Estas garantías derivan de la constitución y desarrollan las decisiones previas:

- Aplicar autorización en backend por operación, recurso y campos, incluidas
  listas, conteos, detalle, guardado, envío, retirada, aceptación y rechazo.
  No confiar en actores, permisos o estados enviados por el navegador.
- No entregar borradores al titular, propuestas a otras personas ni contenido
  por privilegios de personal. Recursos inexistentes y no autorizados no deben
  revelar diferencias que permitan descubrir textos, participantes o estados.
- Registrar autor, titular, documento, contenido y decisiones coherentemente,
  sin contenido médico en logs. No atribuir el informe al extractor ni convertir
  la aceptación en validación clínica por la plataforma.
- Aceptar e incorporar al historial es una única decisión persistida, sin
  entradas duplicadas o estados parciales. Aceptar, rechazar y retirar en
  concurrencia no pueden tener resultados finales incompatibles: la operación
  que ya no sea válida debe informar conflicto y permitir recuperar lo vigente.
- Repetir una escritura no duplica envíos o decisiones. Una operación antigua
  no reactiva permisos, cambia una decisión posterior ni sobrescribe contenido.
  Vistas obsoletas no guardan silenciosamente sobre un borrador más reciente.
- No anunciar éxito antes de confirmar persistencia. Una respuesta perdida
  deja un resultado incierto que se recupera antes de otro cambio; no se reenvían
  escrituras automáticamente ni se interpreta navegar como cancelar el servidor.
- Permisos, borradores, envíos y decisiones se conservan tras recarga, reingreso
  y recreación de servicios que mantenga los volúmenes. Un fallo recuperable no
  elimina contenido persistido, originales o laboratorios confirmados.
- Mantener sesión/CSRF, respuestas privadas sin caché (`no-store`), retirada de
  contenido ante sesión incierta y descarte de respuestas tardías al cambiar de
  cuenta o contexto. No guardar textos o datos médicos en almacenamiento web,
  URL o logs. Los enlaces solo identifican pantallas y recursos.
- Usar datos ficticios y entornos aislados para la futura evidencia. No enviar
  documentos a terceros, introducir servicios externos o ejecutar borrados por
  preparar o implementar esta capacidad.

Los mecanismos de persistencia, coordinación entre módulos, concurrencia,
recuperación y contratos se concretarán exclusivamente en un plan autorizado.
No se selecciona ahora una tecnología, dependencia o herramienta nueva.

## 10. Exclusiones propuestas

Además de las alternativas descartadas en las respuestas, se propone mantener
fuera de esta entrega:

- Informes generales sin documento, adjuntos, editor de formato enriquecido,
  generación automática de informes o interpretación clínica de MEDLINK.
- Edición o eliminación de originales y laboratorios confirmados; edición,
  retirada o sustitución de informes ya aceptados y borrado de propuestas.
- Comentarios, mensajería, motivos de rechazo, notificaciones, correo o invitaciones.
- Compartir informes aceptados con terceros o ampliar FEAT-017 a resultados,
  historial completo, permisos por lote, grupos o recursos futuros.
- Actualización automática del resumen de salud, perfil o visibilidad por
  aceptar un informe; acceso público o excepciones de emergencia.
- Verificación de identidad real o profesional, paneles de personal, auditoría
  general, retención/eliminación, recuperación de cuentas y despliegue.

Las exclusiones de edición no impiden las correcciones vinculadas confirmadas:
son nuevas propuestas que conservan las anteriores.

## 11. Criterios de aceptación propuestos

Son resultados exigibles si se aprueba el documento completo; no son tareas
iniciadas ni comprobaciones ejecutadas.

| ID | Resultado observable requerido |
|---|---|
| CA-01 | El titular habilita aporte explícitamente por documento y destinatario con consulta vigente, cuentas activas y usuarios vigentes al habilitar/renovar. Una selección obsoleta se revisa. Compartir o consultar un perfil no habilita aporte. |
| CA-02 | Retirar aporte conserva consulta; revocar consulta impide nuevos aportes. Volver a conceder consulta no revive el aporte. Cambiar/retirar usuario conserva facultades anteriores ligadas a las mismas cuentas y permite retirar permisos sin usuario vigente. |
| CA-03 | El autor guarda y retoma un borrador propio privado, también incompleto dentro de los límites. El titular y terceros no lo reciben ni lo cuentan; perder permisos conserva lectura/edición del autor, pero bloquea enviar. |
| CA-04 | Enviar exige título y texto no vacíos dentro de 160/10.000 caracteres, fecha opcional válida y un documento con consulta/aporte efectivos. Texto simple y párrafos se conservan; no se asignan autor, titular, fechas médicas o contenido por inferencia. |
| CA-05 | Guardar y enviar son operaciones distintas. Enviar fija contenido y referencia de autor/documento y produce una propuesta pendiente que el titular puede revisar completa fuera del historial aceptado. No se edita el envío. |
| CA-06 | Solo el titular acepta o rechaza lo recibido; el autor solo retira envíos propios pendientes. Propuestas aceptadas, rechazadas o retiradas no cambian de decisión ni se editan. Una retirada conserva el envío e impide aceptarlo. |
| CA-07 | Aceptar conserva texto, título, fecha, cuenta autora, titular, documento y actor/momento de aceptación, e incorpora una sola entrada de informe al historial. Rechazar o retirar no incorpora entradas. No sobrescribe originales o laboratorios confirmados. |
| CA-08 | Revocar no elimina propuestas ni impide al titular resolver pendientes, incluso con autor inactivo. El autor conserva sus envíos/estados y puede retirar pendientes sin permiso documental, sin obtener el original, historial ajeno ni informes de otros autores. |
| CA-09 | Una corrección es otro informe vinculado del mismo autor/documento/titular, requiere un nuevo envío autorizado y aceptación independiente. No cambia ni retira automáticamente el anterior; ambos aceptados siguen consultables con su relación visible. |
| CA-10 | La inactividad del titular bloquea envíos, sin borrar trabajo o permisos; su reactivación no revive facultades revocadas. Un participante activo consulta su trabajo aunque la otra cuenta esté inactiva; una cuenta inactiva no opera mediante sesión anterior. |
| CA-11 | Listas, detalle, vínculos y conteos respetan cada participación; sin autorización no se revela contenido, existencia o datos privados. Profesión, salud visible y privilegios de personal no conceden permisos adicionales. |
| CA-12 | El historial integra únicamente laboratorios confirmados e informes aceptados, con tipos/procedencias distintos, orden global, veinte entradas por página y fechas según sección 8. Una fecha ausente no se reemplaza por documento, envío o aceptación. |
| CA-13 | Concurrencia y repeticiones no duplican propuestas o aceptaciones, aceptan contenido distinto del revisado ni dejan decisiones incompatibles. Cambios obsoletos informan conflicto y recuperación; reintentar una operación antigua no altera un resultado posterior. |
| CA-14 | Fallos o respuestas inciertas no anuncian éxito falso, pierden trabajo persistido ni repiten escrituras automáticamente. Se recupera estado antes de continuar; datos y decisiones sobreviven a reingreso y recreación con volúmenes conservados. |
| CA-15 | Un original temporalmente inaccesible conserva vínculos, textos y decisiones consultables; descargar informa el fallo sin entregar éxito vacío ni ampliar permisos. No se altera el original para aceptar un informe. |
| CA-16 | Navegación propia, desde documento y desde historial permite recuperar el recorrido; carga/vacío/error/conflicto se distinguen. Recarga y Atrás/Adelante mantienen recurso/página, y una página desaparecida permite volver a la primera. |
| CA-17 | Sesión/CSRF y privacidad se conservan en lecturas y cambios; cuenta/ruta distintas o sesión incierta retiran datos y descartan respuestas tardías. No se persisten textos médicos en navegador, URL o logs. |
| CA-18 | Presentación, teclado y foco resultan utilizables a 360/1280 px conforme al dashboard. Evidencia ficticia, documentación y revisiones distinguen controles ejecutados, pendientes y compatibilidad diferida, sin atribuir aprobación por inferencia. |

## 12. Decisiones confirmadas — 2026-11-12

La numeración conserva las consultas de preparación; Q09 corresponde al desarrollo
local propuesto de navegación/presentación, no a una respuesta del usuario.

| ID | Confirmación del usuario | Alcance |
|---|---|---|
| Q01 | Informes por documento seleccionado. | No son informes generales del titular ni abarcan varios documentos. |
| Q02 | Texto escrito dentro de MEDLINK. | No se presenta un PDF o imagen adjuntos. |
| Q03 | Aporte adicional a consulta vigente hasta retirarlo o revocar consulta. | Requiere habilitación explícita; retirar solo aporte conserva consulta. |
| Q04 | Enviado inmutable; corrección mediante propuesta vinculada. | No se sobrescribe el texto que recibió el titular. |
| Q05 | El titular puede aceptar o rechazar pendientes tras revocar. | Revocar impide envíos nuevos, sin borrar ni bloquear decisiones sobre recibidos. |
| Q06 | Título, contenido y fecha opcional con límites propuestos. | Título obligatorio hasta 160, texto simple con párrafos hasta 10.000 y fecha propia opcional, sin sustitución por documento o aceptación. |
| Q07 | Borrador privado y retirada de pendientes sin borrado. | Preparación guardable; titular ve solo lo enviado y una retirada impide aceptar. |
| Q08 | Autor conserva consulta de sus envíos y estado. | No se abre el documento o historial ajeno por conservar su texto. |
| Q10 | Nuevo informe vinculado sin sustituir automáticamente lo anterior. | Aceptación independiente; retirar un pendiente requiere acción explícita; ambos aceptados siguen consultables. |
| Q11 | Conservar trabajo; exigir permisos vigentes para enviar. | Borradores propios editables sin permiso, retirada de propios pendientes sin permiso, titular activo resuelve aunque autor inactivo; inactividad del titular bloquea envíos y nueva consulta no revive aporte. |
| Q12 | Usuarios vigentes al habilitar/renovar aporte; permisos posteriores ligados a cuentas. | Cambiar/retirar usuario después no revoca; retirar permisos y resolver propuestas no exige usuario vigente. |

No quedan consultas de producto indispensables pendientes identificadas por el
principal. Las decisiones parciales se registran con su alcance; validaciones
complementarias, presentación, exclusiones y criterios requieren aprobación del
documento completo. No hay aprobación humana de esa totalidad todavía.

## 13. Estado de preparación y revisión

Se prepara únicamente esta especificación en la rama
`codex/FEAT-018-aportes-informes`, desde `main` en `1cb345e`. No existen
`plan.md` ni `tasks.md` de FEAT-018 ni cambios de código, dependencias o datos.
No se han ejecutado pruebas de aplicación por este trabajo documental.

Comprobación documental inicial del principal: cinco Markdown en UTF-8/LF, 290 enlaces
locales y 52 anclas válidos; dieciocho criterios consecutivos y únicamente
`spec.md` en la carpeta de la feature. `git diff --check` correcto; solo cambios
documentales en spec, roadmap, changelog e índices. Esta comprobación no acredita
funcionamiento de la aplicación ni es una revisión independiente.

La revisión obligatoria del SDD completo tendrá lugar cuando las etapas
expresamente autorizadas permitan disponer de los tres documentos, antes de
habilitar implementación. La lectura del principal no sustituye esa revisión
ni la revisión preliminar independiente registrada a continuación.

## 14. Revisión preliminar independiente — 2026-11-12

Se delegó al rol configurado `technical-reviewer`, con contexto nuevo y encargo
limitado a esta spec. Inspeccionó directamente el documento completo, AGENTS.md,
guía y configuración de revisión, constitución, fuentes pertinentes de
FEAT-003/004/009/012/013/016/017 y documentación de compartición; leyó modelos,
servicios, identidades, rutas, historial y pruebas de compartición/historial.
La falta de plan y tareas corresponde a la autorización actual, no a un defecto.

Resultado: **sin hallazgos confirmados, bloqueos documentales demostrados ni
decisiones de producto indispensables pendientes identificadas**. Contrastó
autorización adicional, borradores privados, envíos inmutables, decisiones
definitivas, correcciones sin sustitución, consulta propia tras revocar,
inactividad/usuarios retirados e historial mixto con orden global.

Tratamiento: no hubo hallazgos que corregir. Se conservan dos observaciones
opcionales para examinar al preparar un futuro plan autorizado:

- Concretar las referencias históricas de envío cuando ya no haya usuario
  vigente; las funciones actuales de [Perfiles](../../../src/backend/apps/profiles/discovery.py)
  exigen usuario vigente para construir referencias nuevas. La nueva capacidad
  debe respetar la continuidad de permisos ya confirmada.
- Aplicar actividad por operación; el auxiliar actual de
  [Compartición](../../../src/backend/apps/sharing/services.py) rechaza cualquier
  cuenta inactiva, mientras esta spec permite que el titular activo resuelva
  propuestas recibidas de un autor inactivo.

Son advertencias sobre reutilización del código actual, no decisiones nuevas
de producto ni autorización para diseñar o implementar su solución ahora.

Límites: no ejecutó suites, builds, instalaciones, migraciones, servicios ni
comprobaciones documentales; leyó pruebas y tomó los resultados documentales
aportados por el principal. No modificó archivos. Heredó sandbox y aprobaciones,
sin aislamiento propio de solo lectura; la restricción de inspección fue de
comportamiento. La revisión no garantiza ausencia de defectos, no aprueba la
spec ni sustituye la revisión del SDD completo antes de implementar.

Comprobación final tras registrar el informe: cinco Markdown UTF-8/LF, 292
enlaces locales y 52 anclas válidos; dieciocho criterios consecutivos, solo
`spec.md` en la feature y sin cambios de aplicación. Las comprobaciones
documentales no acreditan funcionamiento de la nueva capacidad.

## 15. Aprobación de la especificación y autorización de plan — 2026-11-12

El usuario indica «Spec.md queda aprobado» y solicita preparar `plan.md` como
hoja de ruta técnica de alto nivel, directa y sin repetir la especificación.
La aprobación comprende el documento completo, sus reglas complementarias,
presentación, exclusiones y dieciocho criterios de aceptación.

Se autoriza exclusivamente consultar decisiones técnicas todavía no definidas
y redactar el plan derivado de esta spec y la constitución. No se autorizan
`tasks.md`, implementación, dependencias, migraciones, commits o publicación.
Las confirmaciones técnicas posteriores se registrarán aparte, sin modificar
por inferencia el alcance de producto aprobado.

## 16. Decisiones técnicas confirmadas antes del plan — 2026-11-12

| ID | Confirmación del usuario | Consecuencia técnica |
|---|---|---|
| T01 | Ampliar el permiso existente y su registro de operaciones. | Consulta y aporte comparten la versión del acceso por documento/destinatario; la revocación de consulta retira aporte en la misma transacción. Se conservan identificación histórica y eventos. |
| T02 | Un registro de informe con ciclo de estados y operaciones recuperables. | Identificador estable, edición solo como borrador, contenido fijo al enviar y decisión con actor/fecha. No se copia entre tablas de borrador, envío y aceptado. |
| T03 | Unir consultas en PostgreSQL antes de ordenar y paginar. | Proyecciones mínimas de laboratorios e informes aceptados, sin tabla histórica adicional ni migración de los laboratorios previos. |

Estas confirmaciones orientan el plan técnico; no aprueban su redacción completa,
no cambian las reglas de producto y no autorizan tareas ni implementación.

## 17. Plan aprobado y preparación de tareas autorizada — 2026-11-12

El usuario aprueba el plan completo y solicita crear exclusivamente `tasks.md`
desde las dos fuentes aprobadas, con tareas pequeñas, ordenadas, verificables y
resultados observables. No se introducen decisiones nuevas ni se implementa
código. La aprobación del plan no aprueba las tareas ni autoriza implementación;
el desglose se someterá a revisión independiente del SDD completo y aprobación
humana posterior.

## 18. Aprobación e implementación autorizada — 2026-11-12

El usuario indica «feat018 aprobada, marcala e implementala». Quedan aprobadas
las tareas y autorizada la implementación conforme a spec y plan aprobados y a
la revisión independiente del SDD completo ya registrada. La revisión final
y el cierre de la feature siguen pendientes; no se autoriza publicar ni integrar.

## 19. Revisión final y cierre aprobados — 2026-11-12

El usuario indica «cierra la feat y haz commit a github», tras recibir la entrega
verificada de FEAT-018. Se registra su aprobación final del resultado y el cierre
de la feature, y su autorización para crear el commit y publicar la rama de trabajo
en GitHub. FEAT-018 queda completada: **72/72 tareas**.

Se conserva la evidencia de 551 pruebas backend, 270 frontend, migración
fortalecida 1/1, controles/build y ensayos aislados. La revisión técnica y su
seguimiento no tienen hallazgos pendientes. Este cierre documental no cambia
código ni repite suites; la compatibilidad diferida conserva su seguimiento.

Las referencias anteriores a pendientes/autorizaciones describen etapas previas.
La publicación se realizará desde `codex/FEAT-018-aportes-informes`; la integración
en `main` y el despliegue conservan su autorización separada.
