# FEAT-005 — Tareas de configuración inicial del perfil

Estado del documento: Aprobado como desglose de tareas de la feature.
Fecha de preparación: 2026-11-02.
Última actualización: 2026-11-03.
Base: [spec.md](spec.md) y [plan.md](plan.md), aprobados el 2026-11-02.
Aprobación de las tareas: Usuario, 2026-11-02.
Autorización de implementación: Implementar y verificar FEAT-005; autorización expresa
del usuario el 2026-11-02.

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Fuentes y uso

Desglose exclusivo de la spec y el plan aprobados. No añade campos, reglas,
dependencias, herramientas ni decisiones técnicas. Cada tarea define un resultado
observable y dependencias anteriores. Las tareas se completan únicamente al ejecutarlas con evidencia; crear este
documento no las realiza. La autorización de implementación consta al inicio.

Las fuentes por sección remiten al origen del trabajo; la sección 9 relaciona
los catorce criterios con su verificación prevista, sin acreditar cumplimiento.
El estado global permanece en el roadmap. Si se descubre una decisión necesaria
sin resolver en las fuentes, detener el trabajo afectado y consultar al usuario,
sin decidirla desde este documento.

## 2. Datos y límites de responsabilidad

Fuentes: plan §1 y §2, etapa 1; spec §3–§4 y CA-02, CA-04, CA-13–CA-14.

- [x] **T01 — Incorporar los módulos de perfiles y salud.**
  Resultado observable: `apps.profiles` y `apps.health` integrados en Django;
  perfiles coordina el recorrido mediante los servicios de salud, sin dependencia
  inversa ni datos clínicos añadidos al modelo de autenticación. Se conservan
  versiones, dependencias y lockfiles del plan.
  Dependencias: ninguna.

- [x] **T02 — Modelar datos personales y metadatos del recorrido.**
  Resultado observable: nombre, nacimiento, ofrecimiento por cuenta, estados del
  recorrido, último paso guardado, revisiones e identificadores de operación
  representados conforme al plan. Ofrecimiento y avance son independientes de
  las respuestas; la versión corresponde al paso, sin una versión global del perfil.
  Dependencias: T01.

- [x] **T03 — Modelar secciones de salud y entradas relacionadas.**
  Resultado observable: grupo sanguíneo, estados y cuatro listas representados
  mediante valores tipados y filas relacionadas con titularidad, orden e
  identificadores estables. Las restricciones de unicidad y los metadatos de
  actualización previstos están definidos; tratamientos comparte versión de paso
  y conserva respuestas independientes para medicamentos y otras terapias.
  Dependencias: T01, T02.

- [x] **T04 — Preparar y comprobar las migraciones aditivas.**
  Resultado observable: migraciones versionadas y comprobadas sobre PostgreSQL
  aislado, sin alterar cuentas previas ni inventar respuestas u ofrecimientos.
  Reaplicación y estado del esquema comprobados con los mecanismos existentes;
  no hay borrados de cuentas ni migraciones destructivas.
  Dependencias: T02, T03.

## 3. Consultas, validación y servicios de escritura

Fuentes: plan §2, etapas 1–3; spec §4 y CA-01–CA-09, CA-13–CA-14.

- [x] **T05 — Implementar la consulta propia sin efectos de escritura.**
  Resultado observable: la consulta filtra por titular y devuelve valores,
  estados, procedencia, actualización, revisiones y operaciones necesarios para
  recuperar el recorrido. Un perfil inexistente devuelve ausencia explícita
  sin crear filas, respuestas negativas ni nombre a partir del correo.
  Dependencias: T04.

- [x] **T06 — Validar nombre y fecha de nacimiento.**
  Resultado observable: validación backend de opcionalidad, recorte y límite
  de nombre, Unicode, fecha válida y rechazo de fechas futuras. Se admiten
  fechas bisiestas válidas y retiro explícito del valor, sin calcular edad.
  Dependencias: T02.

- [x] **T07 — Validar estados, entradas de salud y grupo sanguíneo.**
  Resultado observable: se comprueban estados y límites de las cuatro listas,
  entradas no vacías tras recorte y coherencia entre estado y contenido. Sangre
  distingue ausencia, desconocimiento y valor admitido; no admite declaración
  negativa. Medicamentos y terapias no se niegan ni borran mutuamente.
  Dependencias: T03.

- [x] **T08 — Implementar el guardado transaccional de datos personales.**
  Resultado observable: cada guardado comprueba titularidad y versión del paso,
  actualiza solo sus datos, revisión, operación, procedencia, fecha y avance
  conjuntamente, con bloqueos de filas en orden estable. Rechazo o fallo conserva
  datos y revisión anteriores; no hay sobrescritura del perfil completo.
  Dependencias: T04, T06.

- [x] **T09 — Implementar el guardado de alergias, condiciones y sangre.**
  Resultado observable: servicios de salud aplican validación y control de versión
  por paso dentro de la transacción coordinada por perfiles. Corregir conserva
  identificadores y orden; agregar o retirar afecta solo las entradas autorizadas
  del paso. Cambiar un estado no modifica otras secciones ni sus revisiones.
  Dependencias: T07, T08.

