# FEAT-015 — Tareas de visibilidad del resumen de salud

Estado del documento: Aprobado; 42/42 tareas completadas, revisión final y cierre aprobados por el usuario el 2026-11-12.
Fecha de preparación: 2026-11-11.
Última actualización: 2026-11-12.
Fuentes exclusivas del desglose: [spec.md](spec.md) y [plan.md](plan.md),
aprobados por el usuario el 2026-11-11.
Aprobación de las tareas: Usuario, 2026-11-11.
Autorización actual: Implementar la feature, usuario, 2026-11-11.

## 1. Condiciones de ejecución

El desglose y la implementación fueron aprobados el 2026-11-11, después de la
revisión independiente del SDD completo. El estado marcado se acredita en la
evidencia de las secciones 12 y siguientes; la revisión final humana y el cierre
quedaron aprobados el 2026-11-12, con registro en la sección 15.

Cada tarea deriva de las reglas y del enfoque de las fuentes aprobadas, con
dependencias anteriores. No introduce datos, permisos, contratos o herramientas
adicionales. Si falta una decisión necesaria, se detiene el trabajo afectado y
se consulta al usuario; no se completa esa decisión desde este documento.

## 2. Persistencia y API

Fuentes: plan §2, etapas 1 y 2; spec §4–§7.

- [x] **T01 — Incorporar el modelo de preferencias de salud.**
  Dependencias: ninguna.
  Resultado observable: `HealthSummaryVisibility` en `apps.health` relaciona
  de forma única y protegida al titular con cinco booleanos y metadatos de
  revisión conjunta: versión, operación, digest y fecha técnica; queda separado
  de los modelos del perfil, las respuestas y el recorrido del cuestionario.

- [x] **T02 — Preparar la migración aditiva.**
  Dependencias: T01.
  Resultado observable: una nueva migración crea la tabla de preferencias sin
  reconstruir perfiles, reescribir migraciones previas ni modificar antecedentes,
  revisiones o marcas existentes. Su conservación se comprueba en T09.

- [x] **T03 — Implementar la lectura de preferencias efectivas.**
  Dependencias: T01.
  Resultado observable: una cuenta sin registro obtiene los cinco controles
  visibles, versión cero y metadatos ausentes sin crear filas; una cuenta con
  registro obtiene su selección y revisión guardadas. La respuesta distingue
  estado inicial de registro persistido y conserva una elección expresa de ocultar.

- [x] **T04 — Validar el comando de configuración.**
  Dependencias: T01.
  Resultado observable: validación estricta admite la envoltura `version`,
  `operation_id`, `data` y exige los cinco valores booleanos; rechaza ausencias,
  tipos incorrectos y campos adicionales, incluidos identificadores de titular,
  sin convertir entradas de otros tipos en decisiones de visibilidad.

- [x] **T05 — Guardar el conjunto y detectar versiones obsoletas.**
  Dependencias: T02, T03, T04.
  Resultado observable: el servicio de salud bloquea primero la cuenta dentro
  de una transacción, también al inicializar; confirma juntos selección y
  revisión. Una versión obsoleta produce conflicto sin sobrescribir y un fallo
  revierte el conjunto, sin cambiar respuestas ni recorrido del perfil.

- [x] **T06 — Incorporar repetición y recuperación por operación.**
  Dependencias: T05.
  Resultado observable: repetir la última operación con el mismo contenido y
  versión original devuelve lo persistido sin repetir efectos. La reutilización
  incompatible produce conflicto; la lectura permite comparar operación y
  versión para recuperar una respuesta perdida, sin guardar de nuevo.

- [x] **T07 — Construir la proyección coherente de vista previa.**
  Dependencias: T03, T05.
  Resultado observable: perfiles coordina una lectura bajo el mismo bloqueo
  de cuenta antes de consultar preferencias, salud y `StepRevision`. Devuelve
  solo secciones visibles con estados, textos o grupo, procedencia y actualización;
  medicamentos y terapias usan la revisión existente de `treatments`. No incluye
  snapshot privado, datos personales, identificadores de entradas, operaciones,
  revisiones internas ni metadatos de preferencias, sin ciclos entre módulos.

- [x] **T08 — Exponer los recursos propios de configuración y vista previa.**
  Dependencias: T04, T06, T07.
  Resultado observable: `apps.profiles` ofrece GET y POST en
  `/api/profile/visibility/` y GET en `/api/profile/visibility/preview/`, con
  identidad de la sesión, `PrivateProfileView`, CSRF en escritura, `no-store`,
  errores vigentes y conflicto 409. La API privada del perfil conserva su snapshot
  y no permite seleccionar otra cuenta ni habilita búsqueda o consulta ajena.

