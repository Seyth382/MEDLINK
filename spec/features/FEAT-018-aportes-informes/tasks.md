# FEAT-018 — Tareas de aportes de informes y aceptación del titular

Estado del documento: Aprobado; feature completada con revisión final del usuario.
Fecha de preparación: 2026-11-12.
Fuentes exclusivas del desglose: [spec.md](spec.md) y [plan.md](plan.md),
aprobados por el usuario el 2026-11-12.
Aprobación de las tareas: Usuario, 2026-11-12.
Autorización actual: Revisión final y cierre aprobados; commit y publicación de la rama en GitHub autorizados el 2026-11-12.

## 1. Condiciones de ejecución

Las setenta y dos tareas derivan de las dos fuentes aprobadas. Cada una tiene
dependencias anteriores y un resultado observable. Las casillas se actualizan
con evidencia de ejecución; la matriz prevista por sí sola no acredita cumplimiento.

No se añaden decisiones de producto, arquitectura, contratos, herramientas,
campos o límites distintos de los aprobados. Si falta una decisión necesaria,
se detiene el trabajo y se consulta al usuario. No se modifica el contenido
aprobado por inferencia del desglose.

La revisión del SDD completo, previa a implementar, se registra en el plan.
T70–T72 corresponden a revisión de implementación y aceptación final futuras;
no sustituyen esa revisión de diseño ni se completan por preparar este documento.

## 2. Persistencia y migraciones

Fuentes: plan §2, etapa 1; spec §§4–6, §9 y decisiones T01–T02 en §16.

- [x] **T01 — Ampliar la persistencia del acceso compartido.**
  Dependencias: ninguna.
  Resultado observable: `DocumentAccess` conserva facultad de aporte y sus
  fechas/referencias de habilitación, separadas de las de consulta, con la
  versión conjunta aprobada y sin habilitar aportes por defecto.

- [x] **T02 — Ampliar las operaciones de Compartición.**
  Dependencias: T01.
  Resultado observable: `AccessOperation` representa habilitación/retirada de
  aporte, versiones y resultado recuperable sin modificar eventos anteriores
  ni perder la trazabilidad de consulta.

- [x] **T03 — Incorporar el registro estable del informe.**
  Dependencias: T01.
  Resultado observable: `apps.reports.Report` contiene el UUID, vínculos,
  contenido, estado, versión y constancias definidos en el plan; el titular
  deriva del documento y no se crean copias por etapa.

- [x] **T04 — Incorporar las operaciones recuperables de Informes.**
  Dependencias: T03.
  Resultado observable: `ReportOperation` conserva actor/UUID de operación,
  huella, informe, acción, versiones y resultado, incluida la primera creación
  antes de que el cliente conozca el UUID del informe.

- [x] **T05 — Registrar el módulo y preparar las migraciones aditivas.**
  Dependencias: T02, T04.
  Resultado observable: migraciones incluyen las relaciones `PROTECT`,
  restricciones e índices previstos; la facultad queda deshabilitada en accesos
  previos, sin convertir laboratorios ni copiar originales o contenido aceptado.

- [x] **T06 — Verificar conservación de datos al migrar.**
  Dependencias: T05.
  Resultado observable: en PostgreSQL aislado, datos ficticios previos conservan
  documentos, consulta, operaciones, laboratorios y titularidad; migrar no
  habilita aportes ni crea informes o entradas históricas implícitas.

- [x] **T07 — Verificar restricciones y protección de relaciones.**
  Dependencias: T05.
  Resultado observable: pruebas PostgreSQL comprueban unicidad de operaciones,
  coherencia de estados/fechas/versiones, incompatibilidad de aporte activo con
  consulta revocada y protección de las referencias persistidas.

## 3. Bloqueos, selección y permiso de aporte

Fuentes: plan §2, etapas 1–3; spec §§4, 7 y 9; CA-01, CA-02, CA-10 y CA-13.

- [x] **T08 — Separar bloqueo de cuentas y comprobación de actividad.**
  Dependencias: T05.
  Resultado observable: el auxiliar de Cuentas permite bloquear por ID y exigir
  actividad según la operación; su integración conserva el orden acordado con
  Perfiles y el comportamiento previo de los comandos de Compartición.

- [x] **T09 — Ampliar la selección vigente para habilitar aporte.**
  Dependencias: T08.
  Resultado observable: el titular consulta documento, destinatario, usuarios
  vigentes y versión del acceso existente sin escrituras; una selección obsoleta
  o que no corresponda al acceso no autoriza ampliar facultades.

- [x] **T10 — Habilitar aporte de forma transaccional.**
  Dependencias: T02, T09.
  Resultado observable: el comando revalida selección, consulta, cuentas y
  documento bajo los bloqueos aprobados y guarda juntos facultad, referencias
  de habilitación, versión y evento; no altera referencias de consulta.

- [x] **T11 — Retirar únicamente la facultad de aporte.**
  Dependencias: T10.
  Resultado observable: el titular retira aporte sin perder consulta ni afectar
  otros accesos; estado y operación quedan persistidos y no se exigen usuarios
  vigentes para retirar.

- [x] **T12 — Coordinar aporte con revocación y nueva consulta.**
  Dependencias: T10, T11.
  Resultado observable: revocar consulta retira aporte en la misma escritura y
  volver a conceder consulta no lo restaura; se conservan informes y eventos,
  sin alterar permisos de otros documentos o destinatarios.

- [x] **T13 — Exponer la política de aporte efectivo para Informes.**
  Dependencias: T10, T12.
  Resultado observable: creación de borrador y envío pueden comprobar consulta,
  facultad, documento y actividad vigentes sin deducir permisos de profesión,
  perfil visible o privilegios; los cambios de usuario no revocan lo habilitado.

- [x] **T14 — Completar repetición y recuperación del permiso ampliado.**
  Dependencias: T10, T11, T12.
  Resultado observable: una operación idéntica recupera resultado y acceso
  actual; UUID incompatible o cambio obsoleto informa conflicto y un comando
  antiguo no restaura facultades retiradas ni deshace cambios posteriores.