- [x] **T10 — Guardar conjuntamente medicamentos y otras terapias.**
  Resultado observable: el paso guarda las dos secciones independientes bajo una
  versión común y una única confirmación transaccional; si falla cualquiera,
  ninguna cambia. No se calculan dosis ni se exigen detalles fuera de la spec.
  Dependencias: T09.

- [x] **T11 — Registrar el ofrecimiento único por cuenta.**
  Resultado observable: operación explícita e idempotente inicializa lo necesario
  y registra el ofrecimiento separado del avance. La transición atómica concede
  una única presentación y conserva su operación para recuperar confirmaciones;
  no crea respuestas médicas ni modifica estado desde una lectura.
  Dependencias: T02, T04, T05.

- [x] **T12 — Implementar omisión y finalización del recorrido.**
  Resultado observable: comandos comprueban el estado vigente y conservan los
  pasos guardados. Se puede finalizar sin respuestas; omitir o editar un perfil
  completado no revierte su estado. Guardar registra avance sin deducir que los
  campos vacíos son negativos y conserva la posición de reanudación de la spec.
  Dependencias: T08, T09, T10, T11.

- [x] **T13 — Reconciliar operaciones inciertas y cambios posteriores.**
  Resultado observable: la lectura distingue una operación confirmada de una
  edición posterior mediante contenido, revisión e identificador por paso o
  transición. Operaciones repetidas o desactualizadas no duplican efectos ni
  sobrescriben la versión vigente. La recuperación no reenvía escrituras ni
  declara éxito del intento anterior cuando hay una edición posterior.
  Dependencias: T05, T08, T09, T10, T11, T12.

## 4. API privada y comprobaciones del backend

Fuentes: plan §2, etapas 2, 3 y 5; spec CA-01–CA-09, CA-12–CA-14.

- [x] **T14 — Exponer la lectura propia bajo `/api/profile/`.**
  Resultado observable: API autenticada entrega exclusivamente el perfil de
  `request.user` y los metadatos previstos, sin campos de otras cuentas ni
  creaciones durante GET. Datos sin inicializar y error de lectura permanecen
  distinguibles; las respuestas no se almacenan en caché.
  Dependencias: T05.

- [x] **T15 — Exponer guardados y comandos del recorrido.**
  Resultado observable: serializers específicos y vistas conectan los servicios
  aprobados, tomando titularidad de la sesión. Se validan paso, contenido,
  revisión y operación sin admitir identificadores que permitan editar recursos
  de otra cuenta o de otro paso.
  Dependencias: T06, T07, T13, T14.

- [x] **T16 — Integrar permisos, CSRF y respuestas de error.**
  Resultado observable: lectura y escrituras requieren titularidad y sesión;
  las escrituras comprueban CSRF. Se reutiliza el formato de errores existente,
  con HTTP 409 para conflicto de versión y `Cache-Control: no-store`, sin datos
  clínicos en URL, logs, respuestas públicas o detalles internos de error.
  Dependencias: T15.

- [x] **T17 — Probar validaciones, persistencia y consultas sin escritura.**
  Resultado observable: pruebas backend sobre PostgreSQL aislado cubren límites
  y estados válidos/inválidos, nombre repetido entre cuentas, fechas y sangre,
  guardado/recarga y consultas de perfil inexistente sin filas nuevas. Retiro
  explícito, desconocimiento y falta de respuesta conservan significados distintos.
  Dependencias: T04, T05, T06, T07, T08, T09, T10, T12.

- [x] **T18 — Probar atomicidad y conservación de identidades de entradas.**
  Resultado observable: un fallo durante guardado revierte datos, revisiones y
  avance; el paso de tratamientos revierte ambas secciones. Agregar, corregir
  y retirar entradas conserva identificadores de las que permanecen, su orden
  y el aislamiento entre secciones y titulares.
  Dependencias: T08, T09, T10, T12.

- [x] **T19 — Probar concurrencia por paso con conexiones independientes.**
  Resultado observable: pruebas transaccionales con solapamiento controlado de
  solicitudes demuestran que dos escrituras
  sobre la misma versión del mismo paso no se sobrescriben y que pasos distintos
  no se rechazan por una revisión global. Se comprueba coordinación de avance,
  omisión y finalización sin revertir un recorrido completado.
  Dependencias: T08, T09, T10, T12.

- [x] **T20 — Probar inicialización concurrente y ofrecimiento único.**
  Resultado observable: con perfiles/pasos aún inexistentes, solicitudes
  concurrentes no duplican filas ni el permiso de presentación. Pruebas con
  conexiones independientes y solapamiento controlado comprueban el bloqueo
  de inicialización y dos
  solicitudes de ofrecimiento; repetir la operación no crea otro ofrecimiento.
  Dependencias: T11, T13.

- [x] **T21 — Probar pérdida de confirmación y operación desactualizada.**
  Resultado observable: pruebas distinguen el estado tras un commit sin respuesta,
  repetición del mismo intento y edición posterior, tanto en pasos como en
  transiciones y ofrecimiento. No hay éxito inventado, duplicación de entradas
  ni sobrescritura del estado vigente al recuperar.
  Dependencias: T13, T15.

