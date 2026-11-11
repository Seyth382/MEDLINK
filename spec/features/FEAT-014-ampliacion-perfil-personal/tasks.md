# FEAT-014 — Tareas de ampliación del perfil personal

Estado del documento: Aprobado y ejecutado; revisión final y cierre aprobados el 2026-11-11.
Fecha de preparación: 2026-11-11.
Fuentes exclusivas del desglose: [spec.md](spec.md) y [plan.md](plan.md),
aprobados por el usuario el 2026-11-11.
Aprobación de las tareas: Usuario, 2026-11-11; sección 11.
Autorización de implementación: Usuario, 2026-11-11.

## 1. Lectura y condiciones de ejecución

Cada tarea tiene dependencias anteriores y un resultado observable. Las tareas
se marcarán únicamente al ejecutarse y registrar su evidencia; preparar este
documento no completa ninguna ni inicia implementación.

Los campos, contratos, rutas, herramientas y comportamientos se derivan de las
fuentes aprobadas. No se eligen alternativas desde este desglose. Si aparece
una decisión necesaria que esas fuentes no resuelvan, se detiene el trabajo
afectado y se consulta al usuario.

La revisión independiente del SDD completo precede a la aprobación humana que
habilite implementar. La revisión del código y la evidencia y el cierre del
usuario son hitos posteriores distintos, contemplados en las tareas finales.

## 2. Persistencia y API de perfiles

Fuentes: plan §1 y §2, etapa 1; spec §4–§6 y §12.

- [x] **T01 — Incorporar profesión y separar secciones de pasos.**
  Dependencias: ninguna.
  Resultado observable: `Profile` admite profesión y `StepRevision` permite su
  revisión por sección; la secuencia del cuestionario y la restricción de
  `last_saved_step` siguen limitadas a los seis pasos existentes.

- [x] **T02 — Preparar la migración conservando perfiles existentes.**
  Dependencias: T01.
  Resultado observable: una migración de esquema incorpora el campo y ajusta
  la restricción de revisiones sin reconstruir filas ni modificar migraciones
  previas. Una comprobación en PostgreSQL aislado demuestra que perfiles,
  respuestas, revisiones, avance y ofrecimiento previos se conservan, con
  profesión vacía, y que la base puede inicializarse desde cero.

- [x] **T03 — Extender la lectura con profesión y su revisión.**
  Dependencias: T01.
  Resultado observable: el snapshot incorpora el bloque `profession` paralelo
  a `steps`, con el patrón de datos y metadatos vigente; mantiene las respuestas
  de los seis pasos y devuelve ausencia sin crear filas si no hay perfil.

- [x] **T04 — Validar el comando de profesión.**
  Dependencias: T01.
  Resultado observable: serializers estrictos admiten la envoltura vigente y
  texto Unicode opcional de hasta 100 caracteres tras recortar espacios externos;
  vacío retira el valor y las entradas inválidas se rechazan sin persistirlas.

- [x] **T05 — Guardar profesión y revisión de forma transaccional.**
  Dependencias: T03, T04.
  Resultado observable: el servicio bloquea por cuenta y confirma juntos el
  valor y sus metadatos de sección; no modifica respuestas, avance, siguiente
  paso o marcas del ofrecimiento y conserva el aislamiento del titular.

- [x] **T06 — Incorporar conflictos y repetición del comando.**
  Dependencias: T05.
  Resultado observable: el guardado compara versión, identificador y digest
  según el patrón existente; repetir el mismo comando no duplica efectos y
  una versión desactualizada o repetición incompatible devuelve conflicto.

- [x] **T07 — Exponer el comando privado de profesión.**
  Dependencias: T03, T04, T05, T06.
  Resultado observable: `POST /api/profile/profession/` usa `PrivateProfileView`
  y devuelve el snapshot ampliado; conserva sesión, CSRF, conflicto 409 y
  `no-store`, sin cambiar los contratos de los seis pasos, ofrecimiento y recorrido.

## 3. Verificación del backend

Fuentes: plan §2, etapas 1 y 4; spec CA-02–CA-10.

