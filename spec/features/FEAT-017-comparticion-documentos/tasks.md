# FEAT-017 — Tareas de compartición selectiva de documentos

Estado del documento: Aprobado; feature completada con revisión final del usuario.
Fecha de preparación: 2026-11-12.
Fuentes exclusivas del desglose: [spec.md](spec.md) y [plan.md](plan.md),
aprobados por el usuario el 2026-11-12.
Aprobación de las tareas: Usuario, 2026-11-12; sección 12.
Autorización actual: Revisión final y cierre aprobados; commits y publicación de la rama en GitHub autorizados el 2026-11-12.

## 1. Condiciones de ejecución

Las sesenta tareas siguientes derivan únicamente de las fuentes aprobadas. Todas
las casillas estaban pendientes durante su preparación; la aprobación de la
sección 12 habilita la implementación. Las dependencias señalan tareas anteriores
y cada resultado se registra con evidencia en las secciones siguientes.

No se introducen herramientas, contratos, permisos, campos de producto ni valores
operativos nuevos. Si se detecta una decisión necesaria ausente en spec o plan,
se detiene el trabajo afectado y se consulta al usuario antes de continuar.

La revisión independiente del SDD completo se registra en el plan antes de
solicitar la aprobación humana que habilite implementar. T58–T60 son revisión de
la implementación y aceptación final posteriores; no sustituyen esa revisión
previa ni se consideran realizadas durante la preparación.

## 2. Persistencia de permisos y operaciones

Fuentes: plan §2, etapa 1; spec §§4–6 y decisión técnica T01 en §13.

- [x] **T01 — Incorporar el permiso estable en Compartición.**
  Dependencias: ninguna.
  Resultado observable: `apps.sharing` contiene el permiso con UUID estable,
  documento, destinatario, estado, versión y datos de última concesión/revocación
  definidos en el plan, separado de titularidad documental y visibilidad de salud.

- [x] **T02 — Incorporar el registro de operaciones y su trazabilidad.**
  Dependencias: T01.
  Resultado observable: las operaciones conservan actor, permiso, acción, UUID,
  huella, resultado y versiones, incluida identificación histórica de concesión;
  pueden representar comandos válidos sin transición sin sobrescribir eventos.

- [x] **T03 — Registrar la app y preparar migraciones y restricciones.**
  Dependencias: T01, T02.
  Resultado observable: migraciones aditivas crean persistencia, relaciones
  protegidas, unicidad por documento/destinatario y actor/operación, restricciones
  e índices del plan; no conceden permisos iniciales ni copian originales.

- [x] **T04 — Verificar migraciones e integridad en PostgreSQL aislado.**
  Dependencias: T03.
  Resultado observable: pruebas contrastan unicidad y restricciones reales,
  protección de relaciones y conservación de datos preexistentes al migrar;
  no aparecen permisos automáticos ni cambios en documentos, perfiles o salud.

## 3. Selección, comandos y consultas de acceso

Fuentes: plan §2, etapas 1–3; spec §§4–6 y CA-01–CA-11, CA-14.

- [x] **T05 — Exponer la resolución limitada de identidad en Perfiles.**
  Dependencias: T03.
  Resultado observable: Compartición puede resolver usuario vigente e identidad
  permitida de un candidato, sin snapshot privado, revisiones privadas ni cambios
  en los contratos de búsqueda y consulta de FEAT-016.

- [x] **T06 — Implementar la consulta de selección sin escrituras.**
  Dependencias: T05.
  Resultado observable: desde un documento propio guardado se consulta candidato
  y versión del permiso o ausencia/versión cero; buscar o seleccionar no crea
  permisos, eventos ni otros registros y no permite seleccionar la propia cuenta.

- [x] **T07 — Validar el contexto y la identidad de los comandos.**
  Dependencias: T01, T02, T05.
  Resultado observable: se validan selección, versión esperada, UUID de operación
  y huella de solicitud; actor y titular derivan del contexto autorizado, sin
  aceptar del cliente asignaciones de titularidad, estado o privilegios.

- [x] **T08 — Implementar la concesión transaccional.**
  Dependencias: T06, T07.
  Resultado observable: bloquear cuentas en orden de ID, documento y permiso
  permite revalidar selección, guardado, actividad y usuarios antes de guardar
  juntos permiso y operación; una concesión vigente repetida no multiplica
  accesos ni cambia su origen, y una nueva tras revocar conserva el UUID del par.

- [x] **T09 — Implementar la revocación transaccional.**
  Dependencias: T08.
  Resultado observable: el titular revoca por UUID del permiso y versión,
  conservando trazabilidad y otras autorizaciones; no necesita usuario vigente
  propio o del destinatario y repetir la revocación no afecta otros permisos.

- [x] **T10 — Implementar repetición y recuperación de operaciones.**
  Dependencias: T08, T09.
  Resultado observable: operación idéntica devuelve resultado registrado y
  estado actual sin ejecutar otra transición; huella incompatible o versión
  obsoleta produce conflicto. La recuperación se limita al actor y sigue siendo
  posible tras retirar el usuario del destinatario, sin revertir estados posteriores.

