# FEAT-020 — Tareas de avatar de perfil elegible

Estado: Aprobado; 16/16 tareas completadas, con cierre aprobado por el usuario.
Fecha de preparación: 2026-11-17.
Fuentes exclusivas: [spec.md](spec.md) y [plan.md](plan.md), aprobados por el
usuario el 2026-11-17.
Aprobación de las 16 tareas: Usuario, 2026-11-17; sección 7.
Revisión final y cierre: Usuario, 2026-11-23; sección 14.
Commit y publicación de la rama autorizados por el usuario el 2026-11-18;
sección 13. Las secciones fechadas conservan su contexto histórico.

## 1. Condiciones de ejecución

Las **16 tareas** agrupan resultados relacionados y comprobables; sus
subcomprobaciones no son casillas adicionales. El estado de ejecución se registra
en sus casillas y en la evidencia de la sección 8.
Preparar el desglose o revisar el diseño no ejecuta las tareas de implementación.

Conservar alcance, catálogo, contrato y enfoque aprobados; no añadir dependencias
ni modificar lockfiles. Usar cuentas ficticias y recursos aislados, sin documentos
personales ni bases operacionales. La migración prevista es aditiva y no altera
datos de salud, profesión, avance u ofrecimiento del cuestionario.

Antes de solicitar aprobación para implementar, delegar al `technical-reviewer`
la revisión de spec, plan y tareas, con informe y tratamiento registrados en
el plan. Esta revisión de diseño no completa T15, que corresponde al código y
evidencia futuros. T16 requiere la revisión final real del usuario; no se cierra
la feature por completar la implementación. No se presuponen autorizaciones de
commit, publicación, integración o despliegue.

## 2. Persistencia y API privada

Fuentes: plan §2, etapas 1–2 y 5; spec §4 y CA-02–CA-05.

- [x] **T01 — Añadir preferencia y revisión persistentes.**
  Dependencias: ninguna.
  Resultado observable: `Profile.avatar` admite únicamente `default`, `man`,
  `woman`, `doctor_man` y `doctor_woman`, con valor inicial neutro y restricción
  en base de datos. `SECTIONS` y la restricción de `StepRevision` admiten avatar;
  `STEPS` conserva sus seis pasos. La migración aditiva actualiza perfiles
  existentes sin crear perfiles/revisiones para cuentas que no los tienen.

- [x] **T02 — Comprobar migración conservadora en PostgreSQL aislado.**
  Dependencias: T01.
  Resultado observable: prueba desde el esquema anterior con cuentas con/sin
  perfil confirma avatar neutro, catálogo restringido y revisiones existentes
  conservadas, sin cambios de profesión, salud, avance u ofrecimiento. El estado
  de migraciones queda alineado con los modelos; no se aplica a datos personales.

- [x] **T03 — Incorporar snapshot y guardado transaccional de avatar.**
  Dependencias: T01.
  Resultado observable: lecturas y comandos existentes devuelven el bloque
  paralelo `avatar` con datos y metadatos aprobados; leer sin perfil devuelve
  neutro sin escribir. `save_avatar` valida catálogo y reutiliza bloqueo de
  cuenta, transacción y revisión de sección, con digest y UUID. Repetición
  compatible no duplica efectos; versión antigua o reutilización incompatible
  produce 409. Guardar/restablecer no cambia cuestionario ni otras secciones.

- [x] **T04 — Exponer el endpoint privado y su validación estricta.**
  Dependencias: T03.
  Resultado observable: `POST /api/profile/avatar/` recibe versión entera real
  no negativa, UUID y `data: {avatar: opción}`, y devuelve snapshot confirmado.
  Rechaza campos extra, ausentes, nulos, tipos incorrectos, URL, vacío y opciones
  desconocidas. `default` restablece explícitamente. Titular de `request.user`,
  sesión/CSRF/JSON, `no-store` y errores en español siguen el recorrido existente;
  `/steps/avatar/` es inválida. Proyecciones ajenas conservan sus contratos.