- [x] **T22 — Probar autorización, sesión y CSRF por la API real.**
  Resultado observable: dos cuentas ficticias, identificadores manipulados y
  capacidades de personal no conceden acceso ajeno. Con autenticación y CSRF
  efectivos, rechazos no entregan salud ni producen cambios; las respuestas
  conservan aislamiento y política de caché. No se acredita CSRF con controles
  desactivados ni autenticación forzada.
  Dependencias: T14, T15, T16.

## 5. Cliente, coordinación y pantallas del perfil

Fuentes: plan §2, etapa 4; spec §3–§4 y CA-01–CA-11, CA-13–CA-14.

- [x] **T23 — Incorporar el cliente de API de perfil.**
  Resultado observable: `features/profile/` consume lectura, guardados y comandos
  bajo `/api/profile/`, interpretando estados HTTP y contenido conforme a los
  contratos implementados. HTTP compartido se extrae solo donde lo reutilizan
  acceso y perfil; salud no usa el cliente específico de `/api/auth/`.
  Dependencias: T14, T15, T16.

- [x] **T24 — Ampliar la coordinación persistente de acceso.**
  Resultado observable: acceso y perfil comparten CSRF y bloqueo de escrituras
  mediante una interfaz acotada. Una escritura pendiente impide otro envío,
  cierre de sesión y navegación de la aplicación; abandonar una ubicación invalida
  efectos tardíos y exige reconciliación antes de habilitar otra escritura.
  Dependencias: T23.

- [x] **T25 — Gestionar borradores y revalidación de sesión.**
  Resultado observable: borradores en memoria asociados a cuenta, paso y
  generación. Revalidar retira el DOM privado y solo recupera borradores tras
  verificar la misma cuenta; cierre, cambio de cuenta y abandono del documento
  los destruyen. Fallos de lectura muestran incertidumbre, sin perfil vacío ficticio.
  Dependencias: T24.

- [x] **T26 — Integrar `/perfil` y el acceso desde el inicio básico.**
  Resultado observable: ruta privada, enlace directo, recarga y enlace voluntario
  desde `/inicio` funcionan con el router declarativo y proxy existentes. Se
  conserva identidad y cierre de sesión, sin dashboard, tarjetas, edad calculada
  ni recordatorio de omisión implementado anticipadamente.
  Dependencias: T24, T25.

- [x] **T27 — Construir los pasos de nombre y nacimiento.**
  Resultado observable: preguntas y ayudas aceptadas, valores opcionales,
  etiquetas accesibles y errores comprensibles; la fecha se presenta como fecha
  sin conversión a un instante ni cálculo de edad. Nombre ausente no se inventa.
  Dependencias: T23, T25, T26.

- [x] **T28 — Construir los pasos de alergias y condiciones.**
  Resultado observable: estados diferenciados y listas editables con los límites
  aprobados, detalles cuando corresponden y confirmación antes de retirar entradas
  al cambiar a un estado incompatible. No hay respuestas preseleccionadas.
  Dependencias: T23, T25, T26.

- [x] **T29 — Construir el paso de medicamentos y otras terapias.**
  Resultado observable: ambas preguntas conservan respuestas y listas independientes
  dentro del mismo paso; su envío conjunto usa una sola revisión y no exige
  detalles fuera del catálogo. Indicar ausencia de medicamentos no borra terapias.
  Dependencias: T23, T25, T26.

- [x] **T30 — Construir el paso de grupo sanguíneo.**
  Resultado observable: selección de uno de los ocho valores, desconocimiento o
  respuesta posterior, sin opción negativa inaplicable ni valor inferido;
  permite corregir o retirar explícitamente lo informado.
  Dependencias: T23, T25, T26.

- [x] **T31 — Conectar guardado explícito y recuperación de errores.**
  Resultado observable: escribir no guarda; «Guardar y continuar» envía solo el
  paso actual y avanza tras confirmación. Errores conservan cambios en pantalla;
  resultados inciertos se consultan antes de permitir repetir y conflictos
  ofrecen recuperar la versión vigente, sin reintentos automáticos.
  Dependencias: T24, T25, T27, T28, T29, T30.

- [x] **T32 — Resolver cambios pendientes, saltos y salida voluntaria.**
  Resultado observable: controles de la aplicación ofrecen guardar, descartar
  o seguir editando antes de salir, saltar, omitir o finalizar con cambios.
  Saltar conserva respuestas previas; omitir conserva avances y un perfil
  completado no revierte su estado. El aviso nativo de salida es complementario,
  sin prometer conservar texto no guardado tras cierre o recarga.
  Dependencias: T26, T31.

- [x] **T33 — Integrar el ofrecimiento inicial con navegación vigente.**
  Resultado observable: primer ingreso registra la operación explícita y solo
  su presentación autorizada y vigente redirige al cuestionario. Dos pestañas,
  respuesta perdida o resultado tardío no producen reaperturas ni redirecciones
  obsoletas. Omitir o abandonar no repite un ofrecimiento ya registrado.
  Dependencias: T11, T20, T23, T24, T25, T26.