- [x] **T11 — Centralizar la consulta de acceso efectivo.**
  Dependencias: T03, T08, T09.
  Resultado observable: una misma política limita listas, conteos, detalle y
  descarga a destinatario, permiso vigente, documento guardado y cuentas activas;
  no exige usuario actual para permisos anteriores ni concede otras operaciones.

- [x] **T12 — Implementar la consulta de gestión propia paginada.**
  Dependencias: T08, T09, T10.
  Resultado observable: solo el titular consulta permisos de sus documentos,
  con estados, fechas e identificación histórica; pagina de veinte en veinte por
  última modificación e ID descendentes, sin escribir ni ampliar consultas propias.

- [x] **T13 — Extraer la entrega privada reutilizable del original.**
  Dependencias: T11.
  Resultado observable: Documentos expone la apertura, comprobación de integridad
  y respuesta adjunta para llamadores previamente autorizados, conservando los
  bytes, errores y cabeceras del recorrido propio y sin crear copias o rutas públicas.

## 4. API de compartición y documentos recibidos

Fuentes: plan §2, etapa 3; spec §§5–6 y decisión técnica T02 en §13.

- [x] **T14 — Preparar la base de contratos de Compartición.**
  Dependencias: T07, T11.
  Resultado observable: el namespace `/api/sharing/` usa `AccessView`, serializers
  explícitos, validación estricta, sesión/CSRF, `no-store` y errores del plan;
  mantiene 409 para conflictos y ausencia uniforme para recursos no autorizados.

- [x] **T15 — Exponer la selección de destinatario.**
  Dependencias: T06, T14.
  Resultado observable: `POST /api/sharing/documents/{id}/selection/` recibe el
  usuario en JSON y devuelve únicamente la selección autorizada y revisión del
  permiso, sin modificar datos ni filtrar criterios personales por URL.

- [x] **T16 — Exponer la gestión propia de accesos.**
  Dependencias: T12, T14.
  Resultado observable: `GET /api/sharing/documents/{id}/accesses/` entrega la
  proyección paginada del titular; otro actor no obtiene permisos, referencias
  históricas, fechas ni identidad de destinatarios de ese documento.

- [x] **T17 — Exponer el comando de concesión.**
  Dependencias: T08, T10, T14.
  Resultado observable: `POST /api/sharing/documents/{id}/grant/` aplica el
  comando con selección, versión y operación, devuelve lo persistido y comunica
  validación o conflicto sin aceptar un documento recibido como propio.

- [x] **T18 — Exponer el comando de revocación.**
  Dependencias: T09, T10, T14.
  Resultado observable: `POST /api/sharing/accesses/{id}/revoke/` aplica la
  revocación autorizada por permiso estable y conserva errores recuperables
  sin depender de un alias que haya cambiado o sido retirado.

- [x] **T19 — Exponer la recuperación de una operación propia.**
  Dependencias: T10, T14.
  Resultado observable: `GET /api/sharing/operations/{operation_id}/` devuelve
  resultado y permiso actual solo al actor autorizado; una consulta sin resultado
  registrado no lo inventa ni ejecuta una escritura.

- [x] **T20 — Exponer listado y detalle de recibidos.**
  Dependencias: T11, T14.
  Resultado observable: `/api/sharing/received/` y su detalle por UUID de permiso
  entregan solo metadatos y procedencia autorizados; el listado pagina de veinte
  en veinte por última concesión e ID descendentes, con conteos filtrados.

- [x] **T21 — Exponer la descarga recibida con revalidación final.**
  Dependencias: T11, T13, T14.
  Resultado observable: `/api/sharing/received/{id}/download/` autoriza antes de
  abrir el original, realiza E/S fuera de bloqueos y revalida permiso, revisión
  y actividad antes de entregar; cierra el archivo ante rechazo y usa
  `FileResponse` sin transacciones durante la transferencia.

## 5. Pruebas backend de permisos y consistencia

Fuentes: plan §2, etapa 5; reglas y CA de spec §§5–8.

- [x] **T22 — Verificar autorización de todos los contratos con sesión/CSRF.**
  Dependencias: T15, T16, T17, T18, T19, T20, T21.
  Resultado observable: pruebas con mecanismos reales contrastan titular,
  destinatario, tercera cuenta y sesión ausente/inactiva, solicitudes manipuladas,
  `no-store` y ausencia equivalente; profesión y personal no crean excepciones,
  y cada rechazo conserva datos y originales sin entrega no autorizada. Incluir
  un permiso presentado para otro documento con los mismos bytes.

- [x] **T23 — Verificar proyecciones, identidad histórica y paginación.**
  Dependencias: T16, T20.
  Resultado observable: pruebas recorren varias páginas y empates de orden,
  comparan conteos filtrados y campos devueltos, distinguen recibidos de propios
  y no exponen salud, confirmados, borradores, destinatarios ajenos o datos
  privados de perfil; las consultas no escriben.

- [x] **T24 — Verificar el ciclo de permiso y sus operaciones repetidas.**
  Dependencias: T17, T18, T19.
  Resultado observable: concesión, repetición, revocación y nueva concesión
  conservan un permiso estable e historia anterior; comandos sin transición,
  operación reutilizada con otro contenido y repetición de una operación antigua
  tienen los resultados del plan sin reactivar o revocar decisiones posteriores;
  incluir el mismo UUID de operación enviado para otra acción u otro documento.