- [x] **T05 — Verificar contrato, aislamiento e independencia por sección.**
  Dependencias: T02, T03, T04.
  Resultado observable: pytest/PostgreSQL cubre catálogo completo y rechazo
  estricto, lecturas sin escrituras, cuentas con/sin perfil, sesión y CSRF reales,
  ausencia de datos de otra cuenta e intento de indicar titular en el cuerpo.
  Guardado, restablecimiento, repetición compatible/incompatible y conflicto
  concurrente conservan datos y revisiones coherentes. Avatar y otra sección
  usan sus versiones sin conflictos cruzados. Descubrimiento, detalle ajeno,
  vista previa de salud y Compartición no incorporan avatar ni nuevos permisos.

## 3. Cliente, coordinación e interfaz

Fuentes: plan §2, etapas 3–4; spec §4 y CA-01–CA-03, CA-05–CA-07.

- [x] **T06 — Ampliar tipos y parser del snapshot privado.**
  Dependencias: T04.
  Resultado observable: `EditableSection`, `Data`, `Profile`, `savedSection`
  y parser incorporan avatar, con catálogo y metadatos validados. Lectura o
  respuesta de comando con bloque ausente/inválido falla sin inventar neutro.
  Se actualizan fixtures y consumidores afectados; `STEPS` no incluye avatar.

- [x] **T07 — Integrar editor, guardado y recuperación en useProfile.**
  Dependencias: T06.
  Resultado observable: `/perfil/editar/avatar` carga la revisión y crea un
  borrador en memoria; guarda en `avatar/` y vuelve a `/perfil` al confirmar.
  Cancelar/salir conserva guardar, descartar o seguir editando. Reutiliza UUID,
  versión y `privateWrite`; resultado incierto se reconcilia por lectura,
  operación y revisión, sin reenvío automático. Conflicto conserva borrador y
  exige recuperar vigente; fallo de reconciliación bloquea hasta consulta
  explícita. Renovación CSRF, filtrado por cuenta/sesión/ubicación, descarte de
  respuestas obsoletas y retirada de estado al cambiar cuenta/logout/pagehide
  impiden atribuir avatar, borrador o navegación a otra cuenta.

- [x] **T08 — Crear catálogo gráfico local reutilizable.**
  Dependencias: T06.
  Resultado observable: `ProfileAvatar` en Perfiles dibuja SVG tipados para
  Hombre, Mujer, Doctor y Doctora; conserva la silueta actual para `default`.
  Bustos coherentes y variantes médicas con bata y estetoscopio distinguibles
  al tamaño del header. Dibujos decorativos sin scripts, referencias externas,
  emojis dependientes del sistema, servicios externos o dependencias nuevas.

- [x] **T09 — Añadir tarjeta y selector accesibles en Mi perfil.**
  Dependencias: T07, T08.
  Resultado observable: tarjeta «Avatar» presenta elección confirmada y acción
  hacia el editor, separada de antecedentes y sus etiquetas clínicas. Editor
  con vista previa ampliada, fieldset, radios nativos etiquetados para las cuatro
  opciones y «Usar icono predeterminado», ayuda sobre elección visual, guardar
  y cancelar. Representa carga, selección, guardado, conflicto y error; no añade
  paso al cuestionario ni deduce profesión/género o acredita permisos. Estilos
  existentes y foco visible mantienen uso con teclado y ancho adaptable.

- [x] **T10 — Mostrar únicamente la elección confirmada en el header.**
  Dependencias: T08, T09.
  Resultado observable: dashboard reemplaza `ProfileIcon` por el componente
  compartido desde el snapshot vigente de `useProfile`, sin otra consulta ni
  reflejar borradores. Al regresar al inicio reconsulta como hasta ahora.
  Durante carga/error puede mostrar el acceso neutro sin afirmar ausencia de
  elección; mantiene el estado de lectura visible. Conserva enlace «Mi perfil»,
  descripción de cuenta, bloqueo y funcionamiento de búsqueda/menú/logout.