- [x] **T34 — Integrar revisión, reanudación y finalización.**
  Resultado observable: una secuencia centralizada lleva al siguiente paso al
  último guardado, a revisión tras el último o al primero sin guardados. Revisión
  muestra datos confirmados, procedencia y actualización, permite elegir qué
  editar y finalizar sin completar salud; perfiles completados abren revisión.
  Finalizar vuelve al inicio básico sin guardar cambios pendientes implícitamente.
  Dependencias: T31, T32, T33.

## 6. Pruebas del frontend

Fuentes: plan §2, etapas 4–5; spec CA-01–CA-08, CA-10–CA-14.

- [x] **T35 — Probar formularios, revisión y reanudación.**
  Resultado observable: Vitest/Testing Library comprueba preguntas aceptadas,
  opcionalidad, estados y límites, independencia de listas, fechas/sangre,
  reflejo de respuestas confirmadas y las variantes de reanudación/finalización.
  Dependencias: T27, T28, T29, T30, T34.

- [x] **T36 — Probar guardados, conflictos y respuestas fuera de orden.**
  Resultado observable: pruebas controladas cubren doble envío, errores,
  confirmación perdida, recuperación por operación, edición posterior y respuestas
  antiguas. No hay avance falso, reenvío automático ni mezcla de pasos o cuentas.
  Dependencias: T31, T34.

- [x] **T37 — Probar borradores y retirada de datos por sesión.**
  Resultado observable: pruebas verifican DOM neutro durante comprobación,
  recuperación solo para la misma cuenta, destrucción de borradores al cerrar,
  cambiar de cuenta o abandonar el documento y ausencia de datos restaurados por
  respuestas tardías. Se conservan las regresiones pertinentes de FEAT-003/004.
  Dependencias: T24, T25, T34.

- [x] **T38 — Probar navegación, cambios pendientes y ofrecimiento único.**
  Resultado observable: pruebas de rutas y eventos controlados cubren enlaces,
  redirecciones, ofrecimiento concedido/ya registrado/incierto, guardar/descartar/
  seguir editando, omisión y finalización. No hay bucles ni nuevas escrituras
  por volver con el historial. Foco, títulos y controles son comprobables.
  Dependencias: T26, T32, T33, T34.

## 7. Controles y recorridos reales

Fuentes: plan §2, etapa 5; spec CA-01, CA-03, CA-05–CA-12.

- [x] **T39 — Ejecutar controles y regresiones del backend aislado.**
  Resultado observable: pasan controles Ruff/Django, pruebas y comprobaciones de
  migraciones del README, incluidas T17–T22 y regresiones de sesión/CSRF/cuotas.
  Recursos PostgreSQL separados y resultados registrados; fallos o límites se
  explican sin marcar verificaciones no realizadas.
  Dependencias: T17, T18, T19, T20, T21, T22.

- [x] **T40 — Ejecutar controles y regresiones del frontend.**
  Resultado observable: pasan lint, formato, tipos, pruebas y build existentes,
  incluidas T35–T38; se conservan dependencias y lockfiles y se registra evidencia
  de controles separados, sin atribuir a Vite verificaciones que no ejecuta.
  Dependencias: T35, T36, T37, T38.

- [x] **T41 — Recorrer el cuestionario real en desarrollo y preview.**
  Resultado observable: con Compose, proxy, sesión y CSRF reales se comprueban
  cuenta nueva y existente, ofrecimiento único, omisión, guardado parcial,
  reingreso, edición, retiro y finalización. Apertura directa/recarga de `/perfil`
  e historial funcionan sin bucles; API y recursos conservan su tratamiento.
  Se documenta que el inicio sigue siendo básico y el dashboard no se implementó.
  Dependencias: T39, T40.

- [x] **T42 — Comprobar fallos y recuperación en el navegador.**
  Resultado observable: con datos ficticios se contrastan caída/recuperación,
  operaciones abandonadas, dos pestañas, retiro de datos y revalidación de sesión.
  Los pasos confirmados permanecen y las respuestas tardías no desplazan la vista.
  Se distinguen casos reales de pruebas controladas y si se observó restauración
  desde caché de navegación, sin acreditarla solo por simular eventos.
  Dependencias: T41.

- [x] **T43 — Comprobar presentación amigable y accesibilidad adaptable.**
  Resultado observable: cuestionario, revisión, decisiones de cambios pendientes
  y acceso desde inicio se recorren en español por teclado, con foco y títulos
  pertinentes, sin desbordamiento a 360/1280 px, incluidos errores y textos al
  límite. Windows y matriz real siguen diferidos y no se declaran verificados.
  Dependencias: T41.

- [x] **T44 — Repetir instalación y recorrido desde copia limpia macOS.**
  Resultado observable: fuentes sin configuración ni artefactos locales se
  preparan con recursos ficticios aislados. Instalación y controles conservan
  lockfiles; migraciones, desarrollo, preview, guardado y recuperación de pasos
  funcionan según el plan, sin afectar recursos de desarrollo. Entorno, comandos
  y limitaciones quedan registrados.
  Dependencias: T39, T40, T41, T42, T43.

## 8. Documentación y entrega

Fuentes: plan §2, etapa 5, y §4; spec CA-12.

