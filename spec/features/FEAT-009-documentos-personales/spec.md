# FEAT-009 — Documentos personales

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-07.
Aprobación del documento completo: Usuario, 2026-11-07.
Revisión final y cierre de la feature: Aprobados por el usuario, 2026-11-07;
registro en [tasks.md, sección 16](tasks.md#16-revisión-final-y-cierre--2026-11-07).
Confirmaciones parciales: Formatos, tamaño y metadatos en la misión
(2026-10-31); reutilización del documento ante archivo repetido y exclusión de
edición y eliminación en esta entrega (2026-11-07, sección 10).

Las reglas y criterios del documento quedaron aprobados con la especificación
completa el 2026-11-07. La preparación y revisión preliminar de las secciones
10–11 se conservan como antecedentes; la aprobación posterior está en sección 12.

## 1. Problema y objetivo

MEDLINK permite crear una cuenta, gestionar el perfil y consultar el dashboard,
pero todavía no permite guardar ni recuperar documentos personales. Documentos
aparece como una capacidad futura y no hay API de carga o descarga.

Esta feature propone el primer recorrido documental completo: cargar un
original, conservarlo de forma privada, encontrarlo en el listado propio,
consultar sus metadatos y descargar los mismos bytes guardados. El recorrido
debe comunicar correctamente errores y resultados inciertos, y evitar que
una cuenta consulte documentos de otra.

El guardado no extrae datos médicos ni incorpora antecedentes al historial.
La evaluación de extracción, el procesamiento con revisión y el historial
confirmado se prepararán por separado según el roadmap.

## 2. Fuentes y base existente

- [Misión](../../constitution/mission.md#7-límites-y-decisiones-pendientes):
  alcance documental, acuerdos parciales de carga y control del titular.
- [Roadmap](../../constitution/roadmap.md#fase-3--documentos-e-historial):
  originales privados antes de extracción e historial.
- [Arquitectura](../../constitution/architecture.md): titularidad, almacenamiento
  privado, consistencia entre archivo y registro, y recuperación ante fallos.
- [Stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): tecnologías vigentes,
  validación en backend, fechas, errores y datos ficticios.
- [FEAT-003](../FEAT-003-identidad-acceso/spec.md),
  [FEAT-004](../FEAT-004-navegacion-rutas/spec.md) y
  [guía de navegación](../../../docs/development/frontend-navigation.md):
  sesiones, CSRF, rutas, respuestas obsoletas y retirada de datos privados.
- [Dashboard implementado](../../../docs/modules/dashboard.md) y
  [su pantalla](../../../src/frontend/src/features/dashboard/DashboardPage.tsx):
  referencia visual y entrada Documentos todavía no disponible.
- [Configuración backend](../../../src/backend/config/settings/base.py),
  [rutas actuales](../../../src/backend/config/urls.py) y
  [Compose](../../../compose.yaml): almacenamiento privado configurado, sin
  módulo ni endpoints de documentos implementados.
- [AGENTS.md](../../../AGENTS.md): etapas SDD, revisiones y aprobaciones.

La base se comprobó por lectura. Esta preparación no acredita ejecución de la
aplicación, pruebas nuevas ni disponibilidad del entorno.

## 3. Usuarios, alcance y navegación propuestos

El usuario es una persona con sesión válida que gestiona sus propios documentos.
Completar el cuestionario de perfil no es un requisito para usar esta función.
El titular se obtiene de la sesión; no puede asignarse desde el formulario.

Se incluyen carga de un archivo por envío, listado propio, detalle de metadatos
y descarga privada. La exclusión de edición y eliminación fue confirmada
parcialmente; las demás reglas quedaron aprobadas con el documento completo.

| Ruta de interfaz propuesta | Comportamiento |
|---|---|
| `/documentos` | Listado propio y acceso a cargar un documento. |
| `/documentos/nuevo` | Formulario de carga con archivo y metadatos. |
| `/documentos/:documentId` | Detalle del documento propio y descarga del original. |

Las rutas admiten apertura directa, recarga y Atrás/Adelante conforme a FEAT-004.
Durante comprobación o error de sesión no muestran contenido privado. Sin sesión
se aplica el acceso vigente a `/ingresar`; un identificador ajeno o inexistente
produce la misma respuesta de documento no disponible, sin revelar metadatos.

La entrada Documentos del menú del dashboard y su tarjeta indicadora enlazarán
al listado. La tarjeta ofrecerá «Ver documentos» en lugar de «Próximamente», sin
añadir un contador en esta entrega. Las pantallas documentales permitirán volver
al inicio. Las demás capacidades futuras conservan su alcance.

Quedan fuera extracción, OCR o IA, visor de archivos integrado, historial
clínico confirmado, actualización del resumen de salud desde documentos,
compartición, aportes, carga por lotes, sustitución de originales, edición de
metadatos, eliminación y paneles del personal. No se incorporan proveedores
externos para recibir o procesar archivos en esta feature.

## 4. Información y validación propuestas

Los formatos, tamaño máximo, título obligatorio, categorías y fecha opcional
provienen del acuerdo del 2026-10-31. El límite del título y los detalles de
validación siguientes se aprobaron con la especificación completa el 2026-11-07.

| Información | Regla |
|---|---|
| Archivo | Un PDF, JPG/JPEG o PNG por envío, no vacío y de hasta 10 MiB inclusive (10 485 760 bytes). |
| Título | Obligatorio, de 1 a 160 caracteres después de recortar espacios externos; admite Unicode y no necesita ser único. No se completa automáticamente con el nombre del archivo. |
| Categoría | Obligatoria: examen, receta, informe u otro; seleccionada por el titular, sin clasificación automática. |
| Fecha del documento | Opcional; fecha de calendario válida, sin hora. Si falta, se muestra «Sin fecha» y no se sustituye por la fecha de carga ni se infiere un evento de salud. |
| Nombre original | Metadato informativo del archivo; se presenta como texto y nunca decide la ubicación de almacenamiento. |
| Formato y tamaño guardados | Determinados por el backend a partir del archivo recibido. |
| Fecha de carga | Instante técnico registrado por el backend, distinto de la fecha del documento. |
| Titular e identificador | Determinados por el backend; no se aceptan como asignación de titularidad desde el cliente. |

El backend comprueba archivo, tamaño, contenido y metadatos aunque la solicitud
evite el formulario. La extensión y el tipo declarado por el navegador no
acreditan por sí solos el formato. Se rechazan contenidos que no correspondan
a un formato permitido, archivos estructuralmente inválidos o truncados y,
según la regla aprobada, PDF cifrados o protegidos por contraseña. No se solicita
ni almacena una contraseña para abrirlos.

Los errores de validación identifican el campo o el archivo y permiten corregir
el envío sin confirmar un documento guardado. Los mecanismos de inspección y
límites de recursos para validar archivos se concretarán en el plan, sin elegir
bibliotecas o herramientas de extracción durante esta especificación.
Las aclaraciones técnicas confirmadas después de su aprobación, en la sección
13, concretan los límites de validación sin autorizar la implementación.

## 5. Guardado y recuperación

### Recorrido normal propuesto

1. Abrir la carga con sesión comprobada. Arrastrar un archivo al recuadro o
   elegirlo con el selector y completar título, categoría y, si se conoce,
   fecha del documento. El recuadro muestra el nombre del archivo seleccionado.
   Si se sueltan varios a la vez, el formulario solicita elegir uno solo.
2. Enviar explícitamente. Mientras se espera se indica «Guardando…» y se impide
   un segundo envío desde ese formulario, respetando la coordinación de sesión
   y navegación vigente.
3. El backend valida autorización y entrada y conserva el original privado con
   sus metadatos. El nombre enviado no se utiliza como ruta interna.
4. Comunicar «Documento guardado» únicamente cuando registro y original están
   disponibles. Mostrar el detalle y permitir descargarlo.
5. Encontrar el mismo documento desde el listado tras recargar o volver a entrar
   en la cuenta. Su descarga conserva los bytes del archivo recibido.

### Fallos y resultado incierto

Archivo y PostgreSQL no forman una sola transacción. La feature debe distinguir
un guardado confirmado, uno incompleto o fallido y un resultado que la interfaz
no pudo comprobar. Estos conceptos no fijan todavía nombres de tablas o estados
internos.

- Un fallo de almacenamiento o registro no produce aviso de éxito ni un
  documento normal aparentemente descargable. Las inconsistencias deben poder
  detectarse y tener un tratamiento explícito en el plan, incluidas interrupciones
  entre la escritura del archivo y la de sus metadatos.
- Si se pierde la respuesta después de enviar, se informa que el resultado no
  está confirmado y se ofrece consultar el listado antes de volver a cargar.
  No se reenvía una escritura automáticamente. Si el usuario decide reenviar
  el archivo, se aplica la regla de repetición de la sección 6.
- Navegar o cerrar el formulario después de enviar no equivale a cancelar el
  guardado del servidor. Al volver se recupera el estado mediante consulta;
  respuestas tardías no redirigen ni muestran datos en otra cuenta o pantalla.
- Un original guardado que quede temporalmente inaccesible no se elimina ni
  pierde sus metadatos. Se informa la indisponibilidad al intentar descargarlo,
  sin entregar contenido vacío como éxito, y se permite un nuevo intento explícito.
- La recuperación de una carga incompleta no puede borrar ni sustituir un
  original confirmado. El plan concretará compensaciones y recuperación sin
  introducir borrados de documentos existentes ni un servicio de procesamiento.

## 6. Archivos repetidos

El usuario confirmó el 2026-11-07 que volver a subir exactamente el mismo archivo
a su cuenta debe avisar y mostrar el documento existente, conservando sus datos.

- La igualdad se determina por el contenido completo del archivo, no por su
  nombre, título, categoría o fecha. El método técnico se definirá en el plan.
- Para un mismo titular, una repetición de un original confirmado no crea otro
  documento ni modifica su título, categoría, fecha u original, aunque el nuevo
  formulario contenga metadatos distintos. Se comunica «Este archivo ya está
  guardado» y se ofrece su detalle, distinguiéndolo de una carga nueva.
- Dos archivos con el mismo nombre y contenido diferente son documentos
  distintos si ambos cumplen las reglas. No se intenta detectar equivalencia
  entre escaneos, conversiones o versiones visualmente parecidas.
- Los envíos simultáneos del mismo contenido a una cuenta no pueden dejar dos
  documentos confirmados. Se conservan los metadatos del que se confirme primero;
  otro intento en curso debe resolverse o comunicar espera recuperable sin
  anunciar un original disponible antes de que lo esté.
- Una carga incompleta no se presenta como un documento ya guardado. El plan
  resolverá cómo recuperarla o permitir un nuevo intento conservando la unicidad
  del resultado confirmado.
- La regla se limita a la cuenta titular. Si otra cuenta carga los mismos bytes,
  obtiene su propio documento privado y no se revela la existencia del ajeno.
  Esta feature no comparte originales ni sus metadatos entre cuentas.

## 7. Consulta, permisos y protección

El listado muestra los documentos guardados del titular, del más recientemente
cargado al más antiguo, con orden estable y acceso a todos los resultados. Si
se pagina, permite continuar hasta los documentos anteriores. Muestra título,
categoría, fecha del documento cuando exista, formato y fecha de carga; el detalle
añade nombre original, tamaño y la acción de descarga. Un listado vacío se
distingue de una consulta fallida y ofrece cargar el primer documento.

| Operación | Regla de autorización |
|---|---|
| Cargar | Sesión válida y CSRF; titularidad obtenida del contexto autenticado. |
| Listar | Solo registros de la cuenta autenticada. |
| Consultar detalle | Sesión válida y titularidad del documento solicitado. |
| Descargar | Nueva comprobación de sesión y titularidad sobre el original solicitado. |

Las comprobaciones se realizan en backend, incluso al solicitar directamente
un recurso o manipular identificadores. Profesión, visibilidad del perfil y
roles del personal no conceden acceso a documentos ajenos en esta feature.
Consultar un recurso ajeno no revela si existe, quién lo posee ni sus datos.

Los originales permanecen fuera del frontend público y se entregan mediante
descarga protegida, sin URL pública permanente. La respuesta de descarga se
dispone como archivo adjunto y las respuestas privadas impiden su almacenamiento
en cachés HTTP. No se registra contenido documental, nombres de archivos,
títulos ni otros datos médicos en logs técnicos.

La interfaz retira documentos y formularios ante sesión incierta o cambio de
cuenta, de acuerdo con FEAT-004. No persiste archivos, títulos u otros metadatos
en almacenamiento web, URL o estado del historial. Los errores conservan el
contexto de sesión y recurso; no actualizan otra selección. Una nueva sesión
necesita consultar sus propios datos antes de mostrarlos.

## 8. Presentación y criterios de aceptación

Las pantallas toman la marca, tipografía, colores y superficies del dashboard
implementado. Se trabajarán directamente en el proyecto y se revisarán en
navegador. El formulario tendrá etiquetas, ayuda de formatos y tamaño, errores
por campo y avisos accesibles. Se contemplan carga, vacío, error, resultado
incierto y documento no disponible, con navegación por teclado y sin depender
solo del color. Nombres y títulos largos se ajustan sin ocultar las acciones.

Los criterios siguientes quedaron aprobados con el documento completo;
ninguno acredita una comprobación ejecutada durante su preparación.

| ID | Resultado observable requerido |
|---|---|
| CA-01 | Con sesión válida se accede a listado, carga y detalle desde el dashboard o enlaces directos; recarga y Atrás/Adelante conservan el destino y la política de sesión vigente. No se exige completar el perfil. |
| CA-02 | Se guarda y descarga un caso ficticio válido de cada formato permitido; archivo no vacío de hasta 10 MiB inclusive, título, categoría y fecha opcional cumplen las reglas de la sección 4. El original descargado coincide byte a byte. |
| CA-03 | Backend rechaza archivo vacío, tamaño superior al límite, formato no permitido o falseado, contenido inválido y PDF cifrado/protegido, además de metadatos inválidos, incluso al evitar el formulario. Ningún rechazo crea un documento confirmado. |
| CA-04 | Listado vacío, listado con resultados y detalle muestran los metadatos previstos, orden estable y acceso a todos los documentos propios; una fecha ausente se mantiene ausente y se distingue de la de carga. |
| CA-05 | Otra cuenta y una solicitud sin sesión no pueden obtener listas, detalle ni bytes privados. La manipulación de titular o identificadores no concede acceso; un recurso ajeno se trata como inexistente. No existe entrega pública del original. |
| CA-06 | La carga exige CSRF por los mecanismos reales de acceso. Revalidación, salida y cambio de cuenta retiran datos privados; respuestas tardías no restauran datos ni redirigen otra pantalla. No se persiste contenido documental en almacenamiento web ni en logs. |
| CA-07 | Fallos e interrupciones entre archivo y registro no se comunican como éxito. Las inconsistencias se detectan y su recuperación queda documentada y comprobada con base y almacenamiento aislados, preservando originales confirmados. |
| CA-08 | Ante una respuesta perdida, la interfaz comunica incertidumbre y permite recuperar el resultado por consulta; el formulario no duplica envíos pendientes ni reenvía escrituras automáticamente. Un reenvío explícito del mismo original respeta CA-09. |
| CA-09 | Repetir los mismos bytes, incluso con otro nombre o metadatos y mediante solicitudes concurrentes, conserva un único documento confirmado por titular y sus metadatos iniciales. Se informa reutilización o espera recuperable. Otro titular puede guardar su propia copia sin recibir información de la primera cuenta. |
| CA-10 | Documentos y bytes persisten tras reiniciar o recrear servicios conservando los volúmenes. Una indisponibilidad del original produce error recuperable, sin éxito vacío ni eliminación de metadatos; al recuperar el almacenamiento puede descargarse de nuevo. |
| CA-11 | Formulario, listado, detalle y estados son utilizables con teclado y a 360 y 1280 px en el entorno disponible, sin desbordamiento horizontal, recortes de acciones ni exposición durante comprobación de sesión. |
| CA-12 | El recorrido conserva originales y metadatos sin ofrecer edición, eliminación, sustitución, extracción o incorporación al historial; no cambia los antecedentes declarados del perfil ni habilita capacidades futuras ajenas a esta feature. |
| CA-13 | Controles aplicables, recorridos con datos ficticios, documentación y evidencia quedan registrados en las futuras tareas; revisión técnica independiente del SDD completo antes de implementar, revisión de código y revisión final del usuario conforme a AGENTS.md. |

La compatibilidad Windows y la matriz real de navegadores y teléfonos mantienen
su condición de validación diferida del roadmap, sin acreditarlas como ejecutadas
ni convertirlas en nuevos requisitos de cierre de esta feature.

## 9. Decisiones para la revisión y preparación posterior

La aprobación del documento completo comprende el límite de 160 caracteres del
título, categoría obligatoria, rechazo de PDF cifrados o protegidos, rutas,
listado por fecha de carga, descarga sin visor e integración mínima con la
tarjeta Documentos. Los encabezados que conservan «propuestos» identifican la
redacción de preparación, sin dejar estas reglas pendientes.

El plan, una vez autorizado, concretará contratos y errores de API, modelos y
restricciones, validación estructural y sus límites de recursos, claves privadas,
igualdad de contenido, concurrencia, estados de guardado y recuperación entre
archivo y registro. También concretará paginación y verificación de descargas,
sin cambiar las reglas aprobadas de producto. Cualquier dependencia nueva debe
justificarse en esa etapa mediante documentación oficial compatible.

La evaluación de extracción, herramientas OCR/IA, modo de ejecución, campos
extraíbles, historial confirmado, retención, eliminación y permisos de
colaboración conservan su preparación futura en las fuentes correspondientes.

## 10. Registro de preparación y confirmaciones — 2026-11-07

El usuario solicita «vamos a preparar la spec» después de revisar la propuesta
de comenzar la fase documental con carga, listado, detalle y descarga privada.
Se prepara esta especificación como FEAT-009; no se crean plan ni tareas.

Consultas y respuestas confirmadas durante la preparación:

- Ante la repetición del mismo archivo en su cuenta, el usuario elige «Avisar
  y mostrar el documento existente, conservando sus datos».
- Sobre operaciones adicionales, el usuario elige «Solo esas operaciones;
  edición y eliminación quedan para después».

Estas confirmaciones resuelven únicamente esas reglas. No constituyen aprobación
del documento completo ni de sus propuestas restantes. La revisión técnica del
SDD completo corresponde cuando existan spec, plan y tareas; no se considera
realizada por preparar este borrador.

## 11. Revisión preliminar y comprobaciones — 2026-11-07

Se delegó a `technical-reviewer` una revisión acotada de este borrador y de sus
referencias de estado en README, índice documental, changelog y roadmap,
contrastando constitución, reglas SDD y código/configuración relacionados.

Resultado del informe: **sin hallazgos demostrables ni bloqueos técnicos
identificados para presentar la especificación al usuario**. El revisor no
identificó decisiones adicionales necesarias; señaló que las propuestas de la
sección 9 requieren la revisión del usuario antes de aprobar el documento.
Los mecanismos técnicos reservados al plan deberán demostrar las garantías de
validación, concurrencia, consistencia y recuperación aquí propuestas.

La revisión se realizó por inspección, sin editar archivos ni ejecutar pruebas,
builds, servicios o migraciones. La restricción de escritura fue una instrucción
de comportamiento, sin acreditar un sandbox independiente. No sustituye la
revisión futura del SDD completo ni concede aprobación humana.

El agente principal comprobó cinco documentos UTF-8/LF con salto final, ausencia
de espacios finales, 138 enlaces locales/anclas, trece criterios únicos y
`git diff --check`, sin incidencias. Verificó que la carpeta de FEAT-009 contiene
únicamente `spec.md`. No se ejecutaron pruebas de aplicación por tratarse de
preparación documental; no se acredita implementación ni comportamiento nuevo.

## 12. Aprobación de la especificación — 2026-11-07

El usuario indica «Spec.md queda aprobado» y solicita preparar únicamente
`plan.md`, como hoja de ruta técnica de alto nivel, con consultas previas sobre
decisiones técnicas relevantes todavía no definidas. Se registra la aprobación
completa de esta especificación y sus trece criterios. La autorización no
incluye generar `tasks.md` ni implementar código.

## 13. Aclaraciones confirmadas para el plan — 2026-11-07

Antes de redactar el plan se consultaron tres decisiones técnicas pendientes.
El usuario confirmó:

- Validación local con Pillow para imágenes y pypdf para PDF, durante la misma
  solicitud y en un proceso separado del servidor, con límites de recursos.
- Límites iniciales de 40 megapíxeles por imagen (40 000 000 píxeles), 300 páginas
  por PDF, 15 segundos y 512 MiB de memoria por intento de validación. Se
  mantienen los 10 MiB por archivo; exceder estos límites produce un rechazo
  explicado al usuario.
- Recuperación bajo demanda mediante reintentos explícitos del usuario y un
  comando técnico Django que revise inconsistencias sin borrar originales
  confirmados, sin servicio periódico.

Estas confirmaciones concretan únicamente esas decisiones. No aprueban por
anticipación el plan ni autorizan tareas, instalación de dependencias o código.

## 14. Aprobación posterior del plan — 2026-11-07

El usuario aprueba el plan completo y solicita preparar únicamente `tasks.md`
desde las dos fuentes aprobadas, sin introducir decisiones nuevas ni implementar
código. La aprobación y la preparación del desglose se registran en el plan,
sección 5. La solicitud no aprueba las tareas por anticipación.

## 15. Autorización de implementación — 2026-11-07

El usuario indica «feato009 aprobada, maracala e implementala». Se registra la
aprobación de las tareas junto con spec y plan previamente aprobados y se
autoriza implementar y verificar FEAT-009. No constituye revisión final ni cierre.