- [x] **T11 — Verificar edición, recuperación, sesión y regresiones frontend.**
  Dependencias: T06, T07, T09, T10.
  Resultado observable: Vitest/Testing Library cubre cuatro opciones, vista
  previa sin guardar en header, guardado, cancelación, decisiones con cambios,
  restablecimiento y regreso a Inicio. Incluye lectura fallida, avatar inválido
  o ausente en GET y snapshots de comandos —incluido ofrecimiento—, error de
  guardado, respuesta perdida con/sin confirmación, reconciliación fallida,
  conflicto de dos vistas y CSRF sin reenvío. Cambio de cuenta/logout/pagehide
  y respuestas tardías no trasladan estado ni navegación. Radios, etiquetas,
  teclado, bloqueos y cuestionario sin nuevo paso quedan comprobados.

## 4. Verificación integrada y entrega

Fuentes: plan §2, etapa 5; spec CA-01–CA-07 y reglas de revisión del proyecto.

- [x] **T12 — Comprobar persistencia y concurrencia en el recorrido real.**
  Dependencias: T05, T11.
  Resultado observable: con cuentas ficticias en entorno aislado, se recorren
  las cuatro variantes y el restablecimiento, recarga, logout/login, segunda
  sesión del titular y cambio a otra cuenta. Dos pestañas comprueban conflicto
  con recuperación explícita; no se exige actualización en vivo. Recrear los
  servicios conservando los volúmenes aislados mantiene la preferencia y datos
  previos. Se registra evidencia verificable sin usar datos operacionales.

- [x] **T13 — Verificar presentación adaptable y accesibilidad en navegador.**
  Dependencias: T12.
  Resultado observable: en desarrollo y preview, a 360 y 1280 px, selector y
  header muestran dibujos reconocibles, foco, selección, estados y bloqueos
  legibles sin desbordamiento. Teclado permite operar el selector y el enlace
  de perfil; búsqueda, menú y logout siguen utilizables. Capturas y resultados
  ficticios se registran en evidencia de FEAT-020, con límites de compatibilidad.

- [x] **T14 — Completar controles y documentación de funcionamiento.**
  Dependencias: T05, T11, T12, T13.
  Resultado observable: se ejecutan los controles existentes del README
  pertinentes: Ruff, check Django, comprobación de migraciones y pytest en
  PostgreSQL aislado; lint, formato, tipos, Vitest y build frontend. Evidencia
  identifica comandos reales, resultados, fallos y limitaciones. Perfiles,
  Dashboard, navegación, roadmap, índices, changelog y tareas reflejan lo
  implementado, sin afirmar cierre o aprobaciones todavía no recibidas.

- [x] **T15 — Obtener revisión técnica independiente de implementación.**
  Dependencias: T14.
  Resultado observable: `technical-reviewer` contrasta código, pruebas y
  evidencia con el SDD aprobado; entrega informe sin modificar archivos.
  Se registran alcance, hallazgos y tratamiento en estas tareas. Correcciones
  dentro del alcance se verifican y vuelven a revisar cuando corresponda;
  hallazgos críticos/altos se resuelven antes de avanzar y decisiones relevantes
  o aceptación de riesgos corresponden al usuario. No sustituye revisión final.

- [x] **T16 — Presentar revisión final y registrar el cierre del usuario.**
  Dependencias: T15.
  Resultado observable: entrega de criterios/evidencia, cambios y límites al
  usuario, con documentación vigente. Se completa solo tras revisión final y
  cierre expresamente aprobados, registrando fecha y actualizando estado global.
  Commits, publicación, integración y despliegue requieren sus autorizaciones;
  esta tarea no las presupone ni cierra FEAT-019.

## 5. Matriz de cobertura