## 3. Verificación del backend

Fuentes: plan §2, etapa 4; spec CA-02–CA-10.

- [x] **T09 — Comprobar migración, valores iniciales y lecturas sin efectos.**
  Dependencias: T02, T03, T08.
  Resultado observable: pruebas con PostgreSQL aislado verifican aplicación
  desde datos anteriores e inicialización desde cero; comparan perfiles, salud,
  revisiones y marcas antes/después. Configuración y vista previa no crean filas
  durante consultas y muestran los valores iniciales en cuentas nuevas y existentes.

- [x] **T10 — Probar atomicidad, repetición y concurrencia de preferencias.**
  Dependencias: T06, T08.
  Resultado observable: pruebas PostgreSQL cubren primer guardado concurrente,
  rollback, versiones obsoletas, repetición idéntica e incompatible y lectura
  para recuperar una respuesta perdida. No hay conjuntos parciales, duplicación
  de efectos ni sobrescritura silenciosa entre dos comandos concurrentes.

- [x] **T11 — Probar el contenido y la omisión en la proyección.**
  Dependencias: T07, T08.
  Resultado observable: pruebas comprueban todas visibles, todas ocultas y
  combinaciones independientes, con listas completas y estados negativos,
  desconocidos y sin responder. Verifican valores, orden y metadatos permitidos,
  y la ausencia efectiva de contenido, cantidades o metadatos de secciones
  ocultas y de todos los campos privados excluidos por el plan.

- [x] **T12 — Probar la coherencia ante guardados concurrentes de salud.**
  Dependencias: T07, T10.
  Resultado observable: pruebas transaccionales en PostgreSQL enfrentan la
  lectura de vista previa con cambios de preferencias y con guardados actuales
  de salud; el bloqueo de cuenta impide mezclar selección, contenido o metadatos
  de guardados distintos, también para medicamentos y terapias.

- [x] **T13 — Probar sesión, CSRF y aislamiento en los tres recursos.**
  Dependencias: T08.
  Resultado observable: pruebas con sesión y CSRF reales comprueban anonimato,
  dos cuentas, personal y solicitudes manipuladas; nadie lee o modifica
  preferencias o vista previa ajenas. Se verifican `no-store`, errores del
  contrato y ausencia de cambios o entrega de datos no autorizados.

- [x] **T14 — Probar independencia entre preferencias y antecedentes.**
  Dependencias: T08, T11.
  Resultado observable: pruebas comparan datos antes/después: guardar
  preferencias no cambia salud, revisiones de datos, avance, ofrecimiento,
  documentos, extracciones o confirmados. Editar salud conserva la selección,
  incluida la primera respuesta de una sección visible vacía y otra oculta;
  medicamentos y terapias mantienen preferencias independientes.

## 4. Cliente y coordinación en React

Fuentes: plan §2, etapa 3; spec §5–§7.

- [x] **T15 — Incorporar cliente y tipos de configuración y proyección.**
  Dependencias: T08.
  Resultado observable: el cliente utiliza HTTP existente para los tres
  recursos, interpreta y valida sus respuestas y distingue error de lectura,
  respuesta inválida, guardado confirmado y conflicto, con tipos propios sin
  convertir la proyección en un snapshot editable del perfil.

- [x] **T16 — Registrar las rutas protegidas de visibilidad.**
  Dependencias: T15.
  Resultado observable: `App` reconoce `/perfil/visibilidad` y
  `/perfil/visibilidad/vista-previa` con control de sesión, enlaces directos,
  recarga y Atrás/Adelante; las rutas quedan separadas del editor y cuestionario,
  sin añadir pasos ni cambiar `profileMode` para sus consumidores actuales.

- [x] **T17 — Coordinar las lecturas y su ámbito de cuenta y ubicación.**
  Dependencias: T15, T16.
  Resultado observable: un coordinador junto a `useAccess` consulta configuración
  o proyección solo en las rutas correspondientes, asocia resultados a cuenta,
  ubicación y generación, y reconsulta al volver o recuperar sesión; un error
  ofrece recuperación sin representar el estado como vacío o todo oculto.

- [x] **T18 — Mantener el borrador de selección separado de lo guardado.**
  Dependencias: T17.
  Resultado observable: los cinco controles modifican solo un borrador en
  memoria con su versión base; cancelar conserva lo persistido. El borrador no
  se guarda al consultar ni alimenta la proyección; se distingue de la selección
  confirmada y de la revisión de datos médicos.