- [x] **T15 — Limitar las proyecciones de la facultad por contexto.**
  Dependencias: T09, T14.
  Resultado observable: gestión propia y documento recibido exponen únicamente
  la información de aporte prevista para cada participante; no revelan otros
  destinatarios ni amplían acceso a resultados, historial o datos privados.

## 4. Comandos y consultas de Informes

Fuentes: plan §2, etapas 1–3; spec §§5–7 y 9; CA-03–CA-11, CA-13–CA-15.

- [x] **T16 — Validar contenido según borrador o envío.**
  Dependencias: T03.
  Resultado observable: borradores admiten contenido incompleto dentro de los
  formatos/límites aprobados; enviar exige título y texto no vacíos y fecha
  opcional válida, sin truncar, inferir datos o aceptar asignaciones de actor.

- [x] **T17 — Registrar y reconocer operaciones de Informes.**
  Dependencias: T04, T08.
  Resultado observable: los casos de uso guardan informe y operación juntos,
  comparan UUID/huella y versión y recuperan repeticiones sin otra transición;
  un error de integridad permite rollback antes de recuperar.

- [x] **T18 — Validar vínculos de corrección y pertenencia.**
  Dependencias: T03, T16.
  Resultado observable: una corrección solo enlaza un envío del mismo autor,
  documento y titular; no admite informes ajenos o borradores como antecedente,
  ni cambia documento/autor o concede acceso por el vínculo.

- [x] **T19 — Crear borradores privados de forma recuperable.**
  Dependencias: T13, T16, T17, T18.
  Resultado observable: un guardado explícito crea un informe propio con vínculo
  fijo al documento autorizado; repetir la operación devuelve el mismo UUID.
  Crear no envía ni presenta el borrador al titular.

- [x] **T20 — Guardar la edición de un borrador propio.**
  Dependencias: T19.
  Resultado observable: solo el autor guarda con versión esperada, conservando
  vínculo y privacidad; puede editar tras perder permisos o inactivarse la otra
  cuenta, pero no sobrescribe una edición posterior ni un envío ya fijado.

- [x] **T21 — Enviar contenido inicial o un borrador existente.**
  Dependencias: T13, T16, T17, T18, T20.
  Resultado observable: el envío explícito valida contenido/permisos actuales,
  fija el texto mostrado y copia referencias de la habilitación efectiva sin
  exigir usuarios actuales; crea un pendiente recuperable fuera del historial.

- [x] **T22 — Retirar un envío propio pendiente.**
  Dependencias: T21.
  Resultado observable: el autor retira únicamente un pendiente propio aun sin
  consulta/aporte; se conserva el envío y la constancia de retirada, sin borrar
  contenido ni permitir aceptación posterior.

- [x] **T23 — Aceptar una propuesta recibida.**
  Dependencias: T21.
  Resultado observable: solo el titular activo acepta un pendiente y registra
  actor/momento en el mismo informe, incluso tras revocar o con autor inactivo;
  no necesita abrir el original ni crear una copia histórica adicional.

- [x] **T24 — Rechazar una propuesta recibida.**
  Dependencias: T21.
  Resultado observable: solo el titular activo rechaza un pendiente recibido,
  conservando texto y constancia; no incorpora el informe al historial ni añade
  comentarios o motivo, y no reabre decisiones definitivas.

- [x] **T25 — Recuperar operaciones de Informes por su actor.**
  Dependencias: T20, T21, T22, T23, T24.
  Resultado observable: el actor recupera resultado y estado actual, incluida
  creación inicial sin UUID conocido, sin exigir permiso documental o actividad
  de la contraparte; otra cuenta no recupera esa operación.

- [x] **T26 — Separar consultas del autor y del titular.**
  Dependencias: T25.
  Resultado observable: propios incluyen borradores/envíos del autor; recibidos
  incluyen solo envíos al titular, también en contexto de documento propio;
  listas y conteos no exponen borradores ajenos ni dependen de actividad contraria.

- [x] **T27 — Proyectar listados y detalles autorizados.**
  Dependencias: T26.
  Resultado observable: los serializers limitan cada respuesta a su contexto,
  omiten texto completo en listas y conservan texto, referencias históricas,
  decisiones y corrección en detalle, sin metadatos actuales de fuentes revocadas.

## 5. API privada de aporte e informes

Fuentes: plan §2, etapa 3; spec §§7–9; CA-01–CA-11, CA-14, CA-16 y CA-17.

- [x] **T28 — Aplicar la base privada y paginación de la API.**
  Dependencias: T16, T26, T27.
  Resultado observable: se aplican sesión/CSRF, `no-store`, validación estricta,
  errores existentes, 404 uniforme y 409 de conflicto; las listas paginan en
  PostgreSQL con el tamaño/orden aprobado y recuperación de páginas inválidas.

- [x] **T29 — Exponer los comandos y consultas del permiso ampliado.**
  Dependencias: T15, T28.
  Resultado observable: rutas de aporte de Compartición ejecutan habilitación
  y retirada con selección/versión/operación, conservando recuperación y
  proyecciones limitadas sin cambiar la titularidad de los recursos.

- [x] **T30 — Exponer propios y comandos del autor.**
  Dependencias: T19, T20, T21, T22, T28.
  Resultado observable: colección/detalle propios y creación, guardado, envío y
  retirada usan las rutas del plan; GET no escribe y cada comando solo permite
  la operación del autor conforme al estado persistido.

- [x] **T31 — Exponer recibidos y decisiones del titular.**
  Dependencias: T23, T24, T28.
  Resultado observable: colección/detalle recibidos y aceptación/rechazo usan
  las rutas del plan, filtran antes de contar o serializar y nunca convierten
  conocer un ID en permiso para ver o decidir sobre un borrador.

- [x] **T32 — Exponer la recuperación de operaciones.**
  Dependencias: T25, T28.
  Resultado observable: la ruta de operaciones del plan devuelve el resultado
  autorizado y el estado actual sin repetir escrituras; mantiene aislamiento,
  errores recuperables y continuidad tras revocar o retirar usuarios.

## 6. Verificación backend del ciclo y los permisos

Fuentes: plan §2, etapa 6; spec §§4–7 y 9; CA-01–CA-11, CA-13–CA-15 y CA-17.