| Criterio | Implementación | Verificación y entrega |
|---|---|---|
| CA-01 | T06–T09 | T11–T16 |
| CA-02 | T01, T03, T06, T07, T10 | T02, T05, T11–T16 |
| CA-03 | T01, T03, T04, T08–T10 | T05, T11–T16 |
| CA-04 | T01, T03, T04 | T02, T05, T14–T16 |
| CA-05 | T03, T04, T07, T09 | T05, T11, T12, T14–T16 |
| CA-06 | T06, T07, T10 | T11, T12, T14–T16 |
| CA-07 | T08–T10 | T11, T13–T16 |

## 6. Estado de preparación

Al preparar este documento, spec y plan estaban aprobados y las 16 tareas
estaban pendientes. La revisión independiente del SDD completo quedó sin
hallazgos en plan §7; no ejecutó tareas ni autorizó por sí misma implementar.
La aprobación posterior real se registra en la sección 7.

## 7. Aprobación e implementación autorizada — 2026-11-17

El usuario indica «apruebo, implementalo» después de recibir las 16 tareas y
el resultado de revisión independiente del SDD completo. Se registran aprobación
de todas las tareas y autorización expresa de implementar y verificar. Los
apartados de preparación conservan su contexto histórico; el cierre final,
commits, publicación, integración y despliegue siguen sin autorización.

## 8. Evidencia de implementación — 2026-11-17

T01–T14 completadas. Implementados catálogo persistente con restricción,
revisión independiente de avatar, API privada estricta y recuperación existente,
selector accesible y dibujos SVG locales compartidos con el header. El
cuestionario conserva sus seis pasos, los antecedentes sus datos y las
proyecciones ajenas sus campos previos. Sin dependencias o lockfiles nuevos.

| Tareas | Evidencia y resultado |
|---|---|
| T01–T05 | `profiles.0005_profile_avatar`, servicios/serializers/vista y pruebas de avatar, migración, concurrencia, aislamiento e idempotencia. Suite backend completa: **618 correctas**, Ruff, formato, check Django y ausencia de migraciones sin generar. |
| T06–T11 | Tipos/parser, `useProfile`, `ProfileAvatar`, editor y dashboard. Suite frontend completa final: **321 correctas** en quince archivos; lint, formato, tipos y build correctos. Dos casos adicionales comprueban respuesta tardía tras cambiar cuenta o cerrar sesión. |
| T12 | Ensayo real con dos cuentas ficticias en `medlink-feat020`: variantes, recarga, logout/login, cambio de cuenta, dos sesiones en conflicto y recuperación offline. Snapshots iguales tras recrear base/API/UI/preview conservando su volumen exclusivo. |
| T13 | Ocho mediciones de selector/header en desarrollo/preview a 360/1280 px; sin desbordamiento ni errores JavaScript. Teclado/foco y navegación conservados. Capturas inspeccionadas; ajuste de la opción neutra a una fila completa. |
| T14 | [Evidencia reproducible](../../../docs/evidence/FEAT-020/README.md), [controles](../../../docs/evidence/FEAT-020/controls.json), [ensayo](../../../docs/evidence/FEAT-020/integration.json) y [persistencia](../../../docs/evidence/FEAT-020/persistence.json). Funcionamiento de Perfiles/Dashboard, navegación, índices, changelog y roadmap actualizados. |

Comandos completos, intentos fallidos y límites constan en la evidencia. Primera
corrida de Perfiles: 262 correctas y una comparación histórica fallida por el
nuevo campo; adaptada junto a otra comparación histórica. Primer typecheck de
pruebas nuevas rechazó una opción de consulta; corregida. Una invocación que
no filtró Vitest ejecutó toda la suite con quince procesos: 314 correctas y
cinco fallidas. Sin modificar pantallas/pruebas ajenas, la repetición con dos
procesos pasó 319; tras dos casos adicionales, 321. El primer ensayo de
navegador agotó una espera del header sin causa de producto acreditada; el
recorrido completo posterior pasó. No se ocultan esos intentos ni se atribuyen
sus resultados a una corrección no demostrada.

