# FEAT-016 — Búsqueda y consulta de perfiles

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-12.
Autorización actual: Implementación autorizada por el usuario el 2026-11-12; tasks.md §11.
Aprobación del documento completo: Usuario, 2026-11-12; sección 10.
Revisión final y cierre aprobados por el usuario el 2026-11-12;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-12).

## 1. Problema y objetivo

MEDLINK permite consultar el perfil propio y configurar qué secciones de salud
podrán ver otras cuentas. FEAT-015 ofrece una vista previa propia, pero todavía
no existe una búsqueda de personas ni una pantalla para consultar un perfil ajeno.

La siguiente capacidad de la fase 4 del roadmap es localizar un perfil,
distinguirlo de otros candidatos y consultar su resumen de salud visible desde
otra cuenta con sesión válida. No concede por sí misma acceso al historial,
documentos ni aportes. La identificación del perfil correcto es también una
base para la colaboración posterior, que conserva su propio alcance SDD.

Este borrador integra la base aprobada y las decisiones parciales confirmadas.
Las reglas complementarias de recorrido, integridad y aceptación se presentan
para la aprobación del documento completo; no se atribuyen a respuestas que no
las incluyeron. Ninguna confirmación parcial autoriza plan o implementación.

## 2. Fuentes y estado actual comprobado