- [x] **T08 — Probar validación, lectura y persistencia de profesión.**
  Dependencias: T02, T07.
  Resultado observable: pruebas verifican alta, corrección, retiro, Unicode,
  recorte, límite y rechazo del exceso, metadatos y ausencia sin inicialización;
  los errores no cambian datos guardados ni inventan profesión desde otras fuentes.

- [x] **T09 — Probar rollback, conflictos y reconciliación.**
  Dependencias: T06, T07.
  Resultado observable: pruebas PostgreSQL comprueban ausencia de cambios
  parciales ante fallo, repetición sin duplicados y recuperación por versión y
  operación tras respuesta incierta, incluida una edición posterior incompatible.

- [x] **T10 — Probar concurrencia y revisiones independientes.**
  Dependencias: T06, T07.
  Resultado observable: pruebas con conexiones concurrentes comprueban
  inicialización, conflicto entre dos guardados de profesión y convivencia con
  guardados de otra sección; profesión nunca modifica la revisión o posición
  del recorrido ni sobrescribe cambios silenciosamente.

- [x] **T11 — Probar autorización y protección HTTP reales.**
  Dependencias: T07.
  Resultado observable: pruebas con sesión y CSRF efectivos y dos cuentas
  ficticias verifican lectura/escritura propias, rechazo sin autorización,
  validación y `no-store`; manipular titularidad o declarar profesión no concede
  acceso ajeno ni modifica permisos.

- [x] **T12 — Comprobar compatibilidad de los pasos y el recorrido.**
  Dependencias: T02, T07.
  Resultado observable: pruebas conservan contratos y estados previos de los
  seis pasos, guardado conjunto de tratamientos con respuestas independientes,
  avance al guardar secciones existentes, ofrecimiento único y recorrido completado;
  contrastan que guardar profesión conserva esos estados y los antecedentes.

## 4. Cliente, rutas y coordinación de estado

Fuentes: plan §2, etapa 2; spec §5–§6.

- [x] **T13 — Ampliar el cliente tipado del perfil.**
  Dependencias: T07.
  Resultado observable: el cliente interpreta el nuevo bloque y envía el
  comando de profesión mediante HTTP compartido, conservando la validación de
  respuestas y los contratos existentes sin almacenamiento médico persistente
  en el navegador.

- [x] **T14 — Separar las secciones editables de la secuencia.**
  Dependencias: T13.
  Resultado observable: la interfaz identifica profesión como sección editable
  y conserva seis pasos para reanudación; los destinos distinguen vista general,
  editor de sección y cuestionario sin tratar profesión como séptima pregunta.

- [x] **T15 — Registrar las tres vistas protegidas.**
  Dependencias: T14.
  Resultado observable: `App` reconoce `/perfil`, `/perfil/editar/:section` y
  `/perfil/configuracion`, con control de sesión, enlace directo y recarga;
  una sección desconocida muestra página no encontrada sin ofrecer una edición.

- [x] **T16 — Adaptar las lecturas y el modo de `useProfile`.**
  Dependencias: T13, T14, T15.
  Resultado observable: el coordinador permanece junto a `useAccess`, conserva
  un único estado remoto y deriva el modo de la ruta; consultar la vista general
  abre lo guardado para cualquier estado de recorrido, sin aplicar allí el
  índice de reanudación ni registrar ofrecimientos.

- [x] **T17 — Delimitar el ofrecimiento y la entrada al cuestionario.**
  Dependencias: T16.
  Resultado observable: solo inicio y acceso al cuestionario coordinan el
  ofrecimiento explícito; la concesión automática desde inicio navega a
  `/perfil/configuracion` sustituyendo historial si cuenta y ubicación siguen
  vigentes. Vista general y editores no consumen ni repiten el ofrecimiento.

- [x] **T18 — Identificar guardados y recuperación por sección.**
  Dependencias: T16.
  Resultado observable: borradores e intentos se asocian a sección y destino,
  usando `privateWrite` y comprobación de versión/operación, también para
  profesión; se distinguen guardado, conflicto y respuesta incierta sin depender
  siempre de `STEPS[index]` ni reenviar escrituras automáticamente.