- [x] **T45 — Documentar funcionamiento y consolidar evidencia por criterio.**
  Resultado observable: API privada, datos, coordinación, comandos realmente
  utilizados, resultados y límites documentados; README, índice, roadmap y
  changelog actualizados. Cada CA enlaza pruebas o recorridos reproducibles y
  distingue cumplimiento, fallos y límites, sin anticipar dashboard ni cierre.
  Dependencias: T39, T40, T41, T42, T43, T44.

- [x] **T46 — Obtener revisión independiente de código, pruebas y evidencia.**
  Resultado observable: informe de `technical-reviewer` registrado con alcance
  y límites. Hallazgos críticos/altos resueltos antes de avanzar; correcciones
  dentro del alcance aprobado verificadas y revisadas nuevamente cuando
  corresponda. Una decisión o aceptación de riesgo necesaria se consulta al
  usuario, sin ampliar requisitos desde las tareas.
  Dependencias: T45.

- [x] **T47 — Entregar el resultado para revisión final humana.**
  Resultado observable: entrega muestra alcance implementado, criterios y
  evidencia, revisión técnica y límites pendientes. El cierre se registra solo
  tras aprobación final del usuario; la implementación disponible no lo sustituye
  ni autoriza publicación, integración o despliegue.
  Dependencias: T46.

## 9. Cobertura prevista de aceptación

| Criterio de la spec | Implementación principal | Verificación y evidencia previstas |
|---|---|---|
| CA-01 | T02, T11, T14–T16, T26, T33 | T20–T22, T38, T41–T42, T44–T45. |
| CA-02 | T02, T06, T08, T27 | T17, T35, T41, T44–T45. |
| CA-03 | T12, T26, T32, T34 | T17, T35, T38, T41, T44–T45. |
| CA-04 | T03, T07, T09–T10, T28–T30 | T17–T18, T35, T41, T44–T45. |
| CA-05 | T08–T13, T31, T34 | T17–T21, T35–T36, T41–T42, T44–T45. |
| CA-06 | T05, T09, T26, T34 | T17–T18, T35, T41, T44–T45. |
| CA-07 | T13, T23–T25, T31–T32 | T18, T21, T36, T38, T42, T44–T45. |
| CA-08 | T08–T13, T24–T25, T31 | T19–T21, T36–T38, T42, T44–T45. |
| CA-09 | T05, T08–T16, T24–T25 | T18, T22, T37, T39, T42, T44–T45. |
| CA-10 | T24–T26, T32–T34 | T37–T38, T41–T42, T44–T45. |
| CA-11 | T26–T30, T32, T34 | T35, T38, T43–T45. |
| CA-12 | T01, T04, T14–T16, T23–T25 | T17–T22, T35–T47. |
| CA-13 | T02, T06, T08, T27 | T17, T35, T41, T44–T45. |
| CA-14 | T03, T07, T09, T30, T34 | T17, T35, T41, T44–T45. |

## 10. Estado de preparación previo a aprobación

Las 47 tareas están pendientes. Spec y plan están aprobados; este desglose y
la implementación todavía no. No se ejecutan tareas, pruebas de aplicación,
instalaciones ni migraciones por preparar este documento. La revisión del SDD
completo quedó registrada en el plan, sección 6, sin hallazgos ni decisiones
adicionales necesarias. No concede aprobación humana de tareas ni de implementar.

## Aprobación de tareas e implementación — 2026-11-02

El usuario indicó «feat005 aprobada, marcala e implemntala». Se registra la
aprobación de las tareas y la autorización para implementar y verificar el
alcance de spec y plan aprobados. El diseño SDD completo ya tiene revisión
independiente sin bloqueos (plan §6). No equivale a revisión final ni cierre,
ni autoriza publicar, integrar o desplegar.

## 12. Evidencia de implementación — 2026-11-02

Implementación sobre la rama existente `codex/FEAT-005-perfil-resumen-inicial`,
conservando cambios documentales previos. No se realizaron commits, publicación,
integración ni despliegue. Sin dependencias ni cambios en lockfiles.

### Backend y migraciones (T01–T22, T39)

`apps.profiles` y `apps.health` separan identidad, perfil y salud. Las migraciones
`0001_initial` de ambos módulos son aditivas. El backend filtra exclusivamente
por sesión, valida entradas y confirma paso, revisión y avance transaccionalmente.