- [x] **T33 — Probar habilitación, retirada y aislamiento del permiso.**
  Dependencias: T07, T29.
  Resultado observable: pytest comprueba selección vigente/obsoleta, requisitos
  de cuenta/consulta, ausencia de concesiones implícitas, versión conjunta y
  revocación/nueva consulta sin restaurar aporte, con terceros y personal.

- [x] **T34 — Probar borradores, validación y envío inmutable.**
  Dependencias: T30, T32.
  Resultado observable: pruebas cubren límites, vacíos, párrafos, fechas,
  contenido incompleto, autoría obtenida de sesión y privacidad de borradores;
  enviar no permite modificar luego contenido o vínculos ni incorporar pendientes.

- [x] **T35 — Probar decisiones, retirada y correcciones vinculadas.**
  Dependencias: T30, T31, T32.
  Resultado observable: pruebas comprueban facultades y estados definitivos,
  conservación de retirados/rechazados y corrección como otro envío sin sustituir
  el anterior, incluso con ambos aceptados y varias propuestas por documento.

- [x] **T36 — Probar cambios de identidad y actividad.**
  Dependencias: T29, T30, T31, T32.
  Resultado observable: cambiar/retirar usuario conserva referencias/permisos
  anteriores; inactivar cuentas bloquea solo lo previsto, preserva trabajo
  consultable por el participante activo y no revive facultades al reactivar.

- [x] **T37 — Probar repeticiones, recuperación y rollback.**
  Dependencias: T29, T30, T31, T32.
  Resultado observable: repetir una creación o comando devuelve el mismo
  resultado sin duplicar; UUID incompatible, cambios obsoletos, operaciones
  antiguas y fallos de persistencia no alteran decisiones o facultades posteriores.

- [x] **T38 — Probar concurrencia con conexiones PostgreSQL reales.**
  Dependencias: T33, T34, T35, T36, T37.
  Resultado observable: carreras de revocación/envío, decisiones/retirada,
  edición de borrador y operaciones repetidas dejan un resultado coherente,
  sin duplicados, contenido aceptado distinto del revisado ni estados parciales.

- [x] **T39 — Probar sesión/CSRF reales y proyecciones de la API.**
  Dependencias: T29, T30, T31, T32.
  Resultado observable: sesiones y protección activas, respuestas/campos,
  conteos, paginación y solicitudes manipuladas comprueban que no se entregan
  borradores, textos o datos privados fuera del contexto permitido.

- [x] **T40 — Probar indisponibilidad de fuente y regresiones relacionadas.**
  Dependencias: T33, T34, T35, T36, T37, T39.
  Resultado observable: perder temporalmente el original conserva informes y
  decisiones consultables, con descarga fallida veraz; se conservan documentos,
  laboratorios, procesamiento, perfil, resumen y reglas de consulta anteriores.

## 7. Historial mixto en PostgreSQL

Fuentes: plan §2, etapa 4; spec §§6–9; CA-07, CA-09, CA-11, CA-12 y CA-15.

- [x] **T41 — Exponer la proyección de informes aceptados.**
  Dependencias: T23, T26, T27.
  Resultado observable: Informes ofrece a Salud una consulta mínima por titular
  y estado aceptado, con procedencia necesaria y sin texto completo, borradores
  o decisiones no aceptadas; no depende del módulo de historial.

- [x] **T42 — Combinar las dos fuentes antes de ordenar y paginar.**
  Dependencias: T41.
  Resultado observable: ramas filtradas y tipadas compatibles se unen mediante
  `union(all=True)`; orden, recuento y límites se aplican al conjunto en base,
  sin cargar textos o fusionar páginas en Python ni migrar laboratorios previos.

- [x] **T43 — Extender el contrato del historial por tipo de entrada.**
  Dependencias: T42.
  Resultado observable: `/api/history/` conserva sobre y campos de laboratorio,
  añade tipo/identidad compuesta tipo/UUID y proyecta cada fuente explícitamente,
  sin exigir analitos a informes ni alterar las consultas de resultados/originales.

- [x] **T44 — Probar identidad, orden y paginación del historial mixto.**
  Dependencias: T35, T40, T43.
  Resultado observable: pytest/PostgreSQL comprueba fuentes previas/nuevas,
  varias entradas por documento, identidades entre tipos, fechas/empates/sin fecha
  y límites de página, sin filtraciones, duplicados ni incorporación de pendientes.

## 8. Cliente, pantallas e integración frontend

Fuentes: plan §2, etapas 3–5; spec §§4–9; CA-01–CA-17.

- [x] **T45 — Ampliar el cliente de Compartición.**
  Dependencias: T29.
  Resultado observable: tipos, parsers y comandos reconocen facultad, versión
  conjunta y referencias permitidas; validan recurso/operación y mantienen
  recuperación sin reinterpretar consulta como permiso de aporte.

- [x] **T46 — Crear el cliente tipado de Informes.**
  Dependencias: T30, T31, T32.
  Resultado observable: `features/reports` consulta y valida los contratos
  propios, recibidos y de operación mediante `fetch`, preservando errores,
  paginación y distinción entre guardar, enviar y decidir.

- [x] **T47 — Coordinar escrituras y recuperación de Informes.**
  Dependencias: T46.
  Resultado observable: el controlador usa `useAccess.privateWrite`, versiones
  y UUID; ante incertidumbre recupera operación/informe antes de otro cambio,
  sin reenvío automático ni concluir fallo por ausencia de recibo.

- [x] **T48 — Incorporar rutas protegidas de Informes.**
  Dependencias: T47.
  Resultado observable: propios, recibidos, detalles y nueva redacción usan
  las rutas del plan, contexto de identificadores y página; consultar, recargar
  o volver no crea datos, repite envíos ni expone contenido con sesión incierta.

- [x] **T49 — Integrar gestión y confirmación de aporte.**
  Dependencias: T45, T48.
  Resultado observable: la gestión distingue consulta/aporte, presenta selección
  y confirma habilitación/retirada; refleja revocación y conflictos sin modificar
  otros permisos o ocultar las consecuencias del alcance elegido.