- [x] **T19 — Coordinar salidas y cambios pendientes.**
  Dependencias: T18.
  Resultado observable: guardar desde un editor confirma su sección y vuelve
  a la vista general; cancelar conserva lo persistido. La navegación de la
  aplicación con cambios pendientes permite guardar, descartar o seguir editando,
  con bloqueo de doble envío y operaciones incompatibles hasta resolver el intento.

- [x] **T20 — Conservar el aislamiento de borradores y respuestas.**
  Dependencias: T16, T17, T18, T19.
  Resultado observable: cuenta, ubicación y generación delimitan datos e
  intentos; revalidar retira la vista privada y cerrar, cambiar cuenta o abandonar
  el documento limpia lo correspondiente. La recuperación no ejecuta destinos
  obsoletos ni restaura información de otra cuenta.

## 5. Vistas y enlaces del dashboard

Fuentes: plan §2, etapa 3; spec §4–§6.

- [x] **T21 — Separar formularios y presentación de la navegación secuencial.**
  Dependencias: T14.
  Resultado observable: preguntas y respuestas existentes pueden reutilizarse
  en cuestionario, vista general y editor dentro de `features/profile`, sin
  copiar sus reglas ni crear otro estado de datos remotos.

- [x] **T22 — Componer la vista general de Mi perfil.**
  Dependencias: T16, T21.
  Resultado observable: muestra todos los datos y entradas guardados, estados,
  procedencia y actualización, incluida profesión o «Sin informar»; ofrece
  editar por sección y configurar o retomar cuando corresponda, también en un
  perfil sin respuestas, sin truncar a tres entradas ni guardar al consultar.

- [x] **T23 — Componer la edición de las secciones existentes.**
  Dependencias: T18, T19, T21.
  Resultado observable: cada editor abre lo guardado de su sección y permite
  guardar o cancelar sin recorrer otras preguntas. Medicamentos y otras terapias
  conservan respuestas independientes y guardado conjunto; los datos, validaciones
  y efectos sobre el avance siguen siendo los aprobados.

- [x] **T24 — Componer el editor de profesión.**
  Dependencias: T04, T18, T19, T21.
  Resultado observable: el titular agrega, corrige y retira el texto opcional,
  con validación, estado de guardado y errores comprensibles; se presenta como
  profesión declarada, sin catálogo ni acreditación, y no altera el cuestionario.

- [x] **T25 — Adaptar el cuestionario a su acceso separado.**
  Dependencias: T17, T18, T19, T21.
  Resultado observable: `/perfil/configuracion` mantiene sus seis pasos,
  preguntas, revisión, guardado, omisión, finalización y reanudación; profesión
  no aparece en el recorrido y las cuentas completadas conservan edición desde
  la vista general sin una nueva configuración obligatoria.

- [x] **T26 — Aplicar la composición visual del perfil.**
  Dependencias: T15, T22, T23, T24, T25.
  Resultado observable: vista general, editores y cuestionario utilizan marca,
  tipografías y `shared/visual.css` existentes, con estilos de perfil, títulos,
  controles y estados en español. Se ajusta su contenedor en `App` sin refactorizar
  las pantallas documentales o de historial.

- [x] **T27 — Conectar los accesos del dashboard.**
  Dependencias: T17, T22, T25.
  Resultado observable: los enlaces habituales abren la vista general y los
  de configurar/retomar abren el cuestionario; al volver se reflejan los datos
  guardados. El resumen conserva sus proyecciones y el recordatorio depende del
  estado del recorrido, sin tarjetas de profesión ni nuevas exigencias de completar.

## 6. Verificación del frontend

Fuentes: plan §2, etapa 4; spec CA-01–CA-11.

- [x] **T28 — Probar cliente y modos por URL.**
  Dependencias: T13, T15, T16, T27.
  Resultado observable: Vitest/Testing Library verifican interpretación del
  snapshot, manejo de respuestas inválidas, destinos del dashboard, entrada
  directa y recarga de las tres vistas, secciones desconocidas y Atrás/Adelante.