Comandos desde la raíz, con Docker Desktop iniciado:

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && pytest -v'
docker compose run --rm backend python manage.py makemigrations --check --dry-run
docker compose run --rm backend python manage.py migrate --check
docker compose run --rm backend uv sync --locked
```

La suite completa final del backend pasó **114 pruebas** (68 regresiones y 46
nuevas), con Ruff, Django y generación de migraciones sin cambios. PostgreSQL
separado por red y base de pruebas. Migraciones aplicadas explícitamente en el
entorno local y desde cero en la copia limpia; reaplicación idempotente probada.
Sin migraciones pendientes. `uv sync --locked` conservó el lockfile.

Las pruebas nuevas están en
[`test_profile.py`](../../../src/backend/apps/profiles/tests/test_profile.py):
lecturas sin filas nuevas; estados/fechas/grupos válidos e inválidos; nombre vacío,
Unicode, repetido y al límite; veinte entradas de doscientos caracteres;
identificadores estables, reordenación y retiro; rechazo de identificadores
ajenos; rollback inicial y de ambas secciones de tratamientos; revisiones,
operación repetida y edición posterior; ofrecimiento separado; omisión y
finalización; sesión, CSRF efectivo y aislamiento incluso con superusuario.

La prueba parametrizada de concurrencia abre conexiones independientes, acredita
PID PostgreSQL distinto, retiene el primer bloqueo y hace esperar la segunda
solicitud mediante eventos antes de liberar. Cubre inicialización, mismo paso
con conflicto, pasos distintos sin rechazo global, ofrecimiento único y
finalizar frente a omitir. No se sustituye este control por mocks de ORM.

### Frontend (T23–T38, T40)

Cliente propio con HTTP compartido, `/perfil`, seis pasos y revisión. Borradores
en memoria, preguntas aprobadas, decisiones sobre cambios, CSRF y bloqueo
compartido con acceso, reconciliación por operación y retirada del DOM privado.

```sh
docker compose run --rm frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
```

Pasan lint, formato, tipos estrictos, **63 pruebas** (34 regresiones y 29 nuevas)
y build con versiones fijadas.
Se conservaron las 34 regresiones de acceso/rutas, añadiendo pruebas específicas
en [`ProfilePage.test.tsx`](../../../src/frontend/src/features/profile/ProfilePage.test.tsx).
Cubren guardado, doble envío, cambios pendientes, retiro confirmado, independencia
de tratamientos, errores, confirmación perdida, consulta manual incierta,
conflictos, límites y ausencia de preselección, borradores por cuenta, pagehide,
respuestas tardías, reanudación, revisión, fecha/sangre y ofrecimiento explícito.
Los casos de foco, sesión y pagehide simulados no acreditan una caché real de navegador.

Durante la implementación fallaron controles de formato/tipos/lint, una prueba
de rechazo de campos adicionales (respondía 500 en lugar de 400) y la regresión
que detectó el botón de consulta bloqueado por una operación incierta. Corregidos
antes de la entrega: errores de serializer con estructura válida y separación
del bloqueo de escrituras frente a consultas de recuperación. Las regresiones
incluyen conservar borrador al recuperar un intento no confirmado y no reenviar
el ofrecimiento desde una consulta. No se ocultan esos fallos iniciales ni se
presentan como aprobaciones del revisor.

### Navegador real y diseño adaptable (T41–T43)

macOS ARM64, Docker Engine 29.8.0, imágenes/versiones del repositorio y navegador
integrado mediante CUA. Datos exclusivamente ficticios en cuentas `@example.test`.

- Desarrollo en `127.0.0.1:5175`: registro sin ingreso automático, ofrecimiento
  inicial al ingresar, nombre, fecha bisiesta `2000-02-29`, listas, estado
  desconocido, medicamentos negativos junto a terapia informada y grupo O+.
  Recarga de `/perfil` retoma el siguiente paso. Saltar conserva respuestas;
  revisión muestra fuente y actualización. Finalizar vuelve al inicio; recargarlo
  conserva el inicio básico sin repetir el ofrecimiento ni introducir dashboard.
- Dos pestañas reales editan nombre: la segunda confirma; la primera recibe
  conflicto, conserva su borrador y deshabilita guardar. Recuperar obtiene la
  edición vigente. No se sobrescribió silenciosamente.
- Caída real mediante `docker compose stop backend`: guardar no avanza, no
  comunica éxito y conserva borrador con bloqueo. Tras `docker compose up -d
  backend` y revalidación/consulta explícita, se recupera estado persistido y
  se conserva el borrador no confirmado hasta una decisión. La recarga de código
  de desarrollo produjo también revalidación de sesión durante la caída; se
  observó DOM neutro y recuperación mediante «Comprobar de nuevo».
- Preview en `127.0.0.1:4175`: entrada directa y recarga de `/perfil` recuperan
  revisión y fecha persistida. Comparte cookies con desarrollo por host, conforme
  al README. Copia limpia y preview aislado se describen debajo.
- A 360 y 1280 px, `document.documentElement.scrollWidth === innerWidth` en
  revisión, formulario y decisiones. A 360 px se comprobó también error de fecha
  futura, nombre de 80 caracteres sin espacios y veinte entradas de 200
  caracteres sin espacios; agregar se deshabilita al alcanzar veinte. Sin
  desbordamiento horizontal. Tab/Enter abren edición desde revisión; el foco
  pasa al encabezado del paso y a errores; preguntas y ayudas están en español.
- La automatización de `fill` del control nativo de fecha no emitió inicialmente
  el cambio React. La comprobación real se completó con teclado (flechas) y
  lectura de revisión tras guardar. Se distingue esta limitación de herramienta
  del rechazo de fechas futuras por el backend, también observado en preview.

La pérdida de respuesta después del commit, el ofrecimiento simultáneo y los
resultados tardíos se comprueban de forma controlada en suites; la edición
concurrente y la caída del servicio se recorrieron realmente. No se observó ni
se acredita restauración real desde bfcache. Windows y la matriz de navegadores
reales/teléfonos permanecen diferidos según roadmap.

### Copia limpia macOS (T44)

Fuentes copiadas a `/tmp/medlink-feat005-clean`, sin `.git`, `.env`, `node_modules`,
`.venv`, distribuciones ni caches. Se generó configuración ficticia exclusiva
sin mostrar secretos. Proyecto Compose `medlink-feat005-clean`, redes, bases,
volúmenes y puertos propios (5185/8010; preview 4185). No se reutilizó la base de
desarrollo ni se copiaron respuestas privadas.

Prefijo empleado para cada comando: `docker compose -p medlink-feat005-clean
--project-directory /tmp/medlink-feat005-clean --env-file
/tmp/medlink-feat005-clean/.env`. Con ese prefijo se ejecutaron:

```sh
build backend frontend
up -d --wait db
run --rm backend python manage.py migrate --noinput
up -d backend frontend
--profile test run --rm tests sh -c 'uv sync --locked && ruff check . && ruff format --check . && python manage.py check --database default && pytest -q'
run --rm frontend sh -c 'pnpm install --frozen-lockfile && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
run --rm -p 127.0.0.1:4185:4185 frontend sh -c 'pnpm build && pnpm preview --host 0.0.0.0 --port 4185 --strictPort'
```

Construcción e instalación fijadas completadas, migraciones desde cero y 114
pruebas backend aprobadas. Se repitieron los controles del frontend (63 pruebas, lint, formato, tipos y
build aprobados) después de corregir la regresión encontrada inicialmente, sin acreditar como exitosa la
primera ejecución fallida. Lockfiles iguales a las fuentes:

- pnpm SHA-256: `077b71dbbf001c7efa0c69de824119d44a3bd2d39e1fb61cf958008a61a92c61`.
- uv SHA-256: `6b76c15ddc575bd165186e4ca5683ba9454113251782758eb9550f37754e1538`.

Navegador en `localhost:5185`: registro, ingreso explícito, ofrecimiento, guardado,
recarga/reanudación, omisión, cierre y reingreso conservando el inicio básico.
`localhost:4185/perfil` retoma el avance de esa cuenta; se comprueba error de fecha
futura sin avance, decisiones sobre cambios, nombre de 80 caracteres y veinte
entradas de 200 caracteres, revisión y persistencia. Hosts distintos aíslan
cookies de las comprobaciones de desarrollo. Son contenedores Linux sobre macOS;
no acreditan Python/Node nativos ni Windows.

### Trazabilidad de aceptación (T45)

| Criterio | Evidencia |
|---|---|
| CA-01 | `test_offer_and_journey_are_independent_and_completed_never_reverts`, concurrencia `offer`, pruebas frontend de ofrecimiento/pérdida/consulta explícita y registro/ingreso/omisión reales. |
| CA-02 | `test_names_optional_non_unique_and_removable`, validaciones parametrizadas y formulario/revisión; nombre máximo real en copia limpia. |
| CA-03 | Estados/recorrido backend, prueba frontend de omisión y reingreso real sin reapertura. |
| CA-04 | Validaciones parametrizadas, `test_entries_keep_identity_and_order_and_reject_foreign_ids`, atomicidad de tratamientos y prueba de listas frontend; tratamientos independientes reales. |
| CA-05 | Persistencia, rollback y versiones backend; guardado/reanudación frontend; recarga y reingreso reales. |
| CA-06 | Consulta/procedencia backend, revisión frontend y revisión real, inicio mínimo observado. |
| CA-07 | Rollback, operaciones repetidas y recuperación backend; errores y decisiones frontend; caída real y consulta explícita. |
| CA-08 | Conexiones PostgreSQL independientes, conflictos/resultados tardíos frontend y conflicto real de dos pestañas. |
| CA-09 | API con sesiones y CSRF efectivos, usuario superusuario sin acceso ajeno, identificadores manipulados, ausencia de cambios ajenos; retirada de datos por sesión en frontend. |
| CA-10 | 34 regresiones FEAT-004, pruebas de historial/perfil y abandono, apertura directa/recarga/omisión/finalización reales. |
| CA-11 | Formularios/estados/foco probados, teclado real, 360/1280 px y límites observados. |
| CA-12 | Controles, PostgreSQL aislado, copia limpia y documentación disponibles. Revisión técnica y revisión final humana registradas por separado; no se anticipa cierre. |
| CA-13 | Fechas válidas/inválidas backend, retiro frontend, fecha bisiesta persistida y rechazo futuro reales; sin edad calculada. |
| CA-14 | Ocho grupos y estados backend, retiro/revisión frontend, grupo declarado real. |

Funcionamiento y contrato HTTP en [docs/modules/profiles.md](../../../docs/modules/profiles.md).
README, índice, misión, roadmap y changelog actualizados. La aprobación del
usuario habilitó implementar; no se confunde con aprobación final del resultado.

Verificación documental del principal: nueve documentos UTF-8/LF con salto
final y 106 referencias locales con destino existente; `git diff --check` sin
incidencias. Las anclas y coherencia final se comprueban antes de entregar.

## 13. Revisión técnica de implementación — 2026-11-02

Invocado el agente configurado `technical-reviewer` mediante
`agent_type="technical-reviewer"`, en contexto independiente y solo inspección.
Comparó implementación frente a `main` (`e8dccdd`) y leyó también archivos sin
seguimiento, SDD, constitución, pruebas y evidencia. No editó ni ejecutó suites,
builds, migraciones o servicios; ejecutó inspecciones y `git diff --check`.
Sandbox heredado y restricción de escritura de comportamiento, sin acreditar
un sandbox independiente de solo lectura.

Informe inicial: **dos hallazgos medios**, sin críticos ni altos ni decisiones
nuevas de producto/arquitectura necesarias.

| Hallazgo | Evidencia y tratamiento |
|---|---|
| R-01 (Media): omitir desde `/perfil` directo sin ofrecimiento previo vuelve a abrir el cuestionario. | Reproducido antes de corregir: reaparecía nombre después de omitir. La coordinación ahora registra el ofrecimiento también al entrar directamente, mediante POST separado; solo redirige si el origen vigente es `/inicio`. Un recorrido omitido/completado no se impone aunque no tenga marca de ofrecimiento. Regresiones de omisión, finalización y estados previos sin marca. |
| R-02 (Media): fallo del POST antes de persistir, seguido de GET sano y foco, reenvía el ofrecimiento. | Reproducido antes de corregir: dos POST cuando debía permanecer uno. Ahora se recuerda en memoria el intento por cuenta y solo una acción explícita habilita otro; foco, visibilidad e historial consultan sin reenviar. Se conserva aviso y acceso al reintento explícito. |

Las dos reproducciones iniciales fallaron con el código previo: 55 pruebas
aprobadas y 2 fallidas (57 total). El comando `pnpm test -- -t ...` conservó un
separador y Vitest ejecutó realmente toda la suite; no se registra como prueba
filtrada. Después de corregir ambos casos pasaron 60 pruebas y controles; se
amplió R-02 a foco/visibilidad/historial y disponibilidad del reintento explícito.
La revisión posterior del alcance afectado se registra al recibir su informe.

La revisión posterior detectó un alcance residual de R-02: un reintento de B
podía habilitar otro para A al volver a esa cuenta, porque el contador de
reintento era global. Se reprodujo mediante `pnpm exec vitest run -t 'un reintento
de otra cuenta'`: una fallida y 62 omitidas, con dos envíos para A en vez de uno.
Se vinculó también la autorización explícita de reintento a la cuenta mediante
`refresh.owner === account`. La nueva regresión permanece en la suite.