- [x] **T19 — Coordinar guardado, incertidumbre y conflictos.**
  Dependencias: T18.
  Resultado observable: el coordinador usa `privateWrite` para enviar el
  conjunto y reconciliar por lectura de versión/operación. Confirma solo lo
  comprobado, conserva el bloqueo si tampoco puede consultar y ofrece recuperación
  explícita ante conflicto, sin doble envío, reintento automático ni ejecución
  de destinos asociados a un intento obsoleto.

- [x] **T20 — Integrar retirada de datos y limpieza de borradores.**
  Dependencias: T17, T18, T19.
  Resultado observable: sesión incierta retira el contenido; cierre, cambio
  de cuenta o abandono del documento limpian lo correspondiente según los
  patrones actuales. Respuestas tardías no repueblan otra cuenta o ubicación y
  no se persiste contenido de salud en URL o almacenamiento web.

- [x] **T21 — Coordinar salidas y bloqueo de navegación.**
  Dependencias: T18, T19, T20.
  Resultado observable: salir con cambios mediante la aplicación ofrece
  guardar, descartar o seguir editando. La navegación ofrecida y el cierre de
  sesión de ambas vistas respetan el bloqueo de escritura/reconciliación;
  consultar para recuperar no reenvía comandos ni ejecuta destinos antiguos.

## 5. Presentación e integración con Mi perfil

Fuentes: plan §2, etapa 3; spec §4–§7.

- [x] **T22 — Componer la configuración de las cinco secciones.**
  Dependencias: T18, T19, T21.
  Resultado observable: la vista presenta controles con nombre y estado,
  selección inicial o guardada y acciones de guardar/cancelar. Explica que la
  visibilidad se destina a cuentas con sesión, que todas las secciones comienzan
  visibles y que la consulta ajena aún no está disponible, sin atribuir
  consentimiento previo ni alterar el cuestionario.

- [x] **T23 — Componer la vista previa desde la proyección del servidor.**
  Dependencias: T17, T20, T21.
  Resultado observable: la vista identificada como previa muestra solamente
  la respuesta de su recurso, con todas las entradas legibles, estados,
  procedencia y fechas disponibles. Omite secciones ocultas; todas ocultas
  comunica falta de información visible sin negar antecedentes. No usa borradores,
  snapshot propio ni datos personales para reconstruir salud oculta.

- [x] **T24 — Conectar accesos y retornos de Mi perfil.**
  Dependencias: T16, T21, T22, T23.
  Resultado observable: Mi perfil permite acceder a configuración y vista
  previa y regresar, con destinos de navegación coordinados. `useProfile`,
  editores, cuestionario y dashboard conservan sus consumidores y datos propios,
  también para secciones ocultas en la proyección.

- [x] **T25 — Integrar presentación adaptable y controles accesibles.**
  Dependencias: T22, T23, T24.
  Resultado observable: las dos vistas usan estilos y recursos existentes,
  etiquetas, foco y mensajes en español; carga, error, cambios pendientes,
  guardado, incertidumbre y ausencia visible se distinguen. Textos largos y
  listas completas permiten lectura y uso por teclado a 360 y 1280 px,
  sin dependencias nuevas.

## 6. Verificación del frontend

Fuentes: plan §2, etapa 4; spec CA-01–CA-11.

- [x] **T26 — Probar cliente, rutas y separación de las fuentes.**
  Dependencias: T15, T16, T17, T24.
  Resultado observable: Vitest/Testing Library comprueban respuestas válidas
  e inválidas, navegación y control de sesión, entrada directa y recarga,
  cuentas sin respuestas y los cuatro estados del cuestionario. La vista previa
  consulta su recurso y no obtiene su contenido del borrador o snapshot del perfil.

- [x] **T27 — Probar edición, salidas, guardado y recuperación.**
  Dependencias: T18, T19, T21, T22.
  Resultado observable: pruebas cubren independencia de controles,
  guardar/cancelar, guardar/descartar/seguir editando al salir, doble envío,
  conflicto, respuesta perdida, lectura de recuperación fallida y error CSRF;
  se conserva el bloqueo necesario sin escrituras automáticas ni destinos tardíos.