- [x] **T50 — Presentar propios y detalle del autor.**
  Dependencias: T47, T48.
  Resultado observable: el autor encuentra sus borradores/envíos y sus estados
  con paginación y referencias históricas, incluso sin permiso documental,
  sin abrir el historial ajeno o recuperar metadatos actuales no autorizados.

- [x] **T51 — Incorporar editor privado, guardado y envío explícitos.**
  Dependencias: T50.
  Resultado observable: redactar/retomar valida los campos aprobados, guarda
  borrador o envía tras revisar documento/titular/contenido; advierte cambios
  locales sin guardar y no interpreta el texto como HTML o formato ejecutable.

- [x] **T52 — Incorporar retirada y creación de corrección vinculada.**
  Dependencias: T51.
  Resultado observable: el autor retira solo pendientes y puede iniciar otra
  propuesta vinculada autorizada; la interfaz conserva la anterior, sus decisiones
  y la relación entre informes, sin sustituir o retirar automáticamente.

- [x] **T53 — Presentar recibidos y decisiones del titular.**
  Dependencias: T47, T48.
  Resultado observable: el titular consulta lista/detalle enviados, ve contenido,
  autoría, estado y constancias, y acepta/rechaza explícitamente la versión revisada;
  no se presentan borradores ni controles de edición del autor.

- [x] **T54 — Adaptar el cliente y las tarjetas del historial mixto.**
  Dependencias: T43, T48.
  Resultado observable: tipos y parser distinguen fuentes e identidad compuesta;
  tarjetas, fechas y vínculos mantienen el contrato actualizado en conjunto,
  sin agrupar informes por documento ni presentarles analitos de laboratorio.

- [x] **T55 — Enlazar navegación principal, documentos e historial.**
  Dependencias: T49, T52, T53, T54.
  Resultado observable: «Informes» funciona en escritorio/móvil y enlaza los
  contextos del plan; volver conserva recurso/página y los vínculos a fuentes
  mantienen autorización sin concederla por consultar el informe.

- [x] **T56 — Completar presentación y estados recuperables.**
  Dependencias: T49, T50, T51, T52, T53, T54, T55.
  Resultado observable: estados de la spec, foco y mensajes en español siguen
  el dashboard, distinguen error de vacío y permiten recuperar una página
  desaparecida; datos e intentos solo viven en el contexto vigente en memoria.

## 9. Verificación frontend

Fuentes: plan §2, etapas 5–6; spec §§8–9; CA-01–CA-18.

- [x] **T57 — Probar gestión frontend del permiso ampliado.**
  Dependencias: T49, T56.
  Resultado observable: Vitest/Testing Library comprueba selección/confirmación,
  cancelación, permisos separados, versión conjunta, retirada/revocación y
  recuperación sin concesiones implícitas o sobrescrituras de otra pestaña.

- [x] **T58 — Probar edición, guardado y recuperación de envíos.**
  Dependencias: T51, T56.
  Resultado observable: pruebas cubren límites/fechas/párrafos, incompletos,
  pérdida de respuesta inicial sin UUID conocido, guardado/envío inciertos,
  cambios sin guardar y recuperación fallida sin permitir otro cambio inseguro.

- [x] **T59 — Probar decisiones, retirada y correcciones en interfaz.**
  Dependencias: T52, T53, T56.
  Resultado observable: pruebas comprueban confirmaciones, presentación del
  contenido fijado, conflictos entre decisiones, estados definitivos y nuevos
  informes vinculados, sin acciones del participante equivocado.

- [x] **T60 — Probar aislamiento de sesión, ruta y respuestas tardías.**
  Dependencias: T56.
  Resultado observable: Vitest verifica que cuenta/ruta/ciclo de página distintos
  o sesión incierta retiran datos y descartan respuestas anteriores, sin
  almacenamiento médico persistente, fugas entre contextos o escrituras automáticas.

- [x] **T61 — Probar navegación y presentación del historial mixto.**
  Dependencias: T54, T55, T56.
  Resultado observable: pruebas comprueban identidad por tipo/UUID, varias
  entradas del mismo documento, fechas/ausencias, estados/páginas y retorno a
  resultado/informe/fuente sin perder contexto ni repetir escrituras.

## 10. Integración, evidencia y entrega

Fuentes: plan §2, etapa 6; spec §9 y CA-13–CA-18; revisiones previstas en el plan.

- [x] **T62 — Ejecutar los controles pertinentes del proyecto.**
  Dependencias: T06, T07, T38, T40, T44, T57, T58, T59, T60, T61.
  Resultado observable: se registran comandos y resultados reales del README
  para calidad, tipos, build, pruebas y consistencia de migraciones aplicables,
  distinguiendo fallos y controles no ejecutables, sin cambiar versiones/lockfiles.

- [x] **T63 — Comprobar el recorrido real entre participantes.**
  Dependencias: T62.
  Resultado observable: con titular, autor y tercero ficticios, API/navegador
  reales demuestran permiso, borrador, envío, decisiones, retirada y corrección,
  sesión/CSRF y dos pestañas; desarrollo/preview conservan aislamiento y navegación.

- [x] **T64 — Comprobar persistencia y recuperación integrada.**
  Dependencias: T63.
  Resultado observable: reingreso y recreación con volúmenes aislados conservan
  permisos, trabajo y decisiones; recuperar una fuente no revive facultades
  revocadas. La evidencia distingue respuestas inciertas simuladas de ensayos reales.

- [x] **T65 — Comprobar teclado, foco y presentación adaptable.**
  Dependencias: T63.
  Resultado observable: recorridos de desarrollo/preview a 360/1280 px permiten
  leer y operar las pantallas/estados con teclado y foco, sin desbordamiento o
  dependencia exclusiva del color; se declaran las compatibilidades diferidas.

- [x] **T66 — Documentar el funcionamiento implementado de Informes.**
  Dependencias: T62.
  Resultado observable: documentación del módulo explica responsabilidades,
  ciclo, persistencia, API, permisos, procedencia y recuperación implementados,
  con fuentes y límites comprobados, sin presentar capacidades futuras como reales.