**Informe final acotado de technical-reviewer: R-01 y R-02 resueltas, incluido
el caso entre cuentas; sin nuevos hallazgos pendientes en el alcance revisado.**
No quedan decisiones necesarias ni mejoras opcionales propuestas. El revisor
leyó código/pruebas y `git diff --check`; las ejecuciones pertenecen al principal.
Su informe recibió 63 pruebas frontend aprobadas con lint, formato, tipos y
build, y 114 backend conservadas. La última copia limpia seguía pendiente al
emitir el informe: después el principal comprobó también **63/63** y todos esos
controles en ella, con instalación bloqueada y build `index-jk2-diQr.js`.
No hubo cambios de implementación posteriores al informe.

Se mantienen límites de sandbox, compatibilidad diferida y bfcache anteriores.
Se cerraron las pestañas y servidores preview temporales y se detuvo el proyecto
Compose aislado, sin eliminar volúmenes. Desarrollo principal sigue disponible
para revisión en `http://127.0.0.1:5175/perfil` con datos ficticios.

## 14. Entrega para revisión final humana — 2026-11-02

T01–T47 realizadas con la evidencia anterior. Configuración opcional, edición,
privacidad, persistencia, recuperación y concurrencia implementadas; documentos
actualizados y revisión independiente sin hallazgos pendientes tras correcciones.
Las suites finales son **114 backend y 63 frontend**. Se entrega el resultado
al usuario para revisión final. Esta entrega no cierra FEAT-005: el cierre espera
su aprobación expresa. Dashboard, Windows y matriz diferida conservan su alcance;
no se publicaron commits, ramas, PR ni despliegues.

## 15. Revisión final y cierre — 2026-11-03

El usuario indicó «prefecto, tambien esta bien la feat004 y 005» después de
revisar el estado y la reorganización del roadmap. Se registra su aprobación
final del resultado y el cierre de FEAT-005 en el alcance implementado.
Los estados pendientes de las entregas anteriores son antecedentes fechados.

T01–T47 realizadas, criterios trazados, documentación actualizada y revisión
técnica independiente sin hallazgos pendientes tras las correcciones. Se conserva
la evidencia de las secciones 12 y 13: 114 pruebas backend y 63 frontend, controles
y copia limpia. No se repitieron suites por este cierre documental.

Windows y la matriz real de navegadores/teléfonos siguen diferidos; la
restauración real desde bfcache no está acreditada. El cierre no amplía esas
comprobaciones ni acredita un despliegue de producción.
Dashboard y su recordatorio permanecen fuera de FEAT-005, para otra feature.

Se actualizan roadmap, SDD y referencias de estado. Esta aprobación no inicia
otra feature ni autoriza nuevas publicaciones, integraciones o despliegues.