- [x] **T25 — Verificar rollback y recuperación de resultados inciertos.**
  Dependencias: T24.
  Resultado observable: fallos entre escritura de estado y evento revierten
  ambos; la lectura de operaciones distingue resultado registrado y ausencia,
  muestra estado actual después de cambios posteriores y no comparte resultados
  entre actores ni modifica el permiso al consultar.

- [x] **T26 — Verificar carreras de concesión, revocación y nueva concesión.**
  Dependencias: T24, T25.
  Resultado observable: pruebas con conexiones reales de PostgreSQL contrastan
  primeras concesiones simultáneas, versiones en conflicto y órdenes contrapuestos;
  no quedan duplicados, estados parciales o reejecución de operaciones consumidas,
  y el orden de bloqueo cubre también concesiones cruzadas entre cuentas.

- [x] **T27 — Verificar cambios de usuario entre selección y comando.**
  Dependencias: T22, T24, T26.
  Resultado observable: cambiar o retirar usuarios antes de conceder invalida
  la selección pertinente sin cambiar de destinatario; después de conceder,
  los accesos e identidades históricas persisten y se puede revocar sin usuario.
  Las pruebas incluyen carreras y conservación de la búsqueda/perfil de FEAT-016.

- [x] **T28 — Verificar inactividad y reactivación sin revivir revocados.**
  Dependencias: T21, T23, T24.
  Resultado observable: pruebas suspenden listas/conteos, detalle y descarga
  durante inactividad del titular, sin revelar la causa ni borrar permisos;
  al reactivarlo vuelven solo los no revocados. Destinatario inactivo no accede,
  también si contaba con una sesión previa.

- [x] **T29 — Verificar fallos del original y carreras durante la descarga.**
  Dependencias: T13, T21, T28.
  Resultado observable: original ausente/alterado falla sin éxito vacío ni
  pérdida de datos; tras recuperarlo se descarga íntegro con acceso vigente.
  Revocar o inactivar durante la E/S impide la autorización final, conserva
  recursos correctamente cerrados y no mantiene bloqueos durante la transferencia.

## 6. Cliente, coordinación y pantallas

Fuentes: plan §2, etapa 4; spec §§4–7 y CA-01–CA-12, CA-14.

- [x] **T30 — Implementar el cliente de selección, gestión y comandos.**
  Dependencias: T15, T16, T17, T18, T19.
  Resultado observable: `features/sharing` dispone de cliente tipado que valida
  las respuestas de selección, permisos y operaciones, conserva versión/UUID
  y distingue validación, conflicto, indisponibilidad y respuesta no interpretable.

- [x] **T31 — Implementar el cliente de recibidos y transferencia común.**
  Dependencias: T20, T21.
  Resultado observable: listado/detalle recibidos validan su contexto y reutilizan
  los parsers de metadatos; la transferencia binaria común acepta el endpoint
  autorizado de cada recorrido y conserva las verificaciones de respuesta y bytes.

- [x] **T32 — Coordinar lecturas por cuenta, ubicación y recurso.**
  Dependencias: T30, T31.
  Resultado observable: el estado de Compartición asocia lecturas y selección
  a cuenta, ubicación y documento; retirar la vista cancela o invalida respuestas
  y no permite atribuir resultados de una selección anterior a otra.

- [x] **T33 — Coordinar comandos y recuperación sin reenvío automático.**
  Dependencias: T32.
  Resultado observable: `useAccess.privateWrite` coordina CSRF, bloqueo, versión
  y UUID; ante incertidumbre se consulta operación y permiso actual antes de
  otro cambio. Ausencia de recibo no anuncia fallo definitivo y una nueva
  confirmación usa la versión recuperada, sin reproducir comandos antiguos.

- [x] **T34 — Integrar rutas protegidas y entradas de navegación.**
  Dependencias: T32.
  Resultado observable: las tres rutas de la etapa 4 del plan se abren desde
  Documentos/documento propio y por enlace directo, recarga y Atrás/Adelante;
  «recibidos» no se resuelve como ID y el control de sesión retira contenido privado.

- [x] **T35 — Integrar búsqueda y selección de un destinatario.**
  Dependencias: T30, T32, T34.
  Resultado observable: se reutiliza búsqueda exacta por usuario o parcial por
  nombre de FEAT-016; elegir un candidato muestra su identidad permitida y
  prepara la selección sin crear permisos, invitaciones ni campos de búsqueda nuevos.

- [x] **T36 — Presentar confirmación y concesión explícita.**
  Dependencias: T33, T35.
  Resultado observable: documento y destinatario quedan identificados antes de
  conceder, con alcance aprobado, descarga y límite de revocación explicados;
  cancelar no cambia datos, una selección obsoleta requiere revisión y falta de
  usuario propio ofrece la gestión existente sin exigir cuestionario o profesión.

- [x] **T37 — Presentar gestión paginada y revocación por destinatario.**
  Dependencias: T30, T33, T34.
  Resultado observable: el titular ve estados, fechas e identificación histórica,
  recorre todas las páginas y revoca el permiso seleccionado con confirmación
  persistida, también sin usuario vigente; conflictos y consultas fallidas no
  se muestran como éxito ni como ausencia de destinatarios.