- [x] **T28 — Probar sesión, borradores y respuestas fuera de orden.**
  Dependencias: T20, T21, T23.
  Resultado observable: pruebas verifican retirada de contenido durante
  revalidación, cierre, cambio de cuenta, abandono del documento y cambio de
  ubicación; respuestas obsoletas no restauran datos ni decisiones. La recuperación
  no mezcla cuentas ni transforma errores de lectura en ausencia de datos.

- [x] **T29 — Probar estados, listas completas y semántica de las vistas.**
  Dependencias: T22, T23, T25.
  Resultado observable: pruebas verifican estados negativos, desconocidos y
  sin responder, grupo sanguíneo, todas las entradas, fechas y procedencia;
  oculto no equivale a negativo y los controles tienen nombres y estados
  accesibles. La comprobación de navegador y teclado real se distingue en T36.

## 7. Controles y recorridos integrados

Fuentes: plan §2, etapa 4; spec CA-01–CA-12.

- [x] **T30 — Ejecutar controles backend y de migraciones.**
  Dependencias: T09, T10, T11, T12, T13, T14.
  Resultado observable: los comandos vigentes del README para análisis,
  formato, Django, pruebas y migraciones quedan ejecutados con resultados y
  límites, incluidas regresiones pertinentes de acceso, perfil, salud y
  separación del historial/documentos. Se conservan versiones y lockfiles.

- [x] **T31 — Ejecutar controles frontend y build.**
  Dependencias: T26, T27, T28, T29.
  Resultado observable: análisis, formato, tipos, pruebas y build vigentes
  quedan ejecutados con sus resultados, incluidas regresiones de acceso,
  navegación, perfil y dashboard, sin cambios de dependencias ni herramientas.

- [x] **T32 — Recorrer configuración y vista previa con API real.**
  Dependencias: T30, T31.
  Resultado observable: cuentas ficticias nuevas y existentes recorren las
  dos vistas en desarrollo/preview, desde Mi perfil y mediante entrada directa,
  con cuestionario pendiente, en curso, omitido o completado. Configuración y
  proyección guardadas se corresponden tras recarga y nuevo ingreso, con todas
  visibles, todas ocultas y selecciones independientes.

- [x] **T33 — Contrastar ediciones posteriores de salud y visibilidad.**
  Dependencias: T32.
  Resultado observable: primera respuesta, alta, corrección, retiro y cambio
  de estado conservan la preferencia y se reflejan al consultar de nuevo.
  Se comprueba una sección visible vacía, una oculta y medicamentos/terapias
  independientes; el titular sigue viendo sus datos en Mi perfil y dashboard.

- [x] **T34 — Comprobar dos pestañas, fallos y recuperación.**
  Dependencias: T32, T33.
  Resultado observable: dos vistas de configuración producen conflicto
  sin sobrescritura silenciosa; fallos controlados contrastan lo mostrado con
  lo persistido y permiten recuperar sin éxito ficticio ni reenvíos. Se registra
  qué fallos y recorridos fueron reales y cuáles se simularon.

- [x] **T35 — Contrastar aislamiento y ausencia de efectos ajenos.**
  Dependencias: T32, T34.
  Resultado observable: con dos cuentas se comprueban recursos propios y
  solicitudes manipuladas, ausencia de campos excluidos en la proyección y
  comparación de datos antes/después. Consultar o guardar preferencias conserva
  respuestas, revisiones y marcas del cuestionario, documentos, extracciones y
  confirmados; no se habilita búsqueda ni consulta de otra cuenta.

- [x] **T36 — Revisar diseño adaptable y teclado en navegador.**
  Dependencias: T25, T32.
  Resultado observable: configuración y vista previa se revisan en
  desarrollo/preview a 360 y 1280 px, con listas máximas, textos largos, estados
  y errores; foco, controles y lectura son utilizables sin desbordamiento. Se
  registra evidencia y se mantienen explícitos los entornos diferidos.

## 8. Documentación, evidencia y revisión final

Fuentes: plan §2, etapa 4; spec CA-12.

- [x] **T37 — Documentar funcionamiento e integración de visibilidad.**
  Dependencias: T33, T34, T35, T36.
  Resultado observable: documentación del perfil, dashboard y navegación
  explica lo implementado: persistencia inicial, API, rutas, proyección,
  recuperación, permisos y separación del cuestionario, con límites y consulta
  ajena todavía pendiente.

- [x] **T38 — Actualizar índices y estado del proyecto.**
  Dependencias: T37.
  Resultado observable: README, índice documental, roadmap y changelog enlazan
  las fuentes y reflejan implementación disponible y pendientes reales, sin
  confundir autorización inicial, entrega, aceptación final y cierre.