Tras el ajuste visual final pasaron 75 pruebas afectadas y controles/build;
la corrida final completa frontend con los casos adicionales volvió a pasar.
Las herramientas Python del ensayo pasan Ruff y el script de navegador pasa
comprobación de sintaxis. `git diff --check` correcto. La migración aditiva
se aplicó también al entorno local existente: plan comprobado, únicamente
`profiles.0005_profile_avatar` pendiente, aplicación correcta y `migrate --check`
correcto; sin inspeccionar ni usar datos locales para pruebas.

Compatibilidad verificada en macOS/Chromium 158.0.8127.18 con datos ficticios;
Windows, dispositivos físicos y matriz diferida permanecen fuera de esta
evidencia. No se promete sincronización en vivo entre pestañas. T15 quedó
completada con el informe de la sección 9; T16 conserva pendiente la aprobación
final del usuario. No se han hecho commits, publicación, integración o despliegue.

## 9. Revisión independiente de implementación — 2026-11-17

Delegada al agente configurado `technical-reviewer`, seleccionado por su tipo
en un contexto nuevo, con acceso al SDD, diff contra `main` (`37389e1`),
archivos nuevos sin seguimiento, controles ejecutados, intentos fallidos y
límites. Inspeccionó backend, migración, frontend, coordinadores, contratos
ajenos, pruebas, documentación, herramientas, evidencia y cuatro capturas
representativas, además de las salidas finales temporales.

Informe: **sin hallazgos confirmados ni bloqueos técnicos**, decisiones
necesarias o solicitudes de evidencia adicional. Confirmó coherencia con el
SDD, preferencia privada con catálogo/revisión independientes, integridad y
recuperación, descarte de respuestas obsoletas y controles accesibles. Consultó
los resultados aportados de 618 pruebas backend y 321 frontend correctas,
controles/build, ensayo y persistencia; no los ejecutó por sí mismo.

Los intentos anteriores fallidos conservan causas parcialmente inciertas; las
repeticiones satisfactorias no demuestran su origen. Sugerencia opcional del
revisor: conservar salidas completas de intentos fallidos si vuelven a ocurrir;
la evidencia actual mantiene sus resúmenes y no reconstruye logs inexistentes.
No hubo defectos que corregir ni riesgos nuevos que aceptar. El revisor operó
por inspección sin editar ni ejecutar suites, builds, servicios o migraciones;
su sandbox heredado no es un aislamiento técnico propio de solo lectura.

**15/16 tareas completadas.** Implementación y documentación disponibles para
la revisión final del usuario. T16 permanece pendiente; no se registra cierre
por inferencia, ni autorización de commit, publicación, integración o despliegue.

## 10. Pulido visual del perfil — 2026-11-17

El usuario solicita retirar de las tarjetas del perfil los mensajes repetidos
«Declarado por ti» y su actualización. Se registra su autorización directa de
este ajuste de presentación, posterior al diseño de FEAT-005/014, sin otra
ronda SDD ni cierre de features. La captura personal solo se usa como referencia
en la conversación; no se incorpora al repositorio ni a los ensayos.

Retirado el bloque de declaración/fecha del componente `Review`, compartido
por Mi perfil y la revisión del cuestionario. Se conserva el aviso general
único y los estados/datos de cada respuesta. No se alteran modelos, contratos,
persistencia, metadatos o permisos. Adaptadas las dos expectativas existentes
de presentación y el nombre de una prueba; las comprobaciones confirman que
fuente y fechas siguen en los datos guardados.

Verificación posterior: **64 pruebas del perfil correctas**, lint, formato,
tipos y build correctos; `git diff --check` correcto. Cuatro mediciones de
navegador a 360/1280 px en desarrollo/preview comprueban siete tarjetas con
siete controles de edición, cero líneas repetidas o fechas en las tarjetas,
un aviso general y ausencia de desbordamiento/errores JavaScript. Metadatos
ficticios confirmados en la API. [Resultados](../../../docs/evidence/FEAT-020/profile-cleanup.json)
y capturas en la evidencia. No se repite backend o la suite completa porque
el cambio solo elimina presentación y adapta sus pruebas existentes.