- [x] **T29 — Probar edición, salidas y recuperación de guardados.**
  Dependencias: T18, T19, T23, T24.
  Resultado observable: pruebas cubren guardar/cancelar, decisiones sobre
  cambios pendientes, doble envío, validación, conflicto y respuesta incierta;
  la recuperación consulta el estado sin repetir escrituras ni ejecutar destinos
  antiguos y conserva los datos previos ante fallo.

- [x] **T30 — Probar ofrecimiento, reanudación y avance.**
  Dependencias: T17, T22, T25, T27.
  Resultado observable: pruebas distinguen los cuatro estados del recorrido,
  acceso voluntario y ofrecimiento único; consultar o editar profesión no lo
  consume ni cambia el avance, y cuentas ya ofrecidas no reciben otra presentación
  automática. Se conservan los efectos de guardar las secciones existentes.

- [x] **T31 — Probar sesión, borradores y respuestas tardías.**
  Dependencias: T20, T22, T23, T24, T25.
  Resultado observable: pruebas verifican retirada de datos ante incertidumbre
  de sesión, cierre y cambio de cuenta, abandono del documento, cambio de
  ubicación y respuestas fuera de orden; un error de lectura permite recuperar
  sin presentar ausencia de datos ni mezclar cuentas.

- [x] **T32 — Probar presentación y semántica accesible.**
  Dependencias: T22, T23, T24, T25, T26, T27.
  Resultado observable: pruebas comprueban estados ausentes/desconocidos/negativos,
  listas completas, profesión declarada y sus límites, etiquetas, foco y acciones
  identificables. Se diferencia esta evidencia de las comprobaciones visuales
  y de teclado en navegador real de T38.

## 7. Controles y recorridos integrados

Fuentes: plan §2, etapa 4; spec §6 y CA-01–CA-12.

- [x] **T33 — Ejecutar controles backend y de migraciones.**
  Dependencias: T08, T09, T10, T11, T12.
  Resultado observable: los comandos vigentes del README para análisis,
  formato, Django, pruebas y comprobaciones de migración quedan ejecutados con
  sus resultados, incluidas regresiones de acceso y perfil; se explicitan fallos
  y limitaciones y se conservan versiones y lockfiles.

- [x] **T34 — Ejecutar controles frontend y build.**
  Dependencias: T28, T29, T30, T31, T32.
  Resultado observable: análisis, formato, tipos, pruebas y build vigentes
  quedan ejecutados con resultados, incluidas regresiones de acceso, navegación
  y dashboard, sin dependencias nuevas ni cambios de versiones o lockfiles.

- [x] **T35 — Recorrer la integración con API real.**
  Dependencias: T33, T34.
  Resultado observable: con cuentas ficticias nuevas y existentes se recorren
  vista general, editores y cuestionario en desarrollo/preview; guardados,
  correcciones y retiro de profesión sobreviven a recarga y nuevo ingreso,
  conservando respuestas, marcas y recordatorio según el recorrido.

- [x] **T36 — Comprobar dos pestañas, fallos y recuperación reales.**
  Dependencias: T35.
  Resultado observable: dos vistas editan la misma sección y se observa el
  conflicto sin sobrescritura silenciosa; fallos controlados y recuperación
  contrastan lo mostrado con lo persistido, sin comunicar éxito incierto ni
  repetir escrituras. Se documenta qué fallos fueron reales o simulados.

- [x] **T37 — Contrastar aislamiento y ausencia de efectos ajenos.**
  Dependencias: T35, T36.
  Resultado observable: con dos cuentas ficticias, lecturas y guardados
  autorizados se comparan antes/después; consultar conserva respuestas, avance
  y ofrecimiento, y editar profesión solo cambia su dato y metadatos. Otra cuenta
  no recibe esos datos; documentos, extracciones e historial permanecen intactos.

- [x] **T38 — Revisar diseño adaptable y teclado en navegador.**
  Dependencias: T34, T35.
  Resultado observable: vista general, editores y cuestionario se comprueban
  a 360 y 1280 px con textos largos, listas completas, estados y errores;
  controles, foco y lectura son utilizables sin desbordamiento. Se conserva
  evidencia de desarrollo/preview y se declaran los entornos no comprobados.