- [x] **T67 — Actualizar documentación relacionada y estado de entrega.**
  Dependencias: T66.
  Resultado observable: Compartición, Historial, navegación, contratos, README,
  índices, roadmap y changelog reflejan la integración y sus comandos reales,
  conservando revisión final/cierre pendientes hasta autorización humana.

- [x] **T68 — Registrar evidencia de los dieciocho criterios.**
  Dependencias: T62, T63, T64, T65, T67.
  Resultado observable: cada CA enlaza resultados reproducibles, entornos,
  comandos, fallos, simulaciones y límites de verificación, con datos ficticios
  aislados y sin originales personales, contenido médico real o secretos.

- [x] **T69 — Verificar coherencia documental y alcance del diff.**
  Dependencias: T68.
  Resultado observable: referencias, formato, trazabilidad, estados y diff se
  comprueban contra el alcance aprobado; se conservan cambios ajenos y no se
  atribuye cumplimiento a comprobaciones pendientes o no ejecutadas.

- [x] **T70 — Obtener revisión independiente de la implementación.**
  Dependencias: T69.
  Resultado observable: `technical-reviewer` inspecciona código/pruebas y
  evidencia aportada sin editar ni implementar, y devuelve un informe registrado
  con alcance, hallazgos y límites, distinto de la revisión previa del SDD.

- [x] **T71 — Tratar hallazgos y completar su seguimiento.**
  Dependencias: T70.
  Resultado observable: se corrige dentro del alcance y se repiten controles y
  revisión de lo afectado cuando corresponda, o se registra ausencia de hallazgos;
  no quedan críticos/altos sin resolver ni riesgos importantes aceptados por el agente.

- [x] **T72 — Entregar para revisión final y registrar cierre autorizado.**
  Dependencias: T71.
  Resultado observable: el usuario recibe cambios, evidencia y límites;
  únicamente su revisión final y cierre explícitos permiten completar la tarea.
  Commits, publicación, integración y despliegue mantienen su autorización separada.

## 11. Cobertura prevista de aceptación

| Criterio de la spec | Tareas que lo implementan o verifican |
|---|---|
| CA-01 — Habilitación explícita y contexto vigente. | T01, T02, T08, T09, T10, T13, T15, T28, T29, T33, T39, T45, T49, T57, T63. |
| CA-02 — Retirada/revocación, nueva consulta y usuarios. | T01, T02, T08, T10, T11, T12, T14, T29, T33, T36, T45, T49, T57, T63, T64. |
| CA-03 — Borrador privado, persistente e incompleto. | T03, T04, T16, T19, T20, T25, T26, T27, T30, T34, T36, T46, T47, T50, T51, T58, T63, T64. |
| CA-04 — Validación y permisos efectivos al enviar. | T13, T16, T17, T19, T21, T30, T34, T36, T38, T46, T47, T51, T58, T63. |
| CA-05 — Guardado/envío, contenido fijo y pendientes. | T03, T17, T19, T20, T21, T26, T27, T30, T31, T34, T46, T50, T51, T53, T58, T63. |
| CA-06 — Decisión del titular y retirada del autor. | T08, T17, T22, T23, T24, T30, T31, T35, T38, T39, T52, T53, T59, T63. |
| CA-07 — Aceptación, procedencia y entrada única. | T03, T04, T17, T23, T24, T31, T35, T37, T38, T40, T41, T42, T43, T44, T53, T54, T63. |
| CA-08 — Conservación y consulta propia tras revocar. | T08, T12, T20, T22, T23, T24, T25, T26, T27, T30, T31, T32, T35, T36, T50, T52, T53, T59, T63. |
| CA-09 — Corrección vinculada e independiente. | T03, T18, T19, T21, T27, T30, T35, T41, T44, T51, T52, T53, T54, T59, T61, T63. |
| CA-10 — Inactividad, reactivación y trabajo conservado. | T08, T12, T13, T19, T20, T21, T22, T23, T24, T25, T26, T36, T38, T39, T50, T53, T63, T64. |
| CA-11 — Proyecciones, aislamiento y límites de participación. | T09, T13, T15, T18, T25, T26, T27, T28, T29, T30, T31, T32, T33, T34, T35, T39, T40, T41, T43, T44, T50, T53, T55, T60, T63. |
| CA-12 — Historial mixto, fechas y paginación global. | T41, T42, T43, T44, T54, T55, T61, T63. |
| CA-13 — Repeticiones, conflictos y concurrencia. | T02, T04, T07, T08, T10, T11, T12, T14, T17, T19, T20, T21, T22, T23, T24, T25, T32, T37, T38, T47, T57, T58, T59, T63. |
| CA-14 — Fallos, incertidumbre, persistencia y recuperación. | T04, T05, T06, T14, T17, T19, T20, T21, T22, T23, T24, T25, T28, T32, T37, T40, T47, T56, T58, T59, T62, T63, T64. |
| CA-15 — Fuente inaccesible sin pérdida ni ampliación. | T23, T24, T27, T40, T41, T43, T44, T50, T53, T55, T63, T64. |
| CA-16 — Navegación, estados y recuperación de páginas. | T26, T28, T30, T31, T43, T48, T50, T51, T52, T53, T54, T55, T56, T58, T59, T61, T63. |
| CA-17 — Sesión/CSRF, privacidad y respuestas tardías. | T08, T15, T25, T26, T27, T28, T29, T30, T31, T32, T39, T45, T46, T47, T48, T50, T53, T56, T60, T63. |
| CA-18 — Presentación, evidencia, documentación y revisiones. | T56, T57, T58, T59, T60, T61, T62, T63, T64, T65, T66, T67, T68, T69, T70, T71, T72. |

La matriz es prevista. Todos los resultados se registrarán con evidencia solo
al implementar y verificar, una vez autorizado; preparar tareas no los acredita.

## 12. Estado de preparación — 2026-11-12

El usuario aprobó spec y plan y autorizó exclusivamente este desglose, sin
decisiones nuevas ni código. Preparadas setenta y dos tareas pendientes con
dependencias, resultados observables y cobertura de CA-01–CA-18. No se han
ejecutado pruebas de aplicación ni iniciado implementación.