- [x] **T38 — Presentar el listado separado de documentos recibidos.**
  Dependencias: T31, T32, T34.
  Resultado observable: listado, conteos, páginas, carga, vacío y error pertenecen
  a la consulta recibida y nunca se mezclan con documentos propios o historial;
  volver a consultar refleja los accesos efectivos actuales.

- [x] **T39 — Presentar el detalle recibido y su procedencia.**
  Dependencias: T31, T32, T34.
  Resultado observable: el detalle muestra únicamente metadatos autorizados y
  referencia de quién compartió al conceder, sin seguir usuarios históricos a
  perfiles retirados ni montar procesamiento, revisión, edición o controles de aporte.

- [x] **T40 — Integrar descarga recibida y ciclo de vida del Blob.**
  Dependencias: T31, T32, T39.
  Resultado observable: solo una vista vigente permite descargar el original;
  la URL temporal se libera al terminar o retirar el contexto y errores o respuestas
  tardías no crean archivos vacíos, descargas de otro documento ni avisos de éxito.

- [x] **T41 — Explicar la retirada de usuario frente a la revocación.**
  Dependencias: T34, T37.
  Resultado observable: la gestión existente del usuario y la compartición
  explican que retirar usuario oculta búsqueda/perfil pero conserva permisos
  documentales; desde la gestión del documento se pueden revocar por separado.

## 7. Pruebas frontend y regresiones de navegación

Fuentes: plan §2, etapas 4–5; spec §§6–8.

- [x] **T42 — Verificar los contratos de los clientes.**
  Dependencias: T30, T31.
  Resultado observable: pruebas distinguen respuestas válidas, inválidas,
  conflictos y errores HTTP/transporte, proyecciones separadas y transferencia
  binaria del endpoint pertinente, sin aceptar respuestas de otro recurso.

- [x] **T43 — Verificar selección, confirmación y cancelación.**
  Dependencias: T35, T36.
  Resultado observable: pruebas de interfaz cubren búsqueda, candidato obsoleto,
  usuario propio ausente y alcance mostrado; no hay concesión al consultar o
  cancelar, ni sustitución silenciosa de destinatario o envío múltiple pendiente.

- [x] **T44 — Verificar incertidumbre, conflictos y operaciones anteriores.**
  Dependencias: T33, T37.
  Resultado observable: pruebas con respuestas controladas contrastan pérdida
  de respuesta, recuperación fallida/ausente, cambios de otra pestaña y eventos
  anteriores; solo se informa lo comprobado y no hay reenvíos, sobrescrituras
  ni reactivación desde respuestas tardías.

- [x] **T45 — Verificar rutas, estados y consulta recibida.**
  Dependencias: T38, T39, T40.
  Resultado observable: pruebas comprueban paginación, detalle, procedencia,
  descarga y ausencia recuperable, rutas directas y separación de propios;
  recibido no abre consultas de procesamiento ni expone controles no autorizados.

- [x] **T46 — Verificar retirada de datos y contexto de sesión.**
  Dependencias: T32, T40, T41.
  Resultado observable: pruebas cambian cuenta, ubicación, documento y selección,
  simulan sesión incierta y `pagehide` y entregan respuestas antiguas; no se
  restaura contenido previo ni se crean Blobs después de abandonar el contexto.

## 8. Verificación integrada

Fuentes: plan §2, etapa 5; criterios CA-01–CA-14 de la spec.

- [x] **T47 — Ejecutar controles y regresiones backend.**
  Dependencias: T04, T22, T23, T24, T25, T26, T27, T28, T29.
  Resultado observable: quedan registrados los controles backend pertinentes
  del README, pruebas nuevas y regresiones de documentos propios, procesamiento,
  historial, perfiles y visibilidad, con PostgreSQL/storage aislados; resultados
  fallidos o no ejecutados se distinguen de los correctos.

- [x] **T48 — Ejecutar controles y regresiones frontend.**
  Dependencias: T42, T43, T44, T45, T46.
  Resultado observable: se registran pruebas, análisis estático, formato, tipos
  y build según scripts existentes, conservando versiones y lockfiles y sin
  atribuir comprobación de tipos al build ni simulaciones a API real.

- [x] **T49 — Comprobar el recorrido real en desarrollo y preview.**
  Dependencias: T47, T48.
  Resultado observable: titular y destinatario ficticios recorren selección,
  concesión directa, gestión, recibidos, páginas, detalle y descarga íntegra;
  una tercera cuenta no obtiene datos y recarga/reingreso conservan lo persistido.

- [x] **T50 — Comprobar revocación, nueva concesión y cambios de usuario.**
  Dependencias: T49.
  Resultado observable: con API real se revoca y vuelve a conceder; cambiar o
  retirar usuarios conserva solo los permisos correspondientes y la identificación
  histórica. Otros destinatarios y documentos se mantienen independientes, nuevos
  documentos no se comparten automáticamente y enlaces sin permiso no abren datos.