## 8. Documentación, evidencia y revisión final

Fuentes: plan §2, etapa 4; spec CA-12.

- [x] **T39 — Documentar el perfil y su integración de navegación.**
  Dependencias: T35, T36, T37, T38.
  Resultado observable: documentación del módulo de perfiles, dashboard y guía
  de navegación explica el funcionamiento implementado, API, rutas, edición,
  separación del cuestionario, permisos, recuperación y límites observados.

- [x] **T40 — Actualizar índices y estado del proyecto.**
  Dependencias: T39.
  Resultado observable: README, índice documental, roadmap y changelog enlazan
  las fuentes y reflejan la implementación disponible y los pendientes reales,
  sin confundir entrega con aprobación final ni cierre.

- [x] **T41 — Registrar evidencia por criterio de aceptación.**
  Dependencias: T33, T34, T35, T36, T37, T38, T40.
  Resultado observable: este documento relaciona CA-01–CA-12 con comprobaciones,
  comandos y resultados efectivamente obtenidos, fallos y límites, identificando
  pruebas automatizadas, recorridos reales y simulaciones con datos ficticios.

- [x] **T42 — Obtener la revisión independiente de código y evidencia.**
  Dependencias: T41.
  Resultado observable: `technical-reviewer` contrasta implementación, pruebas
  y resultados con el SDD aprobado y devuelve su informe sin editar ni implementar;
  alcance, hallazgos y límites quedan registrados en estas tareas.

- [x] **T43 — Tratar los hallazgos y verificar las correcciones.**
  Dependencias: T42.
  Resultado observable: cada hallazgo tiene tratamiento documentado; las
  correcciones dentro del alcance se comprueban y reciben seguimiento cuando
  corresponda. No quedan críticos o altos sin resolver; decisiones importantes
  o aceptación de riesgos se consultan al usuario. Un informe sin hallazgos se
  registra como tal, sin inventar correcciones.

- [x] **T44 — Entregar para revisión final del usuario.**
  Dependencias: T43.
  Resultado observable: se presenta funcionamiento, evidencia y límites para
  revisión final. El cierre y la actualización de estados como completados se
  registran solo después de la aprobación expresa del usuario; la autorización
  inicial de implementar no sustituye esa aprobación.

## 9. Cobertura prevista de aceptación

| Criterio de la spec | Tareas que lo implementan o verifican |
|---|---|
| CA-01 — Acceso a vista general y navegación protegida. | T15, T16, T22, T27, T28, T35. |
| CA-02 — Consulta completa sin pérdidas ni efectos sobre recorrido/ofrecimiento. | T03, T08, T16, T22, T30, T32, T37. |
| CA-03 — Profesión opcional, límites, retiro y carácter declarado. | T01, T04, T05, T07, T08, T11, T24, T29, T32, T35. |
| CA-04 — Edición por sección, salidas y tratamientos. | T12, T18, T19, T21, T23, T24, T29, T35. |
| CA-05 — Profesión fuera del cuestionario y avance compatible. | T01, T05, T10, T12, T14, T24, T25, T30, T37. |
| CA-06 — Seis pasos, ofrecimiento único y acceso voluntario. | T12, T17, T25, T27, T30, T35. |
| CA-07 — Cuentas existentes y persistencia. | T02, T08, T12, T30, T35. |
| CA-08 — Fallos, concurrencia y recuperación sin duplicados. | T05, T06, T09, T10, T18, T19, T29, T36. |
| CA-09 — Validaciones, autorización, CSRF y aislamiento de sesión. | T04, T07, T11, T15, T20, T28, T31, T37. |
| CA-10 — Resumen, recordatorio y conservación de documentos/historial. | T12, T16, T27, T30, T35, T37. |
| CA-11 — Presentación, estados y accesibilidad. | T21, T22, T23, T24, T25, T26, T28, T31, T32, T38. |
| CA-12 — Evidencia, documentación y revisiones. | T33, T34, T35, T36, T37, T38, T39, T40, T41, T42, T43, T44. |