- [x] **T39 — Registrar evidencia por criterio de aceptación.**
  Dependencias: T30, T31, T32, T33, T34, T35, T36, T38.
  Resultado observable: este documento relaciona CA-01–CA-12 con comandos,
  resultados, comprobaciones y limitaciones efectivamente obtenidos; distingue
  pruebas automatizadas, recorridos reales y simulaciones con datos ficticios.

- [x] **T40 — Obtener revisión independiente del código y evidencia.**
  Dependencias: T39.
  Resultado observable: `technical-reviewer` contrasta implementación, pruebas
  y resultados con el SDD aprobado y devuelve un informe sin editar ni implementar;
  alcance, hallazgos y límites quedan registrados en estas tareas.

- [x] **T41 — Tratar hallazgos y comprobar correcciones.**
  Dependencias: T40.
  Resultado observable: cada hallazgo tiene tratamiento documentado; las
  correcciones dentro del alcance se verifican y reciben seguimiento cuando
  corresponde. No quedan críticos o altos sin resolver; decisiones importantes
  o aceptación de riesgos se consultan al usuario. Sin hallazgos se registra
  ese resultado, sin inventar correcciones.

- [x] **T42 — Entregar para revisión final del usuario.**
  Dependencias: T41.
  Resultado observable: se presenta funcionamiento, evidencia y límites
  para revisión final; el cierre y los estados como completados se registran
  únicamente después de la aprobación expresa del usuario, separada de la
  autorización inicial para implementar.

## 9. Cobertura prevista de aceptación

| Criterio de la spec | Tareas que lo implementan o verifican |
|---|---|
| CA-01 — Accesos, navegación y estados del cuestionario. | T16, T17, T24, T26, T32. |
| CA-02 — Cinco controles y secciones independientes. | T01, T04, T11, T18, T22, T27, T32. |
| CA-03 — Visibilidad inicial y conservación de elecciones. | T02, T03, T09, T14, T22, T32, T33. |
| CA-04 — Guardado conjunto, cancelación y salida explícita. | T05, T10, T18, T19, T21, T27, T34. |
| CA-05 — Vista previa guardada y omisión en backend. | T07, T08, T11, T12, T15, T23, T26, T35. |
| CA-06 — Contenido, estados, procedencia y campos excluidos. | T07, T11, T23, T25, T29, T35, T36. |
| CA-07 — Datos actuales sin restablecer visibilidad. | T03, T12, T14, T17, T33. |
| CA-08 — Persistencia, atomicidad, conflictos y recuperación. | T05, T06, T09, T10, T19, T21, T27, T32, T34. |
| CA-09 — Autorización, sesión, CSRF y respuestas tardías. | T08, T13, T17, T20, T21, T28, T35. |
| CA-10 — Independencia de recursos y vistas propias. | T01, T05, T08, T14, T24, T33, T35. |
| CA-11 — Estados, presentación, teclado y adaptación. | T17, T19, T21, T22, T23, T25, T27, T29, T36. |
| CA-12 — Evidencia, documentación y revisiones. | T30, T31, T32, T33, T34, T35, T36, T37, T38, T39, T40, T41, T42. |

La tabla conserva la cobertura prevista de preparación; los resultados ejecutados
y sus límites se relacionan por criterio en la sección 12.

## 10. Estado de preparación