- [x] **T51 — Comprobar dos pestañas, conflictos y recuperación de estado.**
  Dependencias: T49.
  Resultado observable: una pestaña no sobrescribe cambios de otra y recuperar
  muestra el permiso actual; la evidencia distingue carreras/consultas reales de
  respuestas perdidas o fallos simulados, sin anunciar éxito ni fallo definitivo
  ante resultados que sigan inciertos.

- [x] **T52 — Comprobar persistencia y recuperación de disponibilidad.**
  Dependencias: T50, T51.
  Resultado observable: en entorno aislado con datos ficticios, recrear servicios
  conservando sus volúmenes mantiene documentos, permisos y eventos; recuperar
  almacenamiento o reactivar al titular restituye consulta únicamente si procede,
  sin revivir revocados ni alterar originales o información médica.

- [x] **T53 — Comprobar teclado y presentación a 360/1280 px.**
  Dependencias: T49, T50.
  Resultado observable: gestión, selección, recibidos y estados pertinentes son
  legibles y operables con teclado/foco a ambos anchos, con estilo del dashboard,
  mensajes en español y sin desbordamiento o acciones inaccesibles; se conservan
  las limitaciones de compatibilidad diferida de la spec.

## 9. Documentación, evidencia y revisión final

Fuentes: plan §2, etapa 5; spec CA-13 y §10.

- [x] **T54 — Documentar el funcionamiento de Compartición y sus relaciones.**
  Dependencias: T47, T48.
  Resultado observable: documentación del módulo explica persistencia, operaciones,
  permisos, API, entrega y recuperación implementadas; documentos, perfiles y
  navegación actualizan sus explicaciones sin presentar futuras capacidades como disponibles.

- [x] **T55 — Registrar evidencia y cobertura de los catorce criterios.**
  Dependencias: T49, T50, T51, T52, T53, T54.
  Resultado observable: estas tareas conservan resultados reproducibles por CA,
  comandos, entornos ficticios y límites, distinguiendo ejecución real, simulaciones,
  fallos y pendientes; no contienen documentos personales, datos médicos reales o secretos.

- [x] **T56 — Actualizar índices y estado de la entrega.**
  Dependencias: T54, T55.
  Resultado observable: README, índice documental, roadmap y changelog reflejan
  lo implementado y verificado y enlazan fuentes/evidencia, manteniendo revisión
  final pendiente hasta aprobación humana, sin cerrar por inferencia.

- [x] **T57 — Verificar coherencia documental y alcance del diff.**
  Dependencias: T55, T56.
  Resultado observable: referencias, formato, estados, trazabilidad y diff están
  comprobados; cambios y evidencias corresponden al alcance aprobado, conservan
  trabajo ajeno y no afirman verificaciones no realizadas.

- [x] **T58 — Obtener revisión independiente de la implementación.**
  Dependencias: T57.
  Resultado observable: `technical-reviewer` recibe código, pruebas, fuentes
  aprobadas y evidencia, devuelve su informe sin editar y queda registrado con
  alcance, fecha, límites y hallazgos; no sustituye la revisión SDD previa.

- [x] **T59 — Tratar hallazgos y verificar el seguimiento necesario.**
  Dependencias: T58.
  Resultado observable: hallazgos se corrigen dentro del alcance y se vuelve a
  comprobar/revisar lo afectado; si no hay hallazgos se registra ese resultado.
  No quedan críticos/altos sin resolver ni riesgos importantes aceptados por el agente.

- [x] **T60 — Entregar para revisión final y registrar el cierre autorizado.**
  Dependencias: T59.
  Resultado observable: el usuario recibe cambios, verificaciones y límites;
  solo su aprobación final permite registrar cierre y completar esta tarea.
  Commits, publicación, integración y despliegue conservan su autorización separada.

## 10. Cobertura prevista de aceptación

| Criterio de la spec | Tareas que lo implementan o verifican |
|---|---|
| CA-01 — Compartir desde documento propio y confirmar. | T05, T06, T07, T08, T15, T17, T30, T34, T35, T36, T43, T49. |
| CA-02 — Selección válida y requisitos al conceder. | T05, T06, T07, T08, T15, T17, T22, T27, T35, T36, T43, T49. |
| CA-03 — Concesión directa, recibidos y descarga íntegra. | T01, T03, T11, T13, T20, T21, T23, T31, T34, T38, T39, T40, T45, T49. |
| CA-04 — Proyección y conteos limitados. | T05, T06, T11, T12, T14, T16, T20, T22, T23, T30, T31, T38, T39, T42, T45, T49. |
| CA-05 — Sin facultades implícitas o compartición futura. | T07, T08, T11, T14, T22, T23, T39, T45, T47, T50. |
| CA-06 — Permisos estables y referencias históricas tras cambiar usuario. | T01, T02, T05, T08, T09, T10, T12, T16, T23, T27, T37, T39, T41, T46, T50. |
| CA-07 — Gestión y revocación por documento/destinatario. | T09, T11, T12, T16, T18, T21, T24, T29, T36, T37, T40, T44, T50. |
| CA-08 — Repeticiones, concurrencia y trazabilidad. | T01, T02, T03, T04, T07, T08, T09, T10, T17, T18, T19, T24, T25, T26, T27, T33, T44, T51. |
| CA-09 — Persistencia, incertidumbre y recuperación. | T02, T03, T04, T10, T19, T25, T30, T32, T33, T37, T44, T49, T51, T52. |
| CA-10 — Autorización, sesión/CSRF, privacidad y contexto. | T07, T11, T14, T15, T16, T17, T18, T19, T20, T21, T22, T30, T31, T32, T33, T34, T40, T42, T46, T49. |
| CA-11 — Fallos y recuperación del original sin alterar datos. | T13, T21, T25, T29, T31, T40, T42, T47, T52. |
| CA-12 — Estados, navegación y presentación. | T30, T31, T32, T33, T34, T35, T36, T37, T38, T39, T40, T41, T43, T44, T45, T46, T48, T49, T53. |
| CA-13 — Evidencia, documentación y revisiones. | T04, T22, T23, T24, T25, T26, T27, T28, T29, T42, T43, T44, T45, T46, T47, T48, T49, T50, T51, T52, T53, T54, T55, T56, T57, T58, T59, T60. |
| CA-14 — Inactividad y reactivación con límites. | T08, T11, T20, T21, T22, T28, T29, T45, T49, T52. |