## 10. Estado de preparación

Preparadas 44 tareas pendientes desde las dos fuentes aprobadas, sin introducir
decisiones ni identificar una decisión necesaria ausente para este desglose.
Las dependencias permiten revisar el orden y la matriz cubre los doce criterios;
la evidencia de ejecución se añadirá únicamente tras una implementación autorizada.

La preparación actual solo modifica documentación. No se han implementado tareas,
añadido dependencias, ejecutado migraciones ni realizado controles de aplicación.
La aprobación de spec y plan autoriza preparar este documento, no ejecutarlo.
La [revisión del SDD completo](plan.md#6-revisión-del-diseño-sdd-completo--2026-11-11)
por `technical-reviewer` terminó sin hallazgos, bloqueos ni decisiones necesarias
pendientes. Las tareas permanecen en borrador hasta la revisión humana
correspondiente; esta revisión técnica no autoriza implementarlas.

Comprobación documental del principal, 2026-11-11: siete Markdown UTF-8/LF sin
espacios finales, 246 enlaces locales y 53 anclas válidos; T01–T44 consecutivas
y sin marcar, todas con resultado observable. Las 109 dependencias apuntan a
tareas anteriores, no forman ciclos y todas confluyen en T44. Se comprobó la
cobertura de CA-01–CA-12 y la conservación de los cuerpos aprobados de la spec
y el plan; `git diff --check` correcto. Estos resultados solo acreditan la
preparación documental, no la ejecución de las tareas.

## 11. Aprobación e implementación — 2026-11-11

El usuario indica «feat014 aprobada, marcala e implemetnala». Quedan aprobadas
las tareas y autorizada su implementación desde spec y plan aprobados, después
de la revisión independiente del SDD sin hallazgos (plan §6). Esta aprobación
no sustituye la revisión final ni cierra la feature. Trabajo en la rama
`codex/FEAT-014-ampliacion-perfil-personal`, conservando los cambios documentales
previos de preparación.

## 12. Evidencia de implementación — 2026-11-11

Implementados `Profile.profession`, revisión de sección y migración aditiva
`profiles.0002`, sin cambiar `STEPS` ni la restricción de avance. El snapshot
incluye `profession` paralelo a `steps`; el comando privado conserva validación,
CSRF, `no-store`, bloqueo por cuenta, transacción, versión y digest de operación.
Los seis comandos existentes conservan sus contratos y efectos sobre el recorrido.

React mantiene un coordinador junto a la sesión y separa `/perfil`,
`/perfil/editar/:section` y `/perfil/configuracion`. Los intentos y borradores
identifican sección y destino; profesión no ocupa un índice del cuestionario.
Consulta y editores no consumen ofrecimiento. Guardar vuelve al perfil y salir
con cambios permite guardar, descartar o seguir editando. El dashboard distingue
consulta de configuración y vuelve a leer lo confirmado. Marca, K2D y variables
visuales existentes, con paneles adaptables, sin dependencias ni lockfiles nuevos.

### Controles ejecutados

Desde la raíz, con los servicios Compose y recursos de pruebas separados:

```sh
docker compose --profile test run --rm tests sh -c "ruff check . && ruff format --check . && python manage.py check --database default && pytest -q"
docker compose run --rm backend python manage.py makemigrations --check --dry-run
docker compose run --rm backend python manage.py migrate --check
docker compose run --rm backend uv sync --locked
docker compose exec frontend sh -c "pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build"
```

- Backend: análisis y formato correctos (102 archivos), Django sin incidencias,
  **274 pruebas correctas en 122,15 s**. Dentro de ellas, **72 pruebas de perfiles**,
  comprobadas también aisladamente en 30,70 s. Incluyen migración desde perfiles
  previos, inicialización de base desde cero, rollback, Unicode, retiro, versiones,
  concurrencia con conexiones PostgreSQL independientes, sesión/CSRF y aislamiento.
- Migraciones: ninguna diferencia pendiente; `migrate --check` correcto. Aplicada
  `profiles.0002` en desarrollo con `python manage.py migrate --noinput`, sin borrar
  datos ni modificar migraciones anteriores. `uv sync --locked` correcto.
- Frontend final: análisis, formato, tipos y build correctos; **172 pruebas** en
  ocho archivos, incluidas **49 de perfil**, en 8,01 s. Se conservan regresiones
  de navegación, acceso, dashboard, documentos, procesamiento e historial.
- El build de preview se generó dentro de su contenedor antes de servirlo. Se
  comprobó su integración y se detuvo el proceso temporal al finalizar.
- `git diff --check` correcto; cambios en la rama de la feature, conservando la
  preparación documental previa. Sin commit, publicación, integración ni despliegue.

Iteraciones de verificación: el primer análisis Python detectó formato pendiente
antes de ejecutar pytest, corregido con Ruff. La primera suite frontend dejó dos
expectativas antiguas del dashboard (destinos y contenedor), actualizadas al nuevo
contrato. Otra ejecución detectó que el simulador HTTP no recortaba profesión;
se corrigió el simulador y pasó la suite. La comprobación de tipos inicial detectó
la nueva revisión ausente del fixture y el estrechamiento del destino, corregidos.
Posteriormente se comprobaron barra final en rutas y rechazo de sesión al guardar;
la última ejecución completa del frontend indicada arriba incluye esas regresiones.
Estos fallos iniciales no se presentan como ejecuciones satisfactorias.
La revisión de la evidencia detectó que el primer bucle de capturas de desarrollo
aplicó el viewport a otra pestaña: el JSON repetía 1280 y las tres imágenes
etiquetadas como 360 tenían 1280 px. Se repitieron las seis combinaciones de
desarrollo con la pestaña seleccionada y comprobación explícita del ancho antes
de capturar; se sustituyeron esas capturas y mediciones por las reales. No se
modificaron los bitmaps para simular otro tamaño.

### Integración y cobertura por criterio

[Capturas, mediciones y recorrido HTTP reproducible](../../../docs/evidence/FEAT-014/README.md).
Datos ficticios, desarrollo y preview locales, navegador integrado en macOS.

| Criterio | Evidencia obtenida |
|---|---|
| CA-01 | Vitest: vista general en los cuatro estados, rutas y barras finales; navegador: entrada directa, recarga, enlaces y Atrás/Adelante. |
| CA-02 | Veinte entradas en DOM; cuatro entradas y texto largo en navegador, estados negativos/desconocidos, procedencia/fechas; API compara avance y marcas sin cambios. |
| CA-03 | PostgreSQL: alta/corrección/retiro, Unicode de 100 puntos de código, recorte, exceso/tipos inválidos; frontend y navegador: edición, límite y presentación declarada. |
| CA-04 | Editores reutilizan formularios; Vitest y navegador cubren guardar, cancelar y decisiones pendientes; tratamientos independientes y atómicos en regresiones PostgreSQL y DOM. |
| CA-05 | Comparaciones en los cuatro estados y restricciones de base; profesión no cambia recorrido ni ofrecimiento. Editor existente conserva avance y completado. |
| CA-06 | Seis pasos, ofrecimiento único, reanudación y regresiones automatizadas; cuenta nueva real en preview: presentación, guardado, omisión y reingreso sin repetición. |
| CA-07 | Prueba de migración compara filas, respuestas, revisiones y marcas; profesión vacía. UI confirma recarga/reingreso; inicialización desde cero mediante pytest. |
| CA-08 | Rollback y concurrencia PostgreSQL; Vitest simula transporte perdido, consulta fallida, conflicto, validación y CSRF sin reenvíos; dos pestañas reales muestran conflicto y recuperación. |
| CA-09 | Sesión y CSRF reales con dos cuentas y anonimato; sin privilegios por profesión, sin campos de titular admitidos; Vitest retira borradores/DOM, resultados tardíos y rechazo al guardar. |
| CA-10 | Regresiones del dashboard y comparación HTTP de antecedentes, marcas y listados; código documental/extracción/historial sin modificaciones. Los listados de las cuentas manuales estaban vacíos. |
| CA-11 | Doce combinaciones de vistas/ancho/servidor con ancho desplazable igual al viewport, capturas y teclado; foco, etiquetas, error y lectura completa. No acredita dispositivos físicos. |
| CA-12 | Módulos, navegación, índices, roadmap y changelog actualizados; evidencia real y simulada diferenciada; revisión independiente y cierre humano en las secciones siguientes. |

### Límites

No se ejecutó Windows ni matriz de teléfonos/navegadores físicos; conserva el
diferimiento del roadmap. La pérdida de respuesta se simula en Vitest y los
fallos de persistencia en PostgreSQL; no se afirma haber cortado la red real del
navegador. Las mediciones y el teclado no equivalen a auditoría exhaustiva de
accesibilidad ni restauración real desde caché de navegación. La feature queda
para revisión final del usuario; no está cerrada por la autorización inicial.

## 13. Revisión técnica independiente de implementación

El agente configurado `technical-reviewer` inspeccionó directamente el SDD,
constitución, cambios tracked frente a `a404a75` y archivos nuevos de backend,
frontend, migración, pruebas, sesión/HTTP/salud pertinentes y documentación/evidencia.
Resultado final: **sin hallazgos demostrables pendientes ni bloqueos técnicos**.
No identificó decisiones humanas indispensables ni mejoras adicionales necesarias.

Confirmó por inspección la separación de profesión y cuestionario, transacción,
bloqueo por cuenta, revisión y digest, titularidad desde sesión, validación, CSRF,
`no-store`, recuperación y ausencia de reenvíos automáticos. Leyó las pruebas de
migración, persistencia, concurrencia, aislamiento y los recorridos frontend;
los resultados de 274/172 pruebas son evidencia ejecutada por el principal, no
por el revisor.

Observación resuelta: discrepancia de las capturas/mediciones desarrollo360,
descrita en §12. El principal repitió la verificación, sin editar bitmaps; el
revisor reinspeccionó las tres imágenes móviles y las doce combinaciones JSON,
confirmando la corrección. También se ajustó la expresión del README a «SDD
aprobado e implementación autorizada» para distinguir autorización y aceptación.
No se requirieron cambios de código tras esta revisión ni repetir suites por
una corrección exclusivamente de evidencia y documentación.

El revisor no editó ni ejecutó suites, builds, servicios o migraciones; permisos
heredados, sin sandbox independiente de solo lectura. Conserva límites de red
simulada, listados manuales vacíos, plataformas diferidas y accesibilidad parcial.
Su informe no cierra la feature ni garantiza ausencia de defectos.

Comprobación documental final del principal: 11 Markdown UTF-8/LF sin espacios
finales, 279 enlaces locales y 58 anclas correctos; `git diff --check` correcto.
Doce combinaciones únicas de servidor/vista/ancho: ancho JPEG, viewport y ancho
desplazable coinciden. Capturas móviles de desarrollo a 360 px reinspeccionadas.

## 14. Entrega para revisión final — 2026-11-11

Implementación y evidencia disponibles en la rama de FEAT-014, con revisión
independiente concluida y sin hallazgos pendientes. T01–T43 verificadas; T44
permanece pendiente de la revisión final del usuario y de registrar su decisión.
La aprobación inicial autoriza implementar, no sustituye esta aceptación final.
No se realizó commit, publicación, integración ni despliegue.

## 15. Revisión final y cierre — 2026-11-11

Tras recibir la implementación, sus resultados y la revisión independiente sin
hallazgos pendientes, el usuario solicita «marca la feature y haz los commit».
Se registra la aceptación final y la autorización para marcar FEAT-014 como
completada y crear los commits locales de su implementación y documentación.

T01–T44 completadas. Se mantienen los resultados y límites de §12–§13; esta
actualización de cierre es documental y no modifica comportamiento ni requiere
repetir pruebas de aplicación. El roadmap y los índices reflejan el cierre.
La solicitud no autoriza publicación, integración en `main` ni despliegue.