La [revisión independiente del SDD completo](plan.md#6-revisión-independiente-del-diseño-sdd-completo--2026-11-12)
terminó sin hallazgos confirmados, ampliaciones de alcance o decisiones
indispensables pendientes. El revisor confirmó fidelidad, granularidad y
estructura del desglose; no hubo hallazgos que tratar. Su informe no sustituye
la aprobación humana de estas tareas ni autoriza implementar o cerrar la feature.

Comprobación inicial del principal: siete Markdown UTF-8/LF, 309 enlaces locales
y 53 anclas válidos; 72 tareas sin marcar, cada una con resultado observable,
161 dependencias anteriores sin ciclos y todas representadas en la matriz de
los dieciocho CA. Todas confluyen en T72. Cuerpos aprobados de spec §§1–12 y
plan §§1–2 conservados por SHA-256; `git diff --check` correcto y cambios limitados
a documentación. Estos controles no son pruebas de aplicación ni sustituyen
la revisión técnica independiente.

Comprobación final tras registrar el informe: siete Markdown, 311 enlaces locales
y 55 anclas válidos; se conservan las 72 casillas pendientes, sus 161
dependencias, la cobertura de dieciocho CA y los cuerpos aprobados. Formato y
alcance del diff correctos; únicamente documentación, sin implementación.

## 13. Aprobación e implementación autorizada — 2026-11-12

El usuario indica «feat018 aprobada, marcala e implementala». Quedan aprobadas
las tareas y autorizada la implementación conforme a spec y plan aprobados y a
la revisión independiente del SDD completo ya registrada. La revisión final
y el cierre de la feature siguen pendientes; no se autoriza publicar ni integrar.

## 14. Implementación y controles — 2026-11-12

Implementado en `codex/FEAT-018-aportes-informes`, base `1cb345e`, conservando
los cambios documentales de preparación que ya existían al recibir la aprobación.
Sin dependencias nuevas, cambios de lockfiles, commits, publicación ni integración.

- T01–T15: ampliación de Compartición, migración con aporte deshabilitado,
  bloqueo de cuentas separado de actividad, selección/versionado y eventos
  recuperables. Revocar limpia aporte; volver a compartir no lo restaura.
- T16–T40: `apps.reports`, ciclo completo, permisos por participación, borradores
  privados editables sin consulta, envío inmutable, decisiones/retirada definitivas,
  correcciones y recuperación inicial. PostgreSQL comprueba restricciones,
  rollback, sesión/CSRF reales, identidad/actividad y concurrencia entre conexiones.
- T41–T44: proyección de aceptados y unión SQL global con laboratorios antes de
  contar/paginar; contrato discriminado por tipo/UUID. No se copian aceptados ni
  se incluyen textos completos en tarjetas.
- T45–T61: cliente/controlador/pantallas y navegación, gestión de aporte,
  confirmaciones, edición y recuperación sin reenviar, descarte de respuestas
  tardías y guard compartido de cambios locales. Regresiones actualizadas junto
  con los contratos aprobados.
- T62–T69: controles, navegador real aislado, disponibilidad/persistencia,
  capturas e inspección visual, módulos y evidencia por CA. La revisión técnica
  de implementación y el cierre conservan sus tareas independientes.

### Controles ejecutados

Entorno Compose existente: Django 5.2.18/Python 3.13.18/PostgreSQL 17.11;
frontend con Node/pnpm y versiones fijadas por sus imágenes y lockfiles.
Fecha de usuario 2026-11-12, America/Santiago; los logs técnicos usan UTC.

```sh
docker compose --profile test run --rm tests sh -c 'ruff format apps/reports apps/sharing/services.py && ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q'
docker compose --profile test run --rm tests sh -c 'ruff check apps/reports/tests/test_migrations.py --fix && ruff format apps/reports && ruff check . && ruff format --check . && pytest apps/reports/tests/test_migrations.py -q'
docker compose run --rm frontend sh -c 'pnpm lint && pnpm typecheck && pnpm format:check && pnpm test --maxWorkers 1 && pnpm build'
docker compose run --rm backend python manage.py migrate --noinput
```

Resultado backend: **551/551 pruebas**, 393,57 s; Ruff, formato de 136 archivos,
Django y ausencia de migraciones pendientes de generar correctos. Se amplió
luego la aserción de la prueba de migración para conservar también un laboratorio
previo; repetida, **1/1 correcta**, 2,77 s, con controles estáticos correctos.
La migración se prueba revirtiendo/avanzando exclusivamente en `test_medlink_tests`;
no se revierten migraciones operacionales. Aplicadas las dos migraciones aditivas
al entorno local: ambas OK, sin borrar datos ni habilitar aporte por defecto.

Resultado frontend: **259/259 pruebas**, doce archivos, ejecución secuencial;
lint, tipos, formato y build correctos. Después del ajuste local de limpieza de
selección y separación visual de enlaces, repetidas las tres suites afectadas:
**57/57 correctas**, mismos controles y build correctos. Sin regresiones de
laboratorio al promover su guard a `shared/`.

### Fallos encontrados y tratamiento

Las primeras comprobaciones de formato detectaron imports/líneas sin formatear;
corregidos antes de considerar las suites. La primera regresión backend tuvo
tres expectativas del contrato antiguo (aporte/historial) que se adaptaron junto
con sus consumidores. La suite nueva detectó dos expectativas incorrectas de las
pruebas (título vacío validado antes del permiso y login 204) y un defecto real:
página fuera de rango devolvía `not_found`. Corregido en la view a `invalid_page`
y conservada regresión del caso 999.

La primera suite frontend paralela tuvo seis fallos: hubo esperas agotadas en
pruebas existentes y expectativas nuevas incorrectas. Se repitió secuencialmente,
sin ampliar tiempos: se corrigió el destino de foco esperado (contenedor enfocado),
el mock que reutilizaba el UUID/estado del informe anterior al crear una corrección
y la lista de enlaces disponibles del dashboard. Todas las suites finales pasan.
No se presenta una ejecución fallida como validación ni se atribuyen todos sus
fallos a contención por inferencia.

El primer script de capturas finales intentó iniciar sesión de nuevo al cambiar
de puerto en el mismo host y recibió 409 `already_authenticated`; se corrigió
para reutilizar su sesión válida. No es un fallo del producto ni se duplicaron
escrituras. El ensayo real completo previo y las capturas finales usan cuentas
ficticias y API real. La inspección inicial encontró enlaces contiguos del detalle;
se añadió separación flex/gap y se capturó de nuevo.

### Evidencia integrada y límites

[FEAT-018](../../../docs/evidence/FEAT-018/README.md) contiene comandos reproducibles,
JSON de ensayos y capturas. Entorno `medlink-feat018` separado, red/volúmenes
propios; tres cuentas, documentos ficticios y laboratorio confirmado previo.
Desarrollo 5182 y preview 4182, Chromium 158.0.8127.18 macOS/Playwright temporal
preexistente. Dieciocho mediciones iniciales y doce finales a 360/1280 px sin
horizontal overflow o errores JavaScript; foco, teclado, recarga y Atrás/Adelante.

El conflicto entre retirada y aceptación se provoca con HTTP real desde otra
pestaña. La pérdida de respuesta y recibo ausente se simulan en Vitest; las
carreras usan conexiones PostgreSQL reales en pytest. La indisponibilidad de
original y la inactividad se inducen controladamente con datos ficticios y se
restauran; se conservan informes/operaciones. Huellas idénticas tras recrear
DB/API/desarrollo/preview con volúmenes: documentos, permisos/eventos, informes,
operaciones, laboratorio, perfiles/usuarios y originales. Nuevo ingreso y
navegación posterior comprobados. No se acredita una matriz de Windows,
navegadores estables o teléfonos reales, ni se cierran sus validaciones diferidas.

## 15. Cobertura comprobada de aceptación

Los nombres siguientes corresponden a pruebas ejecutadas, no solo previstas.
Código backend en `apps/reports/tests/test_reports.py`,
`test_migrations.py` y regresiones de Compartición/Historial; frontend en
`ReportsPage.test.tsx`, `SharingPage.test.tsx` e `HistoryPage.test.tsx`.

| CA | Evidencia ejecutada |
|---|---|
| CA-01 | `test_contribution_separate_replay_withdraw_revoke_regrant`, `test_stale_contribution_selection_cannot_expand`; habilitación por selección/foco del ensayo real y prueba React de aporte separado. |
| CA-02 | Prueba anterior, retirada/revocación/nueva consulta, `test_username_withdrawal_keeps_habilitation_and_submission`; ensayos de revocación y nueva habilitación. |
| CA-03 | `test_private_draft_save_after_revocation_and_lost_creation`, listas sin borradores y guardado/reapertura real del autor; persistencia de borrador tras recrear. |
| CA-04 | Catorce variantes de `test_submission_strict_validation_no_partial_persistence`, `test_limits_trim_plain_text_and_sent_immutable`; editor/envío real con párrafos/HTML literal. |
| CA-05 | Guardado/envío separados en React y navegador; pendiente excluido de historial y contenido inmutable en pytest. |
| CA-06 | `test_terminal_decisions_authorization_and_permanence` (aceptar/rechazar/retirar), pruebas React de las tres decisiones y conflicto real de otra pestaña. |
| CA-07 | Aceptación persistida en mismo registro, repetición sin duplicar, `test_accept_rollback_does_not_enter_history` e historial real con dos aceptados. |
| CA-08 | `test_revoked_inactive_author_can_be_resolved_and_source_missing`, `test_withdraw_without_access_and_inactive_owner`; aceptación real después de revocar, autor consulta texto sin original. |
| CA-09 | `test_corrections_independent_same_author_document_and_no_draft_links`, prueba React de creación vinculada y dos correcciones aceptadas por separado en navegador. |
| CA-10 | `test_owner_inactivity_suspends_submit_without_reviving_revoked`, sesión inactiva real y ensayo HTTP de inactividad/restauración sin modificar informes. |
| CA-11 | `test_privilege_never_exposes_reports`, detalles ajenos/ausentes idénticos, listas filtradas antes de contar, borradores ocultos y terceros del ensayo real. |
| CA-12 | `test_mixed_history_global_sql_order_identity_pagination_and_privacy`, regresiones de historial y prueba React de varios informes/documento con colisión de UUID entre tipos; historial real mixto. |
| CA-13 | Carreras PostgreSQL de misma versión, creación repetida y revocación/envío; recuperación/versiones y conflicto real de retirada/aceptación. |
| CA-14 | Rollback en guardado/operación/aceptación; pérdida de respuesta y recibo ausente simulados en React; huellas de persistencia idénticas y reingreso después de recrear. |
| CA-15 | Original ausente conservando detalle/historial en pytest y ensayo HTTP; restauración con bytes idénticos, sin alterar informes/operaciones. |
| CA-16 | Rutas/listas/detalles/contexto/página en URL; página 999 y parámetros inválidos, React de página desaparecida/respuestas tardías, recarga y Atrás/Adelante reales. |
| CA-17 | Login y CSRF reales en pytest/HTTP; comprobación denegada sin token, no-store; pruebas React de cambio de ruta/sesión, almacenamiento web vacío y texto fuera de URL. |
| CA-18 | Controles, capturas medidas e inspeccionadas, foco/teclado, documentación de módulos y límites; revisión técnica/cierre conforme a secciones siguientes y T70–T72. |

Comprobación documental previa a revisión: doce Markdown UTF-8/LF, 384 enlaces
locales con destinos existentes, sintaxis Python de archivos nuevos/modificados
y `git diff --check` correctos. Doce mediciones finales sin desbordamiento o
`pageerror`; inspeccionadas por el principal las capturas de editor 360,
detalle aceptado 360 e historial mixto 1280. T01–T69 verificadas; T70–T72
conservan su estado independiente.


## 16. Revisión independiente de implementación — 2026-11-12

Delegada al rol configurado `technical-reviewer`, con contexto nuevo, base
`1cb345e`, alcance de código, pruebas, scripts y evidencia. Consultó directamente
AGENTS.md, guía, constitución relevante y SDD completo; inspeccionó Git,
implementación nueva y ampliaciones, pruebas, JSON y capturas finales. No ejecutó
suites, builds, instalaciones, migraciones ni servicios; no modificó archivos.
Heredó sandbox/aprobaciones con capacidad de escritura: solo lectura por
comportamiento, sin aislamiento propio de filesystem acreditado.

Resultado inicial: **dos hallazgos medios; ninguno crítico/alto confirmado**.
No detectó decisiones indispensables pendientes ni mejoras opcionales adicionales.
Respaldó por lectura separación de participantes/borradores, permisos sin
privilegios implícitos, conservación tras revocar/inactivar, inmutabilidad,
versiones/operaciones y orden de bloqueos. Contrastó aceptación en mismo registro
y unión/paginación SQL global, sin medir rendimiento ni capacidad productiva.

| ID | Hallazgo confirmado | Tratamiento dentro del alcance aprobado |
|---|---|---|
| R018-01 · Media | Confirmación de aporte permanecía tras cancelar selección/cambiar búsqueda/revocar/paginar; confirmar leía `selected!.version` con selección nula antes del manejo de errores. No acreditó concesión indebida del backend. | Invalidación conjunta con `clearSelection()` y comprobación defensiva de selección/acceso/versión antes de construir el comando. Seis regresiones de cancelación, criterio, modo, nueva búsqueda, revocación y paginación. |
| R018-02 · Media | Primera creación/recuperación mantenía `/informes/nuevo`; recargar no retomaba UUID y otro guardado podía crear otra propuesta. El registro original se conservaba en el listado. | Canonizar ruta propia por UUID al conocer el resultado de creación, también al recuperar, usando reemplazo de navegación. Relectura del detalle al recargar, sin escrituras automáticas; aviso técnico sin contenido médico. Regresiones de creación/recuperación y recarga sobre el mismo ID. |

Además de las regresiones de hallazgos, las tres pruebas nuevas de recuperación
fallida/doble envío/pagehide pasaron **18/18** en la suite de Informes antes de
aplicar las correcciones. Los resultados posteriores y la revisión de seguimiento
se registran a continuación al completarse; no se dan por resueltos solo por editar.

Límites de la revisión: tomó evidencia ejecutada por el principal, sin reproducirla.
No revisó producción ni integraciones futuras, acreditación clínica o matriz de
Windows/otros navegadores/dispositivos. Su informe no concede aprobación SDD,
no cierra FEAT-018 ni garantiza ausencia de otros defectos.


### Controles posteriores a R018-01/R018-02

Tras corregirlos pasó la suite frontend completa: **270/270**, doce archivos,
con lint, tipos, formato y build correctos. La primera corrida focalizada de las
correcciones encontró una aserción que consultaba el campo antes de terminar la
relectura de la ruta canónica; ajustada para esperar el campo, sin ampliar tiempos.

El seguimiento real `--navigation` probó desarrollo y preview: creación por
primer guardado, envío directo y corrección conservan UUID y contenido/estado
al recargar y usar Atrás/Adelante. El recuento crece exactamente en una propuesta
por recorrido. Cancelar selección elimina la confirmación sin excepción ni POST.
Siete comprobaciones registradas y ningún `pageerror` en
[navigation-review.json](../../../docs/evidence/FEAT-018/navigation-review.json).

El ensayo detectó además que el selector de etiqueta exacta no resolvía
«Contenido» en la corrección prellenada: el control estaba dentro de su etiqueta
junto al texto inicial. Se separó etiqueta/control mediante `htmlFor`/`id` y se
conservó una aserción de nombre accesible estable. Los intentos de ensayo
interrumpidos ya habían creado sus propuestas ficticias de guardado/envío;
se conservaron en el entorno aislado, sin borrarlas ni atribuirles resultados
que no completaron. El ensayo final completo añade seis propuestas independientes.
Los controles de sintaxis y tipos detectaron errores intermedios en la edición
y en un atributo de aserción de Testing Library; corregidos antes de verificar.
Las suites afectadas y el build se repiten tras este ajuste de etiqueta; sus
resultados se registran abajo cuando finalicen. El backend no cambió.


Comprobación final del ajuste: **52/52 pruebas** de Informes/Compartición,
lint, tipos, formato y build correctos. Suite completa anterior **270/270**,
backend **551/551** y migración fortalecida **1/1**. No se repiten suites backend
por cambios exclusivamente de coordinación/etiqueta de interfaz. Revisión de
seguimiento de ambos hallazgos solicitada al mismo rol independiente.


### Seguimiento independiente y entrega

El mismo rol configurado `technical-reviewer` inspeccionó nuevamente R018-01,
R018-02 y la etiqueta de contenido, sus regresiones, el script y JSON de
navegación y el registro de controles. Resultado: **ambos hallazgos corregidos
en el alcance revisado; sin nuevas regresiones confirmadas, preguntas
indispensables ni mejoras opcionales adicionales**. Contrastó la invalidación
conjunta y comprobaciones defensivas; URL canónica en creación/recuperación,
relectura por UUID y transferencia exclusiva del aviso técnico; etiqueta
explícita estable con texto prellenado. No hay hallazgos pendientes identificados.

Límites: únicamente lectura de fuentes y evidencia aportada; no ejecutó
comprobaciones, modificó archivos o estados, ni acreditó aislamiento propio
de filesystem. No aprueba ni cierra la feature ni garantiza ausencia de defectos.

**T01–T71 completadas, 71/72. T72 pendiente:** entrega disponible para revisión
final del usuario. FEAT-018 sigue en progreso según el roadmap hasta su cierre
explícito; no se atribuye cierre a la aprobación de tareas ni al informe técnico.
No se crean commits, pull requests, integración, publicación o despliegue.

Control documental final: doce Markdown UTF-8/LF, 386 destinos locales y
58 anclas válidos, sintaxis Python y diff correctos; 71 casillas realizadas
y únicamente T72 pendiente. Entorno aislado detenido con volúmenes conservados.

## 17. Revisión final y cierre aprobados — 2026-11-12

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

Control de cierre: doce Markdown UTF-8/LF, 386 destinos locales y 58 anclas
válidos, 72 casillas realizadas y ninguna pendiente; sintaxis Python/JSON y
`git diff --check` correctos. Sin cambios de dependencias o lockfiles.