Seguimiento independiente completado por `technical-reviewer`, comparando los
dos archivos con las copias previas al pulido en `/private/tmp`, sin repetir
la revisión completa contra main. Inspeccionó código, pruebas, documentación,
salidas, evidencia y dos capturas representativas; **sin hallazgos ni bloqueos**,
preguntas necesarias o mejoras opcionales relevantes. Consideró proporcionales
los controles afectados y confirmó que los 618/321 anteriores corresponden a
la entrega previa. No ejecutó comprobaciones ni modificó archivos; conserva
el sandbox heredado, sin aislamiento técnico propio de solo lectura.
Se mantienen 15/16 tareas; revisión final del usuario y cierre pendientes.

## 11. Diseño de ficha personal de salud — 2026-11-18

El usuario solicita cambiar Mi perfil de cuadrados separados a un diseño de
ficha médica y aporta una referencia de portapapeles. Se registra autorización
directa del ajuste visual sobre las capacidades existentes, sin nuevas reglas
de datos, etapas SDD o cierre. Las capturas personales se consultan únicamente
en la conversación; no se copian ni se usan datos reales en los ensayos.

La vista general ahora es una sola hoja con cabecera y avatar, grupo de datos
personales y grupo de antecedentes. Siete filas con separadores muestran todos
los datos y estados previos, con «Editar» y nombres accesibles específicos.
Usuario, visibilidad, vista previa y recordatorio del cuestionario se sitúan
en un pie compacto; cambiar avatar permanece en la cabecera. El portapapeles
es un SVG decorativo local. Se retiraron estilos de los paneles sustituidos,
sin cambiar modelos, contratos, coordinadores, dependencias o lockfiles.
Editores y cuestionario conservan su composición; la revisión del cuestionario
mantiene su orden de seis pasos y la retirada previa de metadatos repetidos.

Controles: **109 pruebas afectadas correctas** (ProfilePage, DiscoveryPage y
VisibilityPage), lint, formato, tipos y build. La primera comprobación del
diseño pasó las 64 pruebas de ProfilePage; después de los ajustes de estilo
se amplió la comprobación a las vistas que comparten CSS. No se añadieron
pruebas que solo reproduzcan la presentación ni se repitió backend.

[sheet.json](../../../docs/evidence/FEAT-020/sheet.json) registra seis mediciones:
desarrollo/preview a 360/1280 px y casos simulados de textos largos/veinte
entradas y datos ausentes a 360 px, sin desbordamiento ni errores JavaScript.
Se comprobaron edición por teclado y cancelación, gestión de usuario,
visibilidad, vista previa y avatar; el snapshot real ficticio permaneció igual
tras los recorridos de consulta. Los casos largos/vacíos interceptan solo la
respuesta de lectura en navegador, sin guardar datos simulados en backend.
Capturas inspeccionadas y comandos en la evidencia. `git diff --check` correcto.

Seguimiento independiente del ajuste por `technical-reviewer`: comparó TSX y
CSS con las copias previas, comprobó que las pruebas no cambiaron y examinó
documentación, evidencia, script, logs y cuatro capturas representativas.
Sin defectos funcionales, de privacidad o accesibilidad confirmados. Señaló
**REV-SHEET-01, baja**: el apartado de presentación de Perfiles aún describía
como vigente la distribución anterior en dos columnas. Corregido para distinguir
esa composición histórica de la ficha actual; sin necesidad de repetir pruebas
de aplicación por una aclaración documental.

Confirmó controles y resultados aportados de 109 pruebas, seis mediciones,
navegación y snapshot igual, distinguiendo los escenarios simulados. No ejecutó
controles ni modificó archivos; conserva sandbox heredado sin aislamiento
técnico propio. Seguimiento de inspección de la corrección documental:
**REV-SHEET-01 resuelto**, sin nuevos hallazgos ni observaciones pendientes;
el revisor confirmó la distinción entre ficha vigente y composición histórica.
Se mantienen 15/16 tareas, con revisión final y cierre pendientes.