- [Misión, cuenta y participación](../../constitution/mission.md#3-cuenta-perfil-y-participación):
  búsqueda y consulta visible entre cuentas con sesión; profesión declarada sin
  acreditación ni permisos derivados; documentos con autorización específica.
- [Roadmap, fase 4](../../constitution/roadmap.md#fase-4--resumen-y-perfiles):
  búsqueda, identificación y consulta ajena pendientes después de FEAT-015.
- [Arquitectura, permisos](../../constitution/architecture.md#6-identidad-permisos-y-visibilidad)
  y [consulta de perfil](../../constitution/architecture.md#consulta-de-perfil):
  filtrado en backend, incluidos resultados y conteos de búsqueda, y cambios
  de visibilidad aplicables a las respuestas posteriores.
- [Stack](../../constitution/tech-stack.md),
  [convenciones](../../constitution/conventions.md) y [AGENTS.md](../../../AGENTS.md):
  herramientas existentes, referencia visual del dashboard y flujo SDD.
- [FEAT-003](../FEAT-003-identidad-acceso/spec.md): cuentas activas, sesiones,
  identidad de acceso por correo; registro sin verificación de identidad real.
- [FEAT-004](../FEAT-004-navegacion-rutas/spec.md): rutas protegidas, enlaces
  directos, historial de navegación y retirada de contenido al perder sesión.
- [FEAT-014](../FEAT-014-ampliacion-perfil-personal/spec.md): nombre opcional y
  no único, nacimiento y profesión declarada; edición propia por sección.
- [FEAT-015](../FEAT-015-visibilidad-resumen-salud/spec.md): cinco secciones,
  valores iniciales, proyección, estados, procedencia y cambios posteriores.
- [Perfil implementado](../../../docs/modules/profiles.md),
  [dashboard](../../../docs/modules/dashboard.md) y
  [guía de revisión técnica](../../../docs/development/technical-review.md).

La inspección siguiente es por lectura de código y pruebas, sin una nueva
ejecución de la aplicación ni de sus controles:

| Base inspeccionada | Resultado relevante |
|---|---|
| [Cuenta](../../../src/backend/apps/accounts/models.py) y [perfil](../../../src/backend/apps/profiles/models.py) | Correo único de acceso, estado activo e identificador interno; nombre para mostrar opcional de hasta 80 caracteres, no único; profesión opcional y nacimiento. No existe código de perfil de producto ni alias elegido por el titular. |
| [Servicios de perfil](../../../src/backend/apps/profiles/services.py) y [visibilidad](../../../src/backend/apps/health/visibility.py) | Lectura propia y vista previa filtrada, bajo coordinación con las escrituras del titular. Preferencias sin fila equivalen a las cinco visibles; consultar no crea registros. |
| [Vistas](../../../src/backend/apps/profiles/views.py), [rutas del módulo](../../../src/backend/apps/profiles/urls.py) y [rutas generales](../../../src/backend/config/urls.py) | Los recursos propios identifican al titular desde la sesión. No hay búsqueda ni detalle de otra cuenta; estos contratos no deben convertirse implícitamente en consultas ajenas. |
| [Navegación](../../../src/frontend/src/app/App.tsx) y [dashboard](../../../src/frontend/src/features/dashboard/DashboardPage.tsx) | Pantallas propias protegidas; «Búsqueda · Próximamente» todavía sin función. |
| [Cliente de visibilidad](../../../src/frontend/src/features/profile/visibilityApi.ts) y [pruebas backend](../../../src/backend/apps/profiles/tests/test_visibility.py) | La proyección contiene solo salud visible, sin nombre, nacimiento, profesión, correo ni metadatos internos de escritura. Las pruebas existentes distinguen recursos propios, proyección y aislamiento. |

Los documentos de las features anteriores describen su base histórica. La tabla
anterior expresa el estado actual comprobado para preparar esta feature.

## 3. Usuarios y base de alcance aprobada

- Persona con sesión válida que busca otra cuenta y consulta sus datos visibles.
- Titular cuya configuración y datos guardados delimitan la salud consultable.
- Una profesión declarada no habilita un recorrido ni permisos especiales.

La capacidad incluye búsqueda, presentación de candidatos, selección y consulta
de un perfil visible. El usuario confirmó un nombre de usuario único elegido por
el titular, necesario para aparecer en búsqueda. Sirve para localizar perfiles;
el ingreso conserva correo y contraseña. No se asigna un código ni un usuario
genérico automáticamente. Se confirmó además su formato, cambio y retiro, la
reserva de nombres anteriores y la necesidad de un usuario vigente para permitir
también la consulta ajena mediante enlace.

También confirmó nombre para mostrar y profesión declarada visibles, nacimiento
privado y coincidencia parcial de nombres sin distinguir mayúsculas ni tildes;
registro en la sección 6. El nombre de usuario distingue cuentas con nombres para
mostrar repetidos o ausentes, sin acreditar la identidad real de sus titulares.

Elegir usuario es una condición para aparecer en búsqueda, separada del
cuestionario y de las cinco preferencias de salud. No se exige volver a responder
ese cuestionario ni completar nombre, profesión o nacimiento. La condición se
aplica a la cuenta buscada; no se exige elegir usuario para buscar otros perfiles
desde una sesión válida.

## 4. Reglas confirmadas y base heredada

### Salud visible

Las cinco secciones son alergias, condiciones, medicamentos, otras terapias y
grupo sanguíneo. Se conserva la decisión aprobada de FEAT-015: empiezan visibles
en cuentas nuevas y existentes, sin restablecer preferencias ya guardadas.
Medicamentos y otras terapias tienen elecciones independientes.

La consulta ajena debe usar las preferencias y los datos guardados actuales.
Una sección visible incluye su estado y todas las entradas en el orden existente;
no hereda el límite de tres entradas del dashboard. Una sección oculta no aporta
contenido, estado, cantidades ni metadatos a la respuesta. Oculto no significa
ausencia de antecedentes. Todas ocultas debe distinguirse de un error de lectura.

Se conservan sin responder, desconocimiento y declaraciones negativas según
cada sección, la procedencia declarada y la fecha técnica disponible. No se
infiere información ausente ni se presenta como validación clínica. No se
incorporan resultados documentales al resumen por abrir esta nueva consulta.

Altas, correcciones, retiros y cambios de visibilidad se aplican a las respuestas
posteriores. No se promete retirar información ya vista o copiada. Ocultar salud
no modifica la lectura ni edición privada del titular.

### Identidad y permisos

La consulta requiere sesión y autorización en backend; no hay acceso público,
excepción de emergencia ni acceso adicional por profesión o privilegios técnicos.
Poder abrir el perfil visible no permite editarlo, cambiar preferencias,
consultar sus recursos privados ni proponer informes.

Nombre y profesión son declaraciones de una cuenta. No hay acreditación de
identidad real ni profesional. El nombre actual es opcional y no único; una
coincidencia de nombre no puede presentarse como identificación inequívoca.
Nacimiento y correo no quedan expuestos por los cinco controles de salud.
El usuario confirmó mantener privado el nacimiento y mostrar a otras cuentas
el nombre para mostrar y la profesión declarada. El identificador elegido es un
nombre de usuario único; el correo permanece como identidad privada de acceso,
sin búsqueda ni presentación ajena por correo en esta feature.

### Nombre de usuario confirmado

El titular elige su nombre de usuario. La elección se ofrece a cuentas nuevas
y existentes sin asignarlo automáticamente, exigirlo para ingresar ni convertir
el nombre para mostrar en obligatorio. Mientras no lo elijan, no aparecen en
los resultados de búsqueda; su perfil propio, datos y controles de salud se
conservan. Tampoco se permite la consulta ajena directa mientras no haya usuario
vigente, aunque alguien conozca un enlace o identificador de la cuenta.

El usuario único reemplaza la propuesta inicial de código asignado por MEDLINK.
Permite localizar un perfil y distinguirlo de otros con el mismo nombre para
mostrar. La elección no habilita ingreso por usuario: autenticación y
credenciales actuales por correo conservan su funcionamiento.

El formato confirmado es de 3 a 30 caracteres, con letras a–z, números y guion
bajo, sin distinguir mayúsculas. El prefijo `@` es de presentación y no forma
parte del identificador. Por ejemplo, `Nico_82` y `nico_82` representan el mismo
nombre de usuario, sin admitir que dos cuentas lo ocupen. El nombre para mostrar
conserva su admisión actual de letras y tildes. No se deriva el usuario desde
correo, nombre, profesión ni datos de salud.

### Cambio, retiro y reserva confirmados

El titular puede elegir, cambiar o retirar su usuario desde Mi perfil. Tiene
como máximo uno vigente; los nombres anteriores quedan reservados a su cuenta
durante este MVP. Otra cuenta no puede reclamarlos, aunque el titular cambie o
retire el vigente. El titular puede restaurar uno de sus nombres reservados;
restaurarlo lo vuelve vigente, sin restablecer preferencias de salud.

La consulta de un usuario retirado o sustituido no se redirige automáticamente
al nuevo. Las reservas no se publican como un historial de alias ni se ofrecen
como perfiles consultables. Un rechazo por nombre no disponible no revela a
qué persona pertenece una reserva.

Retirar el usuario conserva la cuenta, sus datos y su ingreso por correo, pero
la excluye de búsqueda y consulta ajena por enlace en las respuestas posteriores.
Lo mismo ocurre mientras no haya elegido uno o la cuenta esté inactiva. No se
promete retirar contenido ya visto ni se implementa una eliminación de cuenta.

Elegir o restaurar un usuario habilita que otras cuentas autenticadas consulten
el perfil según la visibilidad de salud vigente. La interfaz debe explicar esa
consecuencia antes del guardado y ofrecer acceso a los controles de FEAT-015;
no cambia ni restablece sus cinco elecciones. En particular, si nunca se han
modificado, las cinco secciones parten visibles por la decisión ya aprobada.

### Integridad del guardado propuesta para aprobación

Elegir, cambiar, retirar o restaurar requiere sesión del titular y guardado
explícito. Cancelar no altera lo persistido. El nombre vigente y las reservas
deben mantenerse coherentes: un fallo no deja un cambio parcial y dos cuentas
que intenten ocupar simultáneamente el mismo usuario no pueden obtenerlo ambas.

Se aplican las garantías existentes de CSRF, conflictos entre pestañas,
reconciliación por lectura ante respuesta incierta y ausencia de reenvío
automático. Una vista antigua no sobrescribe silenciosamente un cambio posterior.
Los mecanismos, persistencia y contratos se concretarán en el plan autorizado.

Cambiar usuario no modifica nombre para mostrar, profesión, cuestionario,
visibilidad, antecedentes, documentos, extracciones o confirmados, ni cambia
titularidad. Sus escrituras no se mezclan con las de las secciones existentes.

### Datos personales y coincidencia de nombres confirmados

Resultados y detalle muestran nombre para mostrar y profesión declarada; la
fecha de nacimiento permanece privada. La profesión no se presenta como
acreditación. Los datos siguen siendo opcionales: no se exige completar nombre,
profesión o nacimiento por estas respuestas. Una cuenta sin nombre para mostrar
puede distinguirse por el nombre de usuario que elija, sin sustituir el dato
ausente por correo ni inferir su identidad o profesión.

La búsqueda por nombre para mostrar admite coincidencias parciales sin
distinguir mayúsculas ni tildes. Esa coincidencia puede devolver varios
candidatos y no acredita la identidad real de ninguno. La regla no determina
la comparación del usuario único, que tiene su propia regla confirmada.

La búsqueda por usuario es exacta, sin distinguir mayúsculas, y admite escribirlo
con o sin `@`. Solo el usuario vigente puede devolver un candidato. No se buscan
fragmentos ni reservas anteriores. La búsqueda por nombre para mostrar conserva
la coincidencia parcial sin distinguir mayúsculas ni tildes y limita los
candidatos a cuentas activas con usuario vigente.

Los resultados, filtros y conteos no deben revelar datos de salud privados.
Se conservan las garantías de sesión, respuestas privadas `no-store`, retirada
de contenido durante sesión incierta y descarte de resultados tardíos al cambiar
de cuenta o destino. La API privada del titular mantiene su autorización actual.

## 5. Recorrido y reglas complementarias propuestos

Esta sección desarrolla los acuerdos para la revisión del documento completo.
No registra aprobación anticipada de sus detalles de interacción.

1. Acceder a búsqueda desde el dashboard, sustituyendo su indicación actual
   de función futura, y mediante una pantalla con URL propia protegida.
2. Distinguir búsqueda por usuario de búsqueda por nombre para mostrar e
   introducir el criterio. Una consulta vacía no lista todas las cuentas. La
   lista muestra usuario, nombre para mostrar y profesión declarada; se propone reservar la
   salud para el detalle, sin buscar por antecedentes clínicos.
3. Elegir un candidato y abrir su perfil visible, con identidad diferenciada
   del perfil propio y salud limitada por la configuración vigente del titular.
4. Volver a búsqueda o al inicio mediante navegación habitual, incluidos enlaces
   directos, recarga y Atrás/Adelante sujetos a comprobación de sesión.

Se propone distinguir entrada sin búsqueda, criterio inválido, carga, resultados,
sin coincidencias, perfil no disponible, ausencia de salud visible y fallo
recuperable. Un error no se representa como cero resultados o perfil vacío.
Textos y controles seguirán el estilo del dashboard, en español, con foco,
teclado y lectura adaptable a 360 y 1280 px; conserva la compatibilidad diferida.

Se elige y gestiona el usuario desde Mi perfil, con guardado explícito
y consulta de lo persistido ante un resultado incierto, conservando las garantías
de integridad del proyecto. No se modifica el registro ni se añade un paso
obligatorio al cuestionario. Una cuenta nueva o existente comienza sin usuario
hasta elegirlo; puede usar su espacio privado y buscar otras cuentas mientras
tanto. Consultar no crea un usuario ni modifica reservas.

Se propone paginar los resultados con orden estable y navegación entre páginas,
sin un directorio inicial ni filtros por profesión, nacimiento o salud. Límites
operativos, orden concreto y presentación de controles se detallarán en el plan.
Los candidatos solo contienen usuario vigente, nombre y profesión disponibles,
además de la referencia necesaria para abrir el perfil; no salud, correo,
nacimiento, reservas, privilegios técnicos o marcas internas del cuestionario.

El detalle conserva esos mismos datos identificativos y agrega exclusivamente
la proyección de salud permitida. No ofrece controles para editar datos ajenos,
descargar documentos, abrir historial o aportar informes. La vista previa propia
de FEAT-015 sigue siendo una vista de salud; no sustituye esta consulta ajena.

Un perfil inexistente, inactivo o sin usuario vigente se presenta como no
disponible sin devolver su identidad o salud ni distinguir públicamente la causa.
Cada consulta vuelve a aplicar elegibilidad y visibilidad actuales; seleccionar
un resultado anterior no conserva un permiso sobre un perfil que cambió.

Mientras se cambia de candidato o se recupera una consulta se retira el detalle
anterior para evitar atribuir datos a otra persona. Respuestas tardías no pueden
reponer un candidato, una ubicación o una sesión abandonados. No se persisten
datos de salud, consultas personales ni respuestas en almacenamiento del navegador
o logs; las URL identifican pantallas y perfiles, sin incorporar contenido médico.

No se condiciona aparecer en búsqueda a tener datos de salud visibles: los
controles de FEAT-015 solo regulan salud. Con usuario vigente y toda la salud
oculta, la identidad permitida puede distinguir al candidato sin afirmar que
carece de antecedentes. No se fija un directorio de todas las cuentas.

La documentación y los textos vigentes que presentan la consulta ajena como
futura deben actualizarse cuando se implemente esta capacidad. El comportamiento
privado existente y la vista previa se conservan; las pruebas anteriores se
revisarán para distinguir la nueva consulta permitida del acceso privado prohibido.

## 6. Decisiones y consultas — 2026-11-12

Se han presentado opciones, consecuencias y recomendación en las consultas al
usuario. Ninguna respuesta se presume por el transcurso del tiempo.

| ID | Decisión necesaria | Alternativas y consecuencias | Recomendación propuesta | Estado |
|---|---|---|---|---|
| Q01 | Cómo localizar cuentas y distinguir nombres repetidos o ausentes. | Se consultaron nombre y código asignado, solo nombre, o nombre y correo completo exacto. El usuario planteó un nombre de usuario como alternativa. | La propuesta inicial de código queda sustituida por las elecciones de Q04 y Q05. | Resuelta mediante Q04–Q05: nombre de usuario único elegido por el titular. |
| Q02 | Qué datos personales se muestran a otra cuenta en resultados y detalle. | Nombre y profesión declarada; solo nombre; o añadir fecha de nacimiento. Cada dato adicional ayuda al reconocimiento y amplía la información expuesta. El eventual identificador depende de Q01. | Nombre y profesión declarada, nacimiento privado. Los cinco controles de salud no cambian. | Confirmada por el usuario: «Nombre y profesión declarada; nacimiento privado (recomendado)». |
| Q03 | Cómo se comparan los nombres durante la búsqueda. | Coincidencia parcial sin distinguir mayúsculas ni tildes: más fácil encontrar, más candidatos. Nombre completo con la misma equivalencia: menos coincidencias, exige conocer el nombre guardado. | Coincidencia parcial sin distinguir mayúsculas ni tildes. | Confirmada por el usuario: «Coincidencia parcial sin distinguir mayúsculas ni tildes (recomendado)». |
| Q04 | Si el nombre de usuario propuesto sirve solo para localizar perfiles o también para iniciar sesión. | Usuario único para buscar, manteniendo ingreso por correo: acota el cambio a identificación. Usuario para buscar e ingresar, conservando el correo como alternativa: amplía registro, ingreso, validación y pruebas de autenticación. | Usuario para buscar perfiles; ingreso por correo. | Confirmada por el usuario: «Usuario para buscar perfiles; ingreso por correo (recomendado)». |
| Q05 | Cómo obtienen el nombre de usuario las cuentas nuevas y existentes. | Elegido por el titular y necesario para aparecer en búsqueda: la persona elige su alias, pero debe configurarlo para ser localizable. Asignado genérico automáticamente a todas las cuentas: permite localización inicial sin que la persona elija el alias. Ninguna alternativa cambia las cinco preferencias de salud. | Elegido por el titular; necesario para aparecer en búsqueda. | Confirmada por el usuario: «Lo elige el titular; necesario para aparecer en búsqueda (recomendado)». |
| Q06 | Formato y equivalencia del nombre de usuario. | 3–30 caracteres a–z, números y guion bajo, sin distinguir mayúsculas, con @ solo de presentación: fácil de escribir y sin variantes por tildes. Letras internacionales y tildes: más libertad, requiere concretar equivalencias. El nombre para mostrar conserva Unicode. | Primera opción: 3–30 caracteres simples, sin distinguir mayúsculas. | Confirmada por el usuario: «3–30 caracteres: a–z, números y guion bajo; sin distinguir mayúsculas (recomendado)». |
| Q07 | Cambiar, retirar y conservar la titularidad de nombres anteriores. | Permitir cambiar o retirar y reservar anteriores al titular durante el MVP: admite correcciones y evita reasignación a otra cuenta. Permitir retirar/restaurar, conservando siempre el primero: simplifica, pero no permite elegir otro. La consulta del nombre retirado o sustituido no se redirige automáticamente en las opciones consultadas. | Cambiar o retirar; nombres anteriores reservados al titular. | Confirmada por el usuario: «Cambiar o retirar; nombres anteriores reservados al titular (recomendado)». |
| Q08 | Si la ausencia de usuario bloquea también la consulta ajena por enlace. | Exigir cuenta activa y usuario vigente para búsqueda y detalle: sin usuario no se muestra el perfil ajeno. Ocultar solo de búsquedas: permite conservar acceso directo a quien conoce el enlace. Ninguna alternativa altera perfil propio ni salud guardada. | Sin usuario vigente, sin búsqueda ni consulta ajena por enlace. | Confirmada por el usuario: «Sin usuario vigente, sin búsqueda ni consulta ajena por enlace (recomendado)». |
| Q09 | Comparación del usuario durante la búsqueda, separada del nombre para mostrar. | Usuario exacto con o sin @ e ignorando mayúsculas: localiza un candidato conocido; el nombre para mostrar conserva búsqueda parcial. Usuario también parcial: facilita descubrir, pero devuelve más candidatos. | Usuario exacto; nombre para mostrar parcial. | Confirmada por el usuario: «Usuario exacto, con o sin @; nombre para mostrar parcial (recomendado)». |

El usuario pregunta «puede ser por nombre de usuario? no me refiero ala nombre
actual que es opcional, sino al nombre de usuario de perfil para ingresar a
medlink». Se aclaró que el código actual autentica con correo y contraseña y
todavía no tiene ese dato. No se registra la pregunta como autorización para
modificar autenticación ni como aprobación de una asignación o formato.

Después de esa aclaración, las respuestas Q04 y Q05 confirman que se incorpora
un usuario único elegido por el titular para búsqueda, manteniendo ingreso por
correo. La pregunta inicial no es la fuente de esa confirmación: lo son las dos
respuestas explícitas posteriores.

Un nombre de usuario único, como `@nico`, es una referencia de cuenta distinta
del nombre para mostrar opcional. No acredita identidad real ni sustituye la
contraseña o el correo de acceso. Formato, comparación y cambios quedaron
confirmados en Q06–Q09; no se introduce una tecnología ni un proveedor externo.

Las ocho respuestas de Q02–Q09 concretan el alcance consultado; Q01 queda
resuelta por la alternativa de usuario de Q04–Q05. No quedan consultas de
producto pendientes identificadas para presentar esta especificación a revisión.
Si aparece una decisión adicional de alcance o integridad, se consultará antes
de cerrarla.
Rutas concretas, contratos y mecanismos técnicos corresponden al plan posterior.

## 7. Fuera de alcance por las fuentes vigentes

- Compartir documentos o historial, autorizar aportes y aceptar informes.
- Permisos por destinatario y paneles de Soporte o Administrador.
- Verificación de identidad o profesión, RUT u otros documentos de identidad.
- Mensajería, seguidores, publicaciones o una red social adicional.
- Acceso sin sesión, códigos QR, modo sin conexión o disponibilidad continua.
- Alimentación documental del resumen, campos clínicos nuevos o recomendaciones.
- Reemplazar los controles de salud de FEAT-015 por otra configuración.
- Ingreso por nombre de usuario, cambio de correo, contraseña o recuperación
  de cuentas; se conserva la autenticación existente.
- Despliegue, retención, eliminación y migraciones destructivas.

## 8. Criterios de aceptación propuestos para aprobación

Estos criterios desarrollan los acuerdos y las reglas del borrador completo.
Su aprobación y su futura verificación son hitos distintos; todavía no están
implementados ni comprobados.

| ID | Resultado a verificar en una futura implementación |
|---|---|
| CA-01 | Búsqueda y consulta visible funcionan desde otra cuenta con sesión, con acceso desde el dashboard y navegación protegida, sin confundir el perfil ajeno con Mi perfil. |
| CA-02 | Cuentas nuevas y existentes pueden elegir usuario desde Mi perfil: 3–30 caracteres a–z, números y guion bajo, único sin distinguir mayúsculas. No se asigna automáticamente ni se exige nombre para mostrar, profesión o cuestionario completo. El ingreso sigue usando correo y contraseña. |
| CA-03 | Abrir un candidato devuelve únicamente su identidad permitida y las secciones de salud actualmente visibles; backend omite por completo las ocultas, también sus metadatos. |
| CA-04 | La salud visible conserva estados, entradas completas, orden, procedencia y fecha técnica; todas ocultas no se presenta como ausencia de antecedentes. |
| CA-05 | Cambios guardados de datos o visibilidad se reflejan en consultas posteriores; consultar no escribe datos ni cambia cuestionario, preferencias, documentos, extracciones o confirmados. |
| CA-06 | Búsqueda, conteos y solicitudes manipuladas no exponen salud privada ni habilitan edición, historial, documentos, preferencias ajenas o permisos de aporte. La sesión y la profesión no crean excepciones. |
| CA-07 | Sin sesión válida no se entrega el perfil; se mantienen `no-store`, retirada de contenido y descarte de respuestas antiguas al cambiar de cuenta o de candidato. |
| CA-08 | Se distinguen carga, ausencia de coincidencias, perfil no disponible, salud sin información visible y errores recuperables. El flujo es utilizable por teclado y a 360 y 1280 px, con estilo coherente con el dashboard. |
| CA-09 | La evidencia futura usa datos ficticios, cubre dos cuentas, permisos y regresiones pertinentes, y actualiza documentación. Se cumplen revisión técnica independiente y aprobación final humana conforme al flujo SDD. |
| CA-10 | Resultados muestran usuario vigente, nombre para mostrar y profesión declarada disponibles; nacimiento y correo privados. Nombre admite coincidencia parcial sin distinguir mayúsculas ni tildes. Usuario exige coincidencia exacta, con o sin @ e ignorando mayúsculas. No hay consulta vacía que liste cuentas, filtros clínicos ni salud en candidatos; los resultados se paginan. |
| CA-11 | Titular puede cambiar, retirar y restaurar nombres propios reservados. Solo tiene un usuario vigente; otra cuenta no ocupa nombres actuales o anteriores de ese titular, tampoco mediante variantes de mayúsculas o solicitudes concurrentes. Nombre retirado o sustituido no se redirige ni expone reservas. |
| CA-12 | Sin usuario vigente o con cuenta inactiva no se aparece en búsqueda ni se entrega identidad o salud por enlace directo o solicitud manipulada. Perfil inexistente y no disponible no revelan causas privadas. Retirar conserva datos y acceso propio; elegir/restaurar habilita consulta con visibilidad vigente y explicación previa de su alcance. |
| CA-13 | Guardado y reservas sobreviven a recarga y nuevo ingreso. Fallos no dejan cambios parciales ni anuncian éxito; conflictos y respuestas inciertas permiten recuperar sin reenvíos ni sobrescrituras silenciosas. Cancelar no modifica lo guardado y las escrituras no alteran otras secciones o recursos. |

## 9. Estado de preparación y límites

El usuario autorizó comenzar únicamente la especificación el 2026-11-12. Los
enlaces de la solicitud con nombres de documentos se interpretan como archivos
locales del proyecto. Se conserva el cierre documental pendiente de commit de
FEAT-015; esta preparación no lo revierte ni lo integra o publica.

Solo se crea este documento en la carpeta de FEAT-016. No se crean `plan.md` ni
`tasks.md`, no se modifica código ni se seleccionan dependencias. No se ejecutan
pruebas de aplicación por este trabajo documental.

Comprobación documental del principal del 2026-11-12: nueve Markdown modificados
o nuevos, incluidos los cambios conservados del cierre de FEAT-015, en UTF-8/LF
sin espacios finales; 305 enlaces locales y 60 anclas válidos. Trece criterios
consecutivos y nueve consultas registradas; solo `spec.md` en la nueva
carpeta, sin cambios de `src/`. Diff revisado y `git diff --check` correcto.

Esta lectura del principal no es una revisión técnica independiente. La revisión
independiente del SDD completo corresponde cuando existan spec, plan y tareas,
antes de solicitar la aprobación que habilite implementar.

Las respuestas a Q02–Q09 son confirmaciones parciales del 2026-11-12; no
aprueban el resto del documento. Q01 se resuelve con Q04–Q05. Se entrega el
borrador completo para revisión humana, sin consultas pendientes identificadas.
Falta la aprobación expresa de esta especificación; no se avanza al plan ni a
otra etapa por haber completado su preparación.

## 10. Aprobación de la especificación y autorización del plan — 2026-11-12

El usuario indica «Spec.md queda aprobado. Ahora prepara plan.md». Aprueba la
especificación completa, incluidas las reglas complementarias y CA-01–CA-13, y
autoriza únicamente preparar una hoja de ruta técnica de alto nivel. Solicita
consultar las decisiones técnicas relevantes todavía no definidas antes de
redactarla y revisar que no duplique esta especificación.

No autoriza código ni `tasks.md`; tampoco aprueba anticipadamente el plan.
La entrega inicial de la sección 9 conserva su carácter histórico. Se consultan
persistencia del usuario y sus reservas, soporte de búsqueda sin tildes y
referencia de los enlaces de consulta, con alternativas y consecuencias.
Las consultas no se registran como decisiones mientras no haya respuesta.

## 11. Decisiones técnicas confirmadas antes del plan — 2026-11-12

Se consultaron tres decisiones con alternativas, consecuencias y recomendación.
El usuario respondió expresamente:

| ID | Decisión | Respuesta |
|---|---|---|
| T01 | Registro propio en perfiles para nombres y titulares, junto con revisión independiente por cuenta, frente a ampliar el perfil personal con el usuario actual y su revisión. | «Registro propio de usuarios y revisión dentro de perfiles (recomendado)». |
| T02 | Copia técnica del nombre para mostrar, normalizada con biblioteca estándar de Python y actualizada junto al original, frente a habilitar `unaccent` en PostgreSQL. Incluye completar la copia en perfiles existentes; el original se conserva. | «Copia normalizada del nombre con Python, sin extensión nueva (recomendado)». |
| T03 | Enlaces por el usuario vigente, frente a introducir una referencia pública estable independiente. Cambiar usuario deja no disponibles los enlaces basados en el anterior; retirarlo bloquea la consulta. | «Enlaces basados en el usuario vigente (recomendado)». |

Estas decisiones permiten preparar el plan sin cambiar el alcance aprobado.
No aprueban el resto del plan ni autorizan tareas, migraciones ejecutadas o código.

## 12. Aprobación del plan y autorización de tareas — 2026-11-12

El usuario indica «Plan.md queda aprobado. Ahora crea tasks.md» exclusivamente
desde spec y plan aprobados, con tareas pequeñas, ordenadas, verificables y
resultado observable. Se registra la aprobación completa del plan y la
autorización limitada para preparar el desglose. Si falta una decisión necesaria,
se detiene el trabajo afectado y se consulta; no se resuelve desde las tareas.

Esta autorización no aprueba anticipadamente `tasks.md` ni permite implementar.