La cobertura es prevista: no acredita ejecución ni cumplimiento de los criterios.
Se registrará la evidencia al implementar, una vez autorizado.

## 11. Estado de preparación

El usuario aprobó spec y plan y autorizó exclusivamente este desglose el
2026-11-12. Se preparan sesenta tareas pendientes sin decisiones nuevas
identificadas, con dependencias anteriores y resultados observables. La
[revisión independiente del SDD completo](plan.md#5-revisión-del-diseño-sdd-completo--2026-11-12)
terminó sin hallazgos demostrables ni decisiones adicionales necesarias. Se
precisaron en T22/T24 dos ejemplos opcionales de reglas ya aprobadas, sin ampliar
alcance. Las tareas siguen en borrador para aprobación humana; no hay
implementación autorizada ni pruebas de aplicación ejecutadas por este trabajo.

Comprobación inicial del principal del 2026-11-12: siete Markdown en UTF-8/LF,
292 enlaces locales y 52 anclas válidos; sesenta casillas sin marcar, cada tarea
con resultado observable y 143 dependencias anteriores sin ciclos. Todas las
tareas confluyen en T60 y están representadas en la matriz de los catorce CA.
Cuerpos aprobados de spec §§1–9 y plan §§1–2 conservados mediante SHA-256;
`git diff --check` correcto, sin cambios de código ni Compose. Esta comprobación
documental no sustituye la revisión técnica independiente.

Comprobación final tras registrar el informe: siete Markdown, 294 enlaces locales
y 54 anclas válidos; se conservan las sesenta tareas pendientes, sus 143
dependencias y los cuerpos aprobados. Formato y diff correctos, sin código nuevo.

## 12. Aprobación e inicio de implementación — 2026-11-12

El usuario aprueba FEAT-017 y solicita marcarla e implementarla. Se registra
la aprobación de tareas e inicio de implementación sobre la rama existente
`codex/FEAT-017-comparticion-documentos`, conservando los cambios documentales
previos. No implica revisión final, cierre, commit ni integración.

## 13. Implementación y evidencia — 2026-11-12

Implementados `apps.sharing` y `features/sharing` conforme al SDD aprobado, sin
cambiar dependencias o lockfiles. Permiso estable por par con eventos de operación,
versiones, huellas y bloqueos ordenados; API propia/recibida separada y descarga
con revalidación final. Interfaces con confirmación, gestión paginada, recibidos,
recuperación explícita y retirada de datos por sesión/ruta. Mi usuario explica
la independencia entre retirar el usuario y revocar documentos.

Evidencia reproducible en [FEAT-017](../../../docs/evidence/FEAT-017/README.md),
con scripts, JSON, capturas y límites. No se muestran documentos reales ni secretos.

Controles ejecutados:

- `docker compose --profile test run --rm tests sh -c "ruff check . && ruff format --check . && python manage.py check --database default && pytest -q"`:
  primera ejecución completa correcta, 489 pruebas (445 previas y 44 nuevas).
  Una corrida nueva mientras esa suite seguía activa produjo 46 errores de
  preparación por colisión de `test_medlink_tests`; no ejecutó las pruebas y
  se repite secuencialmente con la versión final y los siete casos adicionales.
- `docker compose run --rm --no-deps frontend sh -c "pnpm lint && pnpm format:check && pnpm typecheck && pnpm build"`: correcto.
  `pnpm test -- src/features/sharing/SharingPage.test.tsx` ejecutó la suite completa:
  240/240 correctas. Después del ajuste de foco, `pnpm exec vitest run src/features/sharing/SharingPage.test.tsx`:
  23/23 correctas, lint/formato/tipos/build repetidos correctamente.
- Ensayo real separado de pytest en `medlink-feat017`, según comandos de la evidencia:
  Chromium 158.0.8127.18, API de Django/PostgreSQL y storage aislados, desarrollo
  y preview. Trece mediciones a 360/1280 px sin desbordamiento; cero errores
  JavaScript. Confirmación enfocada, búsqueda por teclado y descarga idéntica
  desde ambos modos. Gestión 20/2 antes de conceder y recibidos 20/3.
- HTTP con sesión/CSRF reales: titular, destinatario y tercero, concesión y
  revocación/nueva concesión, dos pestañas y conflicto, conservación de otro
  destinatario, cambio/retiro de usuarios y revocación sin usuario. API propia
  conserva 404 para destinatario y CSRF ausente produce 403 sin concesión.
- Original ficticio alterado: 503, metadatos/permiso conservados y restauración
  íntegra. Inactividad del titular: lista/conteo cero y 404 en detalle/descarga;
  al reactivar vuelven solo los 22 accesos no revocados del destinatario.
- Recreación de PostgreSQL/API/UI/preview preservando volúmenes exclusivos:
  huellas idénticas de 23 documentos, 46 permisos, 51 operaciones, perfiles,
  usuarios históricos y originales. Reingreso, detalle y Atrás/Adelante comprobados.

Las simulaciones Vitest de transporte perdido, recuperación fallida, respuestas
obsoletas, cuenta/ruta/pagehide e integridad binaria se distinguen del ensayo
real. Pytest comprueba restricciones/PROTECT, rollback, permisos y proyecciones,
repetición antigua con resultado actual, carreras entre conexiones (concesión
inicial, UUID repetido, concesión cruzada, retiro/inactivación y revocación/nueva
concesión) y cierre de archivo si cambia el permiso durante la E/S.

| CA | Evidencia de implementación |
|---|---|
| CA-01 | Búsqueda/selección sin escrituras en pytest/Vitest; confirmar/cancelar en navegador; grant explícito. |
| CA-02 | Selección limitada, usuarios vigentes y cuentas activas revalidados; casos obsoletos, ajenos, incompletos y self en pytest. |
| CA-03 | Recibidos separados, paginación 20/3 y bytes SHA-256 idénticos en desarrollo/preview. |
| CA-04 | Serializers explícitos y campos exactos en pytest; conteos/paginación filtrados y ausencia de destinatarios en recibido. |
| CA-05 | Regresión de documentos propios/procesamiento/historial y denegación a personal/terceros; consulta sin controles del titular. |
| CA-06 | Retiro/cambio de ambas identidades en HTTP real; referencias históricas y revocación sin usuario; explicación en ambas pantallas. |
| CA-07 | Revocación efectiva en HTTP real y descarga; otro permiso y acceso propio conservados; límite de copias explicado. |
| CA-08 | Restricciones PostgreSQL, carreras reales, noops y operaciones antiguas; dos pestañas no sobrescriben cambios. |
| CA-09 | Huellas idénticas tras recreación/reingreso; rollback PostgreSQL e incertidumbre/recuperación simulada en Vitest. |
| CA-10 | Sesión/CSRF/no-store/404 uniformes, permisos propios y actor; cuenta/ruta/pagehide y descargas tardías en Vitest. |
| CA-11 | Original alterado y recuperación en HTTP real; carreras durante E/S y archivo cerrado en pytest; sin cambios en salud. |
| CA-12 | Trece capturas/mediciones 360/1280, teclado/foco, rutas/recarga/Atrás/Adelante y estados en Vitest. |
| CA-13 | Datos ficticios aislados, documentación y evidencia disponibles. Revisión independiente y aprobación final se registran separadamente. |
| CA-14 | Inactividad/reactivación real con permiso revocado que no reaparece; sesión previa del destinatario inactivo denegada en pytest. |

Windows y la matriz de navegadores/teléfonos reales permanecen diferidos. No se
acreditan despliegue, envío a terceros, publicación ni integración Git. T60 sigue
pendiente hasta revisión final y cierre explícitos del usuario.

La migración `sharing.0001_initial` se aplicó en desarrollo tras comprobar que era
la única pendiente. Una comparación antes/después de documentos, intentos,
perfiles, usuarios y salud comprobó conservación íntegra sin imprimir sus datos.
`makemigrations --check --dry-run`, `migrate --check` y `uv sync --locked`
correctos; no se cambiaron los lockfiles. Sintaxis de scripts Python/Node correcta.
La política de transacciones y bloqueos se contrastó con documentación oficial
[Django 5.2 QuerySet](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update)
y [transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/).

Ejecución backend final secuencial: **496/496 pruebas correctas** (445 previas y
51 nuevas), Ruff/análisis y formato de 122 archivos correctos, Django sin
incidencias. La colisión de entorno anterior queda resuelta al serializar las
corridas; no se eliminó ni interrumpió una base ocupada. Revisión documental:
12 Markdown en UTF-8/LF, 367 enlaces locales y sus anclas válidos; `git diff --check`
correcto. T01–T57 verificadas; T58–T60 pendientes de revisión y aceptación.

## 14. Revisión técnica de implementación y tratamiento — 2026-11-12

Se delegó una revisión nueva a `technical-reviewer`, con contexto independiente,
seleccionando el rol configurado y aportando fuentes aprobadas, comparación
contra HEAD `7dcdcc7`, archivos sin seguimiento y controles reales. El revisor
no edita ni ejecuta suites; hereda permisos, sin sandbox independiente de solo lectura.

Durante la revisión identificó **R017-01, severidad media**: si un recibido deja de
estar autorizado y desaparece la última página entre la lista y su apertura,
el 404 retiraba la paginación y «Consultar de nuevo» mantenía la página inexistente.
Tratamiento: reproducido con una regresión Vitest de 21→20 recibidos y 404 de la
página 2; falló antes del ajuste. `ReceivedContent` ahora reinicia a página 1 al
recuperar, conserva el estado de error y vuelve a consultar. No se modifican
permisos ni contratos. El revisor leyó el ajuste y la prueba directamente;
se registra debajo el resultado final de los controles y su conclusión.

También se amplió la observación de `pageerror` a los contextos preview posteriores.
El ensayo adicional del build tras recrear servicios verificó dos anchos sin
desbordamiento ni errores y descarga idéntica; queda en `persistence-browser.json`.
Son quince mediciones en total, trece iniciales y dos adicionales. El historial
de evidencia conserva los primeros conteos y no los presenta como la corrida final.

Verificación del seguimiento: lint/formato/tipos correctos; la corrida paralela
posterior pasó 239/241, incluidas las 24 pruebas de Compartición. Dos pruebas
previas fallaron durante esa ejecución con once workers; se observó una espera
de `ProfilePage` todavía comprobando sesión y no se conservó el detalle completo
del segundo fallo por truncamiento de salida. Se repitió toda la suite mediante
`docker compose run --rm --no-deps frontend sh -c "pnpm exec vitest run --maxWorkers 1 --reporter dot && pnpm build"`:
**241/241 correctas**, once archivos, incluyendo la regresión de R017-01, y build
correcto de 149 módulos. No se modificaron pruebas previas ni límites de espera.
El uso de un worker para la comprobación final conserva el antecedente de FEAT-016.

Informe final independiente: el revisor contrastó el árbol de trabajo completo,
archivos nuevos incluidos, contra HEAD `7dcdcc79bff0c1fa181848634c37d1773e3d4842`.
Leyó constitución/SDD, módulo, modelos/migración/servicios/vistas/serializers,
entrega documental, identidades, coordinación de sesión, rutas, estilos, las
pruebas nuevas completas y scripts/JSON de evidencia; inspeccionó dos capturas
móviles. No ejecutó suites, builds, migraciones, instalaciones ni servicios;
los resultados de ejecución son del principal y no una reproducción independiente.

Resultado: **R017-01 media resuelta durante la revisión; sin otros defectos
demostrables, hallazgos críticos/altos, decisiones indispensables o bloqueos
técnicos identificados**. Contrastó la corrección y la regresión directamente.
Consideró proporcionadas las separaciones y abstracciones; no propuso mejoras
opcionales adicionales. Su cobertura incluye autorización y proyecciones,
identidad histórica, estados/eventos, operaciones antiguas, bloqueo ordenado,
recuperación y revalidación final/cierre del original.

Límites: permisos heredados, sin aislamiento propio de solo lectura; ejecuciones
aportadas por el principal, dos fallos frontend previos con detalle parcial,
sin reproducción del navegador ni mediciones cuantitativas de rendimiento.
Windows, otros navegadores/teléfonos, despliegue y recuperación de respaldos no
se evaluaron. La revisión no garantiza ausencia de defectos ni autoriza cierre.
T58 y T59 completadas; no quedan hallazgos pendientes.

## 15. Entrega para revisión final — 2026-11-12

Implementación disponible en desarrollo, migración aditiva aplicada y datos
preexistentes conservados. Estado: **en progreso, pendiente de revisión final y
cierre del usuario**. 59/60 tareas verificadas; T60 se mantiene pendiente.

Validación final: 496 pruebas backend y 241 frontend correctas; análisis, formato,
tipos, Django, build, modelos/migraciones y lockfiles correctos. Ensayo aislado
real de permisos/descarga, recuperación y persistencia; quince mediciones de
layout a 360/1280 px correctas, con límites y fallos anteriores registrados.
Documentación de módulo, relaciones, rutas, evidencia, índices y roadmap actualizada.
Sin commits, publicación, integración ni despliegue autorizados por esta entrega.

## 16. Revisión final y cierre aprobados — 2026-11-12

El usuario indica «cierra la feat, ya se reviso y haz los commit a guthub».
Se registra su revisión final y aprobación de la implementación, el cierre de
FEAT-017 y la autorización de commits y publicación de la rama en GitHub.
La evidencia y el informe independiente de las secciones 13–15 se conservan;
R017-01 está resuelta y no quedan hallazgos técnicos pendientes.

**FEAT-017 completada: 60/60 tareas.** El cierre incluye la compartición selectiva,
la gestión y revocación, recibidos separados, recuperación y persistencia del
alcance aprobado. Windows y la matriz real de navegadores/teléfonos conservan
su validación diferida; no se atribuyen nuevas ejecuciones de pruebas al cambio
documental de cierre. La última verificación disponible sigue siendo 496 pruebas
backend y 241 frontend correctas, controles y build, con evidencia ficticia aislada.

La autorización permite commits Conventional Commits en
`codex/FEAT-017-comparticion-documentos` y su publicación en `origin`. La integración en `main` conserva su autorización
separada; no se inicia otra feature ni se despliega por este cierre.