## 12. Retirada del rótulo de información ingresada — 2026-11-18

El usuario solicita retirar «Información ingresada» porque prefiere ver
directamente la información. Autorización directa de un ajuste visual sobre
la ficha existente; captura personal no incorporada al repositorio ni usada
como dato de ensayo. `SectionReview` omite el texto de estado `provided` y
el margen superior redundante de la lista. Afecta alergias, condiciones,
medicamentos y otras terapias en Mi perfil y revisión del cuestionario.
Los estados sin responder, desconocido y declaración negativa permanecen
explícitos. Datos, contratos, guardados, edición y permisos no cambian.

Pasaron **64 pruebas existentes de ProfilePage**, lint, formato, tipos y build.
No se añadieron pruebas que repliquen este detalle de presentación ni se
repitieron backend o suites completas. [provided-label.json](../../../docs/evidence/FEAT-020/provided-label.json)
registra cuatro mediciones de desarrollo/preview a 360/1280 px, con lecturas
ficticias simuladas: cero rótulos, cuatro entradas visibles, estados desconocido
y negativo presentes y ausencia de desbordamiento/errores JavaScript. La revisión
del cuestionario también muestra las entradas directamente. El snapshot real
ficticio es igual antes/después; no se guardan datos simulados en el servidor.
Capturas y comandos en la evidencia. `git diff --check` correcto.

Seguimiento por `technical-reviewer` de la comparación acotada, documentación,
controles, script y dos capturas: **sin hallazgos ni bloqueos técnicos**,
preguntas o mejoras necesarias. Confirmó la conservación de entradas y estados
sin datos, resultados de las 64 pruebas y ensayo, distinguiendo lecturas
simuladas. No ejecutó controles ni modificó archivos; sandbox heredado sin
aislamiento técnico propio. Se mantienen 15/16 tareas; revisión final del
usuario y cierre pendientes.

## 13. Commit y publicación de rama autorizados — 2026-11-18

El usuario indica «vamos a hacer commit de los cambios a github». Se registra
autorización de crear el commit de FEAT-020 con los ajustes visuales del perfil
y publicar la rama `codex/FEAT-020-avatar-perfil` en `Seyth382/MEDLINK`.
La revisión final y el cierre de T16 permanecen pendientes; no se infiere
autorización de integración o despliegue.

Preparación de publicación: diff sin errores de whitespace, archivos nuevos
limitados al alcance y revisión de patrones de claves/tokens sin coincidencias.
No se agregan capturas personales. El remoto `main` coincide con la base
`37389e1` y la rama de feature todavía no existe en origen al comprobarla.
Se conserva la evidencia ejecutada de implementación y seguimientos, incluida
la última comprobación de 64 pruebas del perfil, controles/build y revisión
independiente sin hallazgos. No se repiten suites por registrar la autorización
o preparar Git; no hay cambios nuevos de código en esta etapa.

## 14. Revisión final y cierre — 2026-11-23

El usuario confirma que FEAT-019 y FEAT-020 ya están revisadas y solicita
marcarlas como cerradas. Se registra hoy la aprobación final expresa de
FEAT-020 y se completa T16: **16/16 tareas completadas**.

Se conservan los resultados y límites de las verificaciones y las revisiones
técnicas independientes anteriores, sin hallazgos pendientes. El cierre incluye
el alcance implementado y sus ajustes posteriores documentados en estas tareas.
No se repiten pruebas de aplicación por este registro exclusivamente documental.
Actualizados especificación, plan, roadmap, índices y registro de cambios.

La integración previa en `main` está comprobada en el historial local mediante
el PR #18, commit `993c214`. Este cierre no inicia la fase 6
ni autoriza un despliegue o nuevas operaciones de Git.