El usuario aprobó spec y plan y autorizó únicamente este desglose el 2026-11-11.
Se preparan 42 tareas pendientes sin decisiones nuevas identificadas. La
[revisión independiente del SDD completo](plan.md#6-revisión-del-diseño-sdd-completo--2026-11-11)
terminó sin hallazgos demostrables, bloqueos ni decisiones humanas indispensables.
No sustituye la aprobación humana de las tareas ni autoriza a implementar.
La revisión de código y la aprobación final son hitos futuros, incluidos en T40–T42.

Comprobación documental del principal del 2026-11-11: siete Markdown UTF-8/LF
sin espacios finales, 259 enlaces locales y 51 anclas válidos. Las 42 tareas
permanecen sin marcar, con resultado observable; 98 dependencias anteriores sin
ciclos y todas confluyendo en T42. Matriz con los doce criterios y todas las
tareas referenciadas; cuerpos aprobados de la spec y hoja de ruta del plan
conservados. `git diff --check` correcto, sin cambios de `src/` frente a `05758fd`.
No se ejecutaron controles de aplicación por esta preparación documental.

## 11. Aprobación y autorización de implementación — 2026-11-11

El usuario indica «feat015 aprobada, marcala e implementala»: aprueba las tareas
y autoriza implementar el alcance de spec, plan y tareas, después de la revisión
independiente del SDD completo sin hallazgos. Se inicia la implementación;
esta autorización no representa revisión final ni cierre de la feature.

## 12. Implementación y evidencia — 2026-11-11

Implementación autorizada en esta conversación y disponible en la rama
`codex/FEAT-015-visibilidad-resumen-salud`, sobre `main` (`05758fd`). Se conservaron
los cambios documentales previos. No se solicitaron commits, integración ni despliegue.
Las decisiones aprobadas de spec y plan permanecen sin cambios.

### Persistencia, API y coordinación

- `HealthSummaryVisibility` en salud, migración aditiva `0004`, cinco booleanos y
  revisión conjunta. Sin fila: cinco visibles, versión cero, metadatos nulos;
  GET no crea filas. Escritura transaccional bajo bloqueo de cuenta, repetición
  idéntica y conflicto 409. La revisión de visibilidad no escribe perfil ni salud.
- GET/POST `/api/profile/visibility/` y GET
  `/api/profile/visibility/preview/`: sesión propia, CSRF, `no-store`, validación
  estricta y sin selector de cuenta. La proyección explícita omite por completo
  secciones ocultas y campos privados; las listas incluyen todas sus entradas.
  La lectura de preferencias, datos y revisiones comparte bloqueo de cuenta con
  escrituras actuales; tratamientos aporta la misma fecha a medicamentos y terapias.
- Rutas protegidas `/perfil/visibilidad` y `/perfil/visibilidad/vista-previa`,
  accesos desde Mi perfil y retornos coordinados. Borrador en memoria separado
  de la proyección guardada, cinco controles nativos, cancelar y salida con
  guardar/descartar/seguir editando. `useVisibility` junto a `useAccess` utiliza
  `privateWrite`, reconciliación por lectura y bloqueo si el resultado sigue
  incierto. Cuenta, ubicación, sesión y generación descartan resultados tardíos;
  `pagehide` retira borradores. No se añaden dependencias ni se cambian lockfiles.

### Comandos y resultados ejecutados por el principal

Entorno existente Docker Compose, Python 3.13.18, Django 5.2.18, PostgreSQL 17.11,
Node 24.22.1 y pnpm 12.15.0; no se modificaron versiones ni configuración global.
Los comandos se ejecutaron desde la raíz con los servicios y redes existentes.

| Comando | Resultado observado |
|---|---|
| `docker compose run --rm backend python manage.py makemigrations health` | Generó únicamente `0004_healthsummaryvisibility.py`. |
| `docker compose run --rm backend python manage.py migrate --noinput` | Aplicó únicamente health.0004 al desarrollo ficticio. |
| `docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && pytest -q && python manage.py makemigrations --check --dry-run'` | Ruff correcto, 105 archivos formateados; Django sin incidencias; **362 pruebas correctas**, 176,89 s; sin cambios de migraciones. Incluye **88 nuevas** de visibilidad. |
| `docker compose exec frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'` | Lint, formato y tipos correctos; ejecución concurrente tuvo 2 tiempos de espera del dashboard entre 195 pruebas; build no alcanzado en ese comando. |
| `docker compose exec frontend sh -c 'pnpm exec vitest run --maxWorkers 1 --reporter=dot && pnpm build'` | **195 pruebas correctas**, 24,21 s, incluidas **23 nuevas**; build correcto. No se ampliaron tiempos de espera ni se cambiaron pruebas anteriores. |
| `docker compose run --rm backend python manage.py migrate --check` | Sin migraciones pendientes. |
| `git diff --check` y comparación de lockfiles | Correctos, sin cambios en lockfiles. |
| `docker compose run --rm -p 127.0.0.1:4176:4175 frontend sh -c 'pnpm build && pnpm preview --host 0.0.0.0 --port 4175 --strictPort'` | Build y preview reales disponibles en localhost:4176. El primer intento en 4175 encontró puerto ocupado; se conservó el servicio ajeno. |

Se corrigió inicialmente un fallo de formato Python y nombres accesibles
concatenados en los controles. Las 88 pruebas backend y las 23 nuevas frontend
pasaron antes de las suites completas. La ejecución frontend con varios workers
coincidió con otros controles y agotó dos esperas del dashboard. Su causa no se
determinó; no se atribuye a la carga ni a una regresión sin evidencia adicional.
La repetición completa con un worker pasó sin cambiar implementación ni pruebas
de ese dashboard.

Se contrastó el patrón existente con documentación oficial de Django 5.2:
[transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/) y
[bloqueo de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update).
La prueba de concurrencia usa PostgreSQL y conexiones independientes; no SQLite.

### Cobertura obtenida por criterio

| Criterio | Evidencia y alcance |
|---|---|
| CA-01 | Vitest: rutas directas, visitante y accesos desde Mi perfil en cuatro estados. Navegador con API real: ambas vistas en cuatro cuentas ficticias; entrada directa y retornos en desarrollo/preview. |
| CA-02 | 32 combinaciones en pytest; booleanos estrictos por cinco campos; separación medicamentos/terapias en pruebas y API real. |
| CA-03 | Pytest: cuentas sin fila nuevas/existentes, cuatro estados, lectura sin efectos y migración desde salud anterior. HTTP y navegador: valores iniciales, elección guardada, recarga y nuevo ingreso. |
| CA-04 | Vitest: borrador, cancelación, las tres salidas y guardado antes de continuar. Navegador: cambio por Espacio y confirmación de salida antes de guardar; GET conservó el snapshot privado. |
| CA-05 | Pytest contrasta exactamente las secciones permitidas en las 32 combinaciones, sin IDs ni metadatos privados; navegador y HTTP: todas ocultas y mensaje específico. Preview consume solo su recurso. |
| CA-06 | Pytest y Vitest: estados negativos/desconocidos/sin responder, sangre, orden y metadatos. Navegador: veinte entradas largas y procedencia/fecha técnica; 21 elementos contando una terapia. |
| CA-07 | HTTP real: primera respuesta visible, alta/corrección, retiro/cambio de estado y edición oculta conservan preferencias. Medicamentos visibles y terapias ocultas; contenido privado presente, proyección filtrada. |
| CA-08 | Pytest: rollback, repetición y conflicto, dos primeros guardados concurrentes. HTTP: dos sesiones y reingreso. Navegador: dos pestañas, conflicto visible y recuperación sin sobrescritura. Respuesta perdida y recuperación fallida se simulan en Vitest. |
| CA-09 | Pytest/API real: sesiones, CSRF, segunda cuenta/personal e identificadores manipulados, rutas inexistentes y `no-store`. Vitest: cuenta distinta, resultado tardío, `pagehide`, incertidumbre y guardado abandonado; navegador: cierre y nuevo ingreso. |
| CA-10 | Pytest compara perfil, revisiones, documentos, intentos, borradores, estado y confirmados antes/después. Navegador: alergia/terapia ocultas siguen visibles en dashboard y Mi perfil, ausentes en preview. No hay búsqueda ni consulta ajena. |
| CA-11 | Vitest: carga, error, vacío, conflictos, fallos CSRF y bloqueo. Navegador: foco, Tab entre controles, Espacio y lectura de listas, anchos 360/1280 sin desbordamiento en desarrollo/preview. Errores de transporte se simularon en pruebas, no se interrumpieron servicios reales. |
| CA-12 | Datos exclusivamente ficticios, evidencia y documentación actualizadas. Revisión independiente de implementación solicitada después de controles; revisión final humana pendiente. |

Recorridos, capturas y resultados compactos: [evidencia de FEAT-015](../../../docs/evidence/FEAT-015/README.md).
Los scripts temporales de preparación/HTTP usaron únicamente cuentas ficticias
con dominio `example.test`; los artefactos no incluyen cookies, tokens ni datos
reales. No se enviaron documentos a terceros ni se borraron recursos existentes.
Windows y matriz real de navegadores/teléfonos conservan el diferimiento vigente.
Esta evidencia no acredita despliegue, acceso entre cuentas ni validación clínica.

Comprobaciones documentales finales del principal: once Markdown modificados o
nuevos en UTF-8/LF, 310 enlaces locales/anclas válidos y `git diff --check`
correcto. `docker compose config --quiet`, lint, formato y tipos frontend
repetidos correctos. Lockfiles conservados. Capturas JPEG verificadas sin
modificar: 360 px y 1280 px de ancho, incluidas listas completas en página larga.

## 13. Revisión técnica independiente de implementación — 2026-11-11

Se seleccionó una revisión nueva con el agente configurado `technical-reviewer`,
con encargo limitado a inspección y sin heredar el razonamiento del implementador.
Comparó archivos modificados y nuevos frente a `main` (`05758fd`), incluido el
SDD aprobado, constitución, implementación, pruebas, dependencias relevantes,
documentación y evidencia; conservó la distinción respecto de documentos previos.

Resultado: **sin hallazgos demostrables ni bloqueos técnicos identificados**.
No requirió correcciones, decisiones humanas adicionales indispensables ni más
evidencia para emitir el informe. Confirmó:

- Preferencias separadas, migración aditiva y lectura inicial sin escrituras.
- Transacción y bloqueo de cuenta, versión conjunta y repetición por operación.
- Proyección explícita en backend sin secciones ocultas ni campos privados,
  listas completas y fecha conjunta para medicamentos/terapias.
- Sesión, CSRF y `no-store`, sin selección de otro titular.
- Borrador separado, reconciliación por lectura, bloqueo ante incertidumbre y
  descarte de respuestas/destinos obsoletos; vistas privadas conservadas.

El informe deja **sin determinar la causa de los dos tiempos de espera del
dashboard** en la ejecución concurrente. La repetición completa con un worker
correcta no demuestra por sí sola una causa ambiental ni una regresión. Como
mejora opcional, si reaparecen, registrar y contrastar condiciones antes de
modificar tiempos de espera. No lo consideró un bloqueo técnico demostrado.
Tratamiento: se conserva el fallo y la repetición, se aclara la incertidumbre
en la evidencia y no se cambian pruebas anteriores ni sus tiempos de espera.

El revisor leyó las pruebas de validación, combinaciones, estados, metadatos,
conservación de recursos, migración, rollback y concurrencia, así como las de
rutas, borradores, recuperación, sesión, respuestas tardías y contratos React.
Usó los resultados de ejecución del principal; no ejecutó suites, builds,
migraciones ni servicios y no modificó archivos. Inspeccionó evidencia y capturas,
pero no repitió los recorridos ni mediciones de navegador/teclado. Los permisos
fueron heredados, sin sandbox independiente de filesystem de solo lectura.

No hay hallazgos que deban corregirse ni seguimiento técnico requerido. La
revisión no garantiza ausencia de defectos y no aprueba ni cierra FEAT-015.
T40 y T41 completadas; T42 se mantiene pendiente de entrega/revisión final del
usuario, conservando el estado de implementación disponible.

## 14. Autorización de commits y publicación — 2026-11-12

El usuario solicita «vamos a hacer los commit. a github»: autoriza crear commits
locales de FEAT-015 y publicar su rama de trabajo en GitHub. Se separan
implementación/pruebas de documentación/evidencia con Conventional Commits.
Esta solicitud no registra aprobación final ni cierre de la feature ni autoriza
la integración en `main` o el despliegue. Se conserva la evidencia y la revisión
técnica sin hallazgos ya registradas; no hay cambios de comportamiento nuevos.

Commit de implementación y pruebas creado: `9b81f91`
(`feat(profile): configurar visibilidad y vista previa del resumen de salud`).
Comprobados el diff preparado, ausencia de cambios pendientes en `src/`, once
Markdown con 310 enlaces/anclas válidos y lockfiles conservados. Esta etapa
no repite suites: código y pruebas conservan los resultados de la sección 12.

## 15. Revisión final y cierre — 2026-11-12

El usuario solicita «cierra feat015» después de recibir el estado de la
implementación, las verificaciones registradas y el pendiente de revisión final.
Se registra su aprobación final y el cierre de FEAT-015: **42/42 tareas
completadas**, incluida T42. Se conservan la cobertura CA-01–CA-12 de la sección
12 y la revisión técnica independiente sin hallazgos de la sección 13.

La implementación ya está integrada en `main` mediante el
[PR #13](https://github.com/Seyth382/MEDLINK/pull/13), commit `cf2733c`,
comprobado en el historial local de Git. Esta constatación actualiza el estado
de integración y no modifica el alcance de las autorizaciones anteriores.

El cierre actualiza documentación, tareas e índices, sin cambios de código ni
dependencias. Se comprueban coherencia documental, enlaces y formato; no se
repiten suites de aplicación. Permanecen los resultados y límites registrados:
362 pruebas backend y 195 frontend correctas; causa sin determinar de los dos
tiempos de espera previos del dashboard, con repetición completa correcta usando
un worker; Windows y matriz real de navegadores/teléfonos diferidos.

La búsqueda, identificación y consulta real de otra cuenta siguen fuera de esta
feature y requieren su propio SDD. La fase 4 continúa abierta por ese trabajo
restante. Este cierre no inicia otra feature ni autoriza commits, publicación
o despliegue de estos cambios documentales.
