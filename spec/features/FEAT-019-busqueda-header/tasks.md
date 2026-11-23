# FEAT-019 — Tareas de búsqueda de usuarios desde el header

Estado: Aprobado; 18/18 tareas completadas, con cierre aprobado por el usuario.
Fecha de preparación y compactación: 2026-11-16.
Fuentes exclusivas: [spec.md](spec.md) y [plan.md](plan.md), aprobados por el
usuario el 2026-11-16.
Aprobación de las 18 tareas: Usuario, 2026-11-16; sección 9.
Revisión final y cierre: Usuario, 2026-11-23; sección 22.
Commit y publicación de la rama autorizados por el usuario el 2026-11-17;
sección 21. Las secciones fechadas conservan su contexto histórico.

## 1. Condiciones de ejecución

Por solicitud del usuario, el desglose se agrupa de 44 a **18 tareas**, manteniendo
alcance, resultados y verificaciones. Cada tarea tiene dependencias anteriores
y un resultado observable; sus subcomprobaciones no constituyen nuevas casillas.
Todas siguen pendientes: preparar o revisar el documento no acredita ejecución.

Se mantienen spec y plan aprobados, versiones, lockfiles y cambios ajenos.
No se añaden reglas, contratos, decisiones técnicas, dependencias, modelos,
índices o migraciones. Los ensayos usarán datos ficticios y recursos aislados.
No se copia la captura personal al repositorio.

La revisión independiente del SDD actualizado se registra en el plan antes de
solicitar aprobación para implementar. T17–T18 corresponden a la revisión de
implementación y aceptación final futuras; no se completan con la revisión
de diseño. Preparar este documento no autoriza por sí solo commits, publicación,
integración o despliegue; las autorizaciones posteriores se registran por fecha.

## 2. Backend y transporte

Fuentes: plan §2, etapas 1–2 y 5; spec §4, coincidencias, sesión y privacidad.

- [x] **T01 — Ampliar la API con búsqueda parcial por usuario.**
  Dependencias: ninguna.
  Resultado observable: `username_partial` se incorpora al servicio y serializer
  de `POST /api/profiles/search/`, con validador separado de fragmentos de
  2–30 caracteres ASCII, un `@` inicial opcional y conversión a minúsculas,
  sin recortar espacios. Filtra subcadenas literales —incluido guion bajo—
  en SQL sobre cuentas activas y usuarios vigentes, con conteo, orden, veinte
  resultados por página y carga relacionada de identidad. Conserva campos
  permitidos, modos previos, usuario completo, sesión, CSRF, `no-store` y detalle.

- [x] **T02 — Verificar backend, privacidad y compatibilidad.**
  Dependencias: T01.
  Resultado observable: pytest/PostgreSQL y API con sesión/CSRF reales cubren
  límites, vacío/un carácter, espacios/signos, `@`, mayúsculas, subcadenas
  interiores y guion bajo literal; más de veinte candidatos, conteos/páginas,
  usuarios retirados, reservas y cuentas inactivas. Comprueban errores de
  criterio/página, acceso rechazado, respuesta privada, campos permitidos y
  ausencia de escrituras. Pasan las regresiones de usuario exacto, nombre,
  detalle y resolución exacta de Compartición.

- [x] **T03 — Incorporar el cliente parcial con transporte cancelable.**
  Dependencias: T01.
  Resultado observable: `http` admite señal opcional para esta lectura;
  `discoveryApi` dispone de tipo/call específico, envía modo/criterio/página
  mediante JSON/CSRF y valida la respuesta con el parser paginado. El tipo de
  búsquedas anteriores conserva sus dos modos; llamadas previas, cookies,
  caché, errores y recuperación de escrituras mantienen su funcionamiento.

- [x] **T04 — Añadir consultas privadas sin ocupar el bloqueo de escritura.**
  Dependencias: ninguna.
  Resultado observable: `useAccess.privateQuery` exige cuenta/sesión comprobadas,
  rechaza inicio durante escritura y entrega CSRF en memoria sin ocupar
  `pending`, activar `busy` o invalidar la generación global por consultar.
  Cuenta, ubicación, época y generación delimitan resultados y errores. Solo
  un rechazo vigente comprueba sesión o renueva CSRF; esa renovación vuelve
  a validar el ámbito antes de actualizar el token. No reenvía automáticamente
  ni reconcilia una ubicación posterior por un error abandonado.

- [x] **T05 — Probar el canal de consulta y su convivencia con escrituras.**
  Dependencias: T03, T04.
  Resultado observable: Vitest comprueba contrato, cancelación, consulta sin
  bloqueo global y rechazo de inicio durante escritura/sesión no comprobada.
  Escritura, navegación o comprobación de sesión posteriores invalidan sus
  respuestas; errores CSRF/sesión tardíos no alteran el ámbito nuevo. Incluye
  renovación CSRF iniciada antes del cambio y terminada después, sin actualizar
  el token posterior, y conserva recuperación/cancelación de escrituras existentes.

## 3. Coordinación y navegación

Fuentes: plan §2, etapa 3; spec §4, entrada, desplegable y privacidad.

- [x] **T06 — Coordinar entrada, consulta automática y acciones explícitas.**
  Dependencias: T03, T04.
  Resultado observable: hook específico de `features/profile`, persistente en
  `App`, separa entrada/panel, consulta y retorno del perfil privado y de
  `/perfiles`. Ayuda/validación impiden consultas vacías, de un carácter o
  inválidas. Con panel abierto consulta tras 300 ms sin cambios, espera el fin
  de composición y cancela la espera al editar/cerrar/perder ámbito.
  Enter, lupa, reintento y páginas generan una sola consulta inmediata;
  editar vuelve a página uno y los fallos reales esperan reintento explícito.

- [x] **T07 — Controlar cancelación, sesión y cierre del desplegable.**
  Dependencias: T06.
  Resultado observable: generación local y filtro de render vinculan cada
  consulta a criterio, página, cuenta, sesión y ubicación; cambiar de ámbito,
  iniciar escritura o cerrar/limpiar aborta el transporte y descarta su respuesta
  aunque se ignore el aborto, sin mostrar errores de cancelación. Sesión
  incierta oculta datos; cuenta distinta, cierre de sesión y `pagehide` eliminan
  la memoria correspondiente. Navegación/visibilidad invalidan consultas;
  resultados tardíos no reabren el panel y el campo permite volver a buscar.

- [x] **T08 — Conservar el retorno desde el perfil en memoria de la cuenta.**
  Dependencias: T07.
  Resultado observable: selección guarda solo criterio, página y referencia
  del perfil en el hook; `checking` transitorio los oculta mientras se reconoce
  al mismo titular. El detalle existente revalida su recurso; control de regreso
  y Atrás recuperan el inicio y reconsultan, sin reutilizar candidatos como
  autorización. Atrás/Adelante, enlaces directos y regreso habitual a `/perfiles`
  conservan su contexto. Otros recorridos, otra cuenta, `pagehide` o recarga
  no heredan la búsqueda; no se guarda en URL, `location.state` o storage.

## 4. Interfaz del header

Fuentes: plan §2, etapa 4; spec §4, desplegable y accesibilidad.

- [x] **T09 — Componer campo, resultados y estados dentro del header.**
  Dependencias: T06, T07, T08.
  Resultado observable: componente específico reemplaza el enlace por formulario
  con campo etiquetado, ayuda, lupa y limpieza, sin selector de modo. Región
  identificada presenta lista semántica de enlaces con identidad opcional
  permitida, anuncios y paginación; distingue ayuda, validación, carga,
  resultados, vacío y error, sin candidatos anteriores ni datos inventados.
  Buscar y paginar mantienen al usuario en el dashboard.

- [x] **T10 — Integrar accesibilidad, adaptación y controles del dashboard.**
  Dependencias: T09.
  Resultado observable: `App`/`SessionPage` conectan el coordinador al header
  conservando recursos y estilos propios. Tab/Enter operan controles y enlaces;
  Escape cierra y devuelve foco al campo; clic/salida de foco fuera cierran sin
  interceptar selección y los resultados no roban foco ni usan un listbox con
  paginación interna. Panel anclado con ancho/altura limitados y scroll admite
  textos largos y espacio con teclado móvil. Consulta pendiente permite escribir,
  navegar y cerrar sesión; operaciones reales conservan bloqueos, y menú móvil
  y buscador funcionan de forma independiente.

## 5. Pruebas frontend

Fuentes: plan §2, etapa 5; spec §6, CA-01–CA-11.

- [x] **T11 — Probar búsqueda, estados, cancelación y aislamiento.**
  Dependencias: T05, T10.
  Resultado observable: Vitest/Testing Library con reloj y respuestas controlados
  cubre validación, 300 ms, cambios rápidos, composición, Enter/lupa sin duplicados,
  paginación/reinicio al editar, identidad opcional y vacío/fallo/reintento vigente
  sin bucles. Orden inverso, cierre/limpieza durante carga, escritura posterior,
  cambio de criterio/página/cuenta/ruta, sesión incierta, visibilidad y `pagehide`
  no reponen datos ni abren el panel; cancelar no muestra un error.

- [x] **T12 — Probar retorno, rutas y accesibilidad de la interacción.**
  Dependencias: T10.
  Resultado observable: pruebas integradas con router comprueban selección,
  regreso, Atrás/Adelante, `checking` y consulta nueva al volver; recarga, cuenta
  distinta, ruta directa u otro recorrido no heredan memoria. Cubren nombres
  accesibles, anuncios sin mover foco, Tab/Enter/Escape, limpieza, clic/salida de
  foco y selección no interceptada; la consulta no desactiva el header.
  Se conservan `/perfiles`, detalle y resto del dashboard.

## 6. Integración y entrega

Fuentes: plan §2, etapa 5; spec §6 y revisiones previstas en el plan.

- [x] **T13 — Ejecutar los controles pertinentes del proyecto.**
  Dependencias: T02, T05, T11, T12.
  Resultado observable: comandos reales del README/scripts fijados comprueban
  pytest/PostgreSQL, Ruff, Django y coherencia de migraciones, además de pruebas
  frontend, lint, formato, tipos y build. Se registran resultados, fallos y
  limitaciones, sin atribuir éxito a controles no ejecutados.

- [x] **T14 — Verificar el recorrido real en desarrollo y preview.**
  Dependencias: T13.
  Resultado observable: escenario de base/archivos aislados con cuentas ficticias,
  más de veinte candidatos e identidades opcionales/largas permite comprobar
  API/sesión/CSRF y navegador reales: búsqueda, páginas, selección, regreso,
  Atrás/Adelante y recarga sin búsqueda persistida. Cambios controlados de
  elegibilidad/sesión demuestran revalidación de actividad/usuario y que cerrar
  sesión durante una consulta no repone datos. Se identifican comandos y entorno,
  sin servicios externos o borrados compartidos; los fallos simulados se distinguen.

- [x] **T15 — Verificar presentación, teclado y foco en navegador.**
  Dependencias: T14.
  Resultado observable: desarrollo/preview a 360 y 1280 px permiten operar
  campo, resultados, páginas, cierre y header durante la carga; capturas y
  mediciones comprueban textos largos, scroll, foco y ausencia de desbordamiento
  horizontal. Se declaran los límites de teclado móvil y compatibilidad diferida.

- [x] **T16 — Consolidar documentación, evidencia y coherencia de los cambios.**
  Dependencias: T13, T14, T15.
  Resultado observable: módulos de perfiles/dashboard, guía de navegación,
  README, índices, roadmap y changelog reflejan funcionamiento, contrato,
  memoria temporal, comandos y límites comprobados. La matriz de once criterios
  enlaza evidencia reproducible, versiones/entornos, capturas, fallos y diferencias
  entre simulaciones y ensayos reales. Enlaces, formato, casillas y diff son
  coherentes, sin datos personales, dependencias/migraciones nuevas o cambios
  ajenos incorporados, y conservan pendiente el cierre.

- [x] **T17 — Revisar la implementación y resolver los hallazgos afectados.**
  Dependencias: T16.
  Resultado observable: `technical-reviewer` inspecciona código, pruebas y
  evidencia sin editar o ejecutar suites; informe y límites quedan registrados.
  Se corrige dentro del alcance y se repiten controles/revisión de lo afectado
  cuando corresponda, o se registra ausencia de hallazgos. No quedan críticos/altos
  sin resolver ni riesgos importantes aceptados por el agente. Esta revisión es
  distinta de la revisión previa del diseño SDD.

- [x] **T18 — Entregar para revisión final y registrar el cierre aprobado.**
  Dependencias: T17.
  Resultado observable: entrega al usuario presenta cambios, criterios/evidencia,
  controles, límites y tratamiento de observaciones. La tarea permanece pendiente
  hasta aprobación final real con fecha; solo entonces se actualizan SDD, roadmap
  y estado de cierre. No se atribuye aceptación humana al informe técnico ni
  autorización de publicación, integración o despliegue al cierre.

## 7. Matriz prevista de cobertura

La tabla relaciona trabajo y verificaciones; no representa evidencia ejecutada.

| Criterio | Implementación | Verificación y evidencia previstas |
|---|---|---|
| CA-01 · Buscar sin abandonar inicio | T06, T09, T10 | T11, T12, T14 |
| CA-02 · Usuario parcial y elegibilidad | T01, T03, T06 | T02, T11, T14 |
| CA-03 · Umbral y validación | T01, T06 | T02, T11 |
| CA-04 · Pausa/envío y orden de respuestas | T03, T04, T06, T07 | T05, T11, T14 |
| CA-05 · Identidad y páginas | T01, T03, T06, T09 | T02, T11, T14 |
| CA-06 · Vacío, fallo y reintento | T04, T06, T09 | T05, T11, T14 |
| CA-07 · Cierre, limpieza y teclado | T07, T09, T10 | T11, T12, T15 |
| CA-08 · Selección, detalle y retorno | T08–T10 | T02, T12, T14 |
| CA-09 · Sesión, descarte y memoria | T03, T04, T07, T08 | T05, T11, T12, T14 |
| CA-10 · Backend y regresiones | T01, T03, T04, T10 | T02, T05, T12–T14 |
| CA-11 · Adaptación y header utilizable | T09, T10 | T12, T14, T15 |

T16–T18 consolidan documentación, evidencia, revisión y aceptación final para todos
los criterios.

## 8. Estado de preparación

Registro histórico anterior a la aprobación de la sección 9.

**0/18 tareas ejecutadas; 18 pendientes.** La compactación agrupa el trabajo
anterior sin modificar spec/plan aprobados ni ejecutar pruebas de aplicación.
Seguimiento independiente del desglose actualizado sin hallazgos; informe en
[plan, sección 7](plan.md#7-compactación-del-desglose-y-revisión-de-seguimiento--2026-11-16);
la revisión histórica del desglose de 44 tareas se conserva en su sección 6.
Falta aprobación humana de estas tareas y autorización para implementar.

## 9. Aprobación de tareas y autorización de implementación — 2026-11-16

El usuario indica «ok, queda aprobada, marcala e implementala», tras la entrega
del desglose compactado y su revisión independiente sin hallazgos. Quedan
aprobadas las 18 tareas y autorizadas implementación y verificación. La sección
8 conserva el estado previo; ninguna casilla se completa por esta aprobación.
La revisión final y el cierre de T18 siguen pendientes del resultado y del usuario.

## 10. Implementación y verificaciones — 2026-11-16

T01–T12 implementadas y comprobadas. El modo parcial se añade sin cambiar los
modos anteriores; transporte cancelable y `privateQuery` mantienen las escrituras
separadas. Hook persistente, campo/desplegable, retorno y validación quedan
integrados. Añadidas 20 pruebas backend y 28 frontend. Sin dependencias,
lockfiles, modelos o migraciones nuevos.

Frontend final: **298/298 pruebas**, 14 archivos, con dos procesos concurrentes;
lint, formato, tipos y build correctos. El primer control de tipos detectó un
prop pasado accidentalmente a Documentos y un atributo incorrecto en una aserción;
corregidos. Las pruebas nuevas detectaron consulta duplicada al regresar con una
key reutilizada y entrada anterior a inicialización: corregidos delimitando
borrador por ubicación, inicializando al editar y reconstruyéndolo desde memoria
al volver del detalle. Se añadió además rechazo de funciones capturadas desde
un snapshot de sesión anterior. Las 28 regresiones nuevas están incluidas en el total.

Una ejecución completa con paralelismo por defecto, mientras corrían backend y
navegador, agotó esperas en nueve pruebas de ocho archivos (288 correctas).
La repetición con dos procesos pasó 297/297; tras la última protección de snapshot,
pasó 298/298. No se ampliaron tiempos de espera ni se alteraron pruebas ajenas
para obtener ese resultado; la diferencia es compatible con saturación del entorno,
sin medición que demuestre una causa única.

Backend: las 20 pruebas nuevas pasan. La primera suite completa obtuvo 570
correctas y un fallo en la preparación de una prueba preexistente de migración
de Informes: tras un flush transaccional faltaba `ExecutionSlot`, dato creado
por migración que no se repone con otro flush. Se corrigió solo esa preparación
con `get_or_create(pk=1)`, sin cambiar código del producto. La suite completa
se repitió tras ese ajuste: **571/571 correctas**, con Ruff, formato, chequeo
Django y coherencia de migraciones correctos; 373,47 segundos.

T14–T15 verificadas mediante [ensayo](../../../docs/evidence/FEAT-019/integration.json),
[actividad](../../../docs/evidence/FEAT-019/availability.json) e inspección visual
de las capturas de desarrollo/preview: Chromium 158.0.8127.18, 360/1280 px,
cuatro mediciones sin desbordamiento ni panel fuera del viewport y ningún
`pageerror`. Sesión/CSRF y datos reales del entorno ficticio, 23 candidatos
paginados, detalle y retorno, teclado/foco/cierre, recarga y offline/reintento.
Retiro/restauración y actividad cambian conteo 23→22→23 con detalle 404 durante
la indisponibilidad. Cuentas restauradas y storage del navegador vacío.

Limitaciones y reproducción en [evidencia](../../../docs/evidence/FEAT-019/README.md).
El ensayo inicial redirigía por el cuestionario pendiente: se ajustó el seed
ficticio a configuración completada. Se corrigieron dos supuestos del script
(primera página para medir scroll y clic fuera en zona no cubierta), sin cambiar
el comportamiento del producto por esas incidencias. Playwright temporal anterior
incompleto: preparado 1.59.0 en `/private/tmp/medlink019-browser` y reutilizado
Chromium instalado; ninguna dependencia del producto cambió. Fallo offline real
y demora interceptada se distinguen de simulaciones Vitest. Teléfonos reales,
otros navegadores/sistemas y BFCache real siguen sin acreditarse.

### Comandos ejecutados

Desde la raíz; los comandos de backend se ejecutan secuencialmente sobre su
base de pruebas. Las llamadas del ensayo usan otro proyecto/red/base.

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q'
docker compose run --rm frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck'
docker compose run --rm frontend pnpm exec vitest run --maxWorkers=2 --reporter=default
docker compose run --rm frontend pnpm build
```

Las ejecuciones iniciales/focalizadas y fallos anteriores se describen arriba;
los comandos de navegador, preparación y actividad están en la evidencia.
T01–T16 completadas con los controles y recorridos anteriores. La revisión de
implementación de T17 se solicita con esta evidencia; su resultado se registra abajo.
T18 seguirá pendiente de la revisión final del usuario; no se crean commits ni
se publica, integra o despliega el trabajo.

### Evidencia por criterio

Fuentes de pruebas ejecutadas: [backend](../../../src/backend/apps/profiles/tests/test_header_search.py),
[interfaz](../../../src/frontend/src/features/dashboard/HeaderSearch.test.tsx) y
[canal privado](../../../src/frontend/src/features/auth/privateQuery.test.tsx).

| Criterio | Resultado y evidencia |
|---|---|
| CA-01 | Interfaz consulta mediante JSON en `/inicio`, sin ruta de búsqueda intermedia; ensayo real en desarrollo/preview. |
| CA-02 | Backend comprueba subcadenas interiores, `@`, mayúsculas y elegibilidad; API real devuelve 23 candidatos y excluye inactivo/reserva. |
| CA-03 | Backend/interfaz rechazan vacío, carácter único y signos; ensayo API confirma validación sin directorio inicial. |
| CA-04 | Reloj controlado confirma 300 ms y envío sin duplicados; respuestas invertidas ignoradas aun si no se detiene el transporte. |
| CA-05 | Backend/interfaz y API real comprueban identidad limitada y páginas 20+3; editar vuelve a página uno. |
| CA-06 | Interfaz distingue fallo/vacío y reintento explícito; offline real en navegador seguido de reintento sin coincidencias. |
| CA-07 | Pruebas y recorrido de teclado/clic verifican cierre, limpieza, foco y descarte; Escape desde un candidato no reabre el panel. |
| CA-08 | Router y navegador comprueban selección, control de regreso y Atrás/Adelante con nueva consulta; ruta directa y recarga sin herencia de criterio. |
| CA-09 | Canal privado e interfaz cubren sesión, cambio de cuenta, pagehide, ámbitos y errores tardíos; storage vacío y cierre real con consulta interceptada. |
| CA-10 | Backend y regresiones conservan modos exacto/nombre y Compartición; retiro/reactivación y actividad reales cambian conteos y bloquean detalle. |
| CA-11 | Cuatro mediciones y capturas 360/1280 en desarrollo/preview sin desbordamiento; inspección visual y teclado, con dispositivos reales diferidos. |

## 11. Revisión independiente, ajuste de altura y entrega — 2026-11-16

Se delegó una revisión nueva seleccionando `technical-reviewer`, sin heredar
el razonamiento del principal. Examinó SDD/constitución, código y pruebas del
backend y frontend, fuentes nuevas sin seguimiento, diff frente a `main`,
documentación y evidencia, incluidos los intentos fallidos anteriores y su
tratamiento. Resultado inicial: **sin hallazgos demostrables, bloqueos técnicos,
preguntas indispensables o mejoras opcionales necesarias**.

Después, el principal comprobó adicionalmente una ventana de 360×320: el mínimo
de 80 px del panel lo llevaba a 364,39 px, fuera del viewport. Se eliminó ese
mínimo y se mantuvo el tope de 420 px y la actualización por scroll/resize y
`visualViewport`. El ensayo ahora comprueba también esa altura en desarrollo
y preview, registrando borde inferior 308 px y ancho de documento 360 px.

Controles posteriores al ajuste: **35/35 pruebas afectadas** de header/canal
privado/dashboard, lint, formato, tipos y build correctos. Ensayo real completo
repetido, con seis mediciones totales y ningún `pageerror`. Las suites completas
anteriores de 571 backend y 298 frontend conservan su alcance; no se repiten
otras suites por este cambio exclusivo de contención visual.

El mismo revisor inspeccionó el ajuste, su regresión y JSON actualizado.
Seguimiento: **corrección proporcional y sin hallazgos pendientes, nuevas
regresiones confirmadas, bloqueos o decisiones indispensables**. No hay riesgos
pendientes que deba aceptar el usuario en el alcance revisado.

Límites de ambas revisiones: solo inspección, con pruebas leídas y resultados
aportados por el principal; el revisor no ejecutó suites, builds o servicios ni
modificó archivos. No acredita aislamiento propio del filesystem ni capacidad
productiva, lectores de pantalla, teléfonos/teclados móviles reales, otros
navegadores/sistemas o BFCache real. La contención a 360×320 es una medición
geométrica, no una prueba de teclado virtual. Los informes no aprueban ni cierran
la feature ni garantizan ausencia de otros defectos.

**T01–T17 completadas, 17/18. T18 pendiente:** implementación disponible para
revisión final del usuario. La aprobación inicial autorizó construir y verificar;
no constituye el cierre de la entrega. Sin commits, publicación, integración
o despliegue por esta implementación.

Control final documental: once Markdown UTF-8/LF, 390 destinos y 62 anclas
locales válidos, sintaxis Python/JSON/JS y `git diff --check` correctos;
17 casillas realizadas y únicamente T18 pendiente, sin cambios de lockfiles
o migraciones. Se detuvo solo `medlink-feat019` con `stop`; contenedores
conservados y tmpfs efímeros. El entorno habitual sigue iniciado según Compose.

## 12. Ajuste del indicador de foco — 2026-11-16

El usuario solicita quitar el rectángulo rojo/ámbar que aparece al hacer clic
en el campo. Ajuste visual dentro de FEAT-019, sin modificar lógica, alcance,
contratos o permisos: se retira el outline interior solo del input y se refuerza
el borde redondeado azul del formulario mediante `:focus-within` y sombra de
1 px. Los botones y enlaces conservan sus indicadores individuales de foco.
La petición no aprueba el cierre de T18.

Verificación: `pnpm format:check`, `pnpm build` y `git diff --check` correctos.
Ensayo nuevo con sesión y cuentas ficticias aisladas en desarrollo/preview,
360/1280 px, ratón y Tab/Shift+Tab: ocho estados con input enfocado sin rectángulo
interior y contorno azul visible, sin desbordamiento ni errores de página.
Tab mantiene el outline del botón, Shift+Tab devuelve al campo y Escape cierra
sin reabrir. Datos y capturas en [foco](../../../docs/evidence/FEAT-019/focus.json)
y [evidencia](../../../docs/evidence/FEAT-019/README.md). No se repiten ni amplían
las suites por un cambio exclusivamente CSS; sus resultados anteriores conservan
su alcance. No se acredita lector de pantalla o teléfono real.

Seguimiento independiente por el mismo rol configurado `technical-reviewer`:
inspeccionó CSS, ocho estados y cuatro capturas. Resultado: sin hallazgos,
bloqueos, preguntas indispensables o mejoras opcionales necesarias. Confirmó
alcance específico al input y conservación del foco visible en el contenedor y
controles. No ejecutó pruebas/builds/servicios ni modificó archivos; no acredita
otros navegadores, dispositivos reales o colores forzados. El informe no aprueba
ni cierra FEAT-019. T18 conserva su revisión final pendiente.

Se detuvo de nuevo exclusivamente el entorno ficticio después de verificar.

## 13. Orden visual del header — 2026-11-16

Por solicitud del usuario, la presentación «Mi cuenta», flecha y correo visible
se reemplaza por icono de perfil con enlace habitual a `/perfil`. Se conserva
el correo solo como descripción accesible, el nombre «Mi perfil», el bloqueo
durante operaciones y «Cerrar sesión» con su lógica anterior. Ayuda,
Notificaciones y Perfil se agrupan con separación adaptable respecto a marca
y buscador. Ajuste visual local autorizado, sin nuevos menús, flujos, permisos,
contratos o dependencias; no requiere otra ronda de spec/plan/tareas y no cierra T18.

Controles: lint, tipos, formato y build correctos; **66/66 pruebas afectadas** de
Dashboard, HeaderSearch y App correctas. Se amplió una prueba existente para
comprobar destino y descripción accesible del icono. La primera corrida agotó
la espera de retorno en una prueba de HeaderSearch (65 correctas), mientras se
iniciaban los contenedores/preview; la repetición pasó sin cambiar lógica de
navegación ni tiempos de espera. No se atribuye una causa única al agotamiento.

Ensayo real aislado en desarrollo/preview: diez mediciones a 360, 768, 1100,
1280 y 1600 px, sin desbordamiento ni solapamiento entre zonas del header;
correo recortado visualmente, perfil accesible por clic y Enter, búsqueda/Escape
y cierre de sesión conservados, sin errores de página. [Datos de disposición](../../../docs/evidence/FEAT-019/header-arrangement.json)
y capturas en la [evidencia](../../../docs/evidence/FEAT-019/README.md). Se conserva
la compatibilidad diferida; no se acredita lector de pantalla o dispositivo real.

Se solicita seguimiento técnico independiente acotado de presentación y navegación
ya existente, sin cambiar el estado de revisión final pendiente.

La revisión encontró **F-019-V01, baja**: el span genérico del icono bloqueado
usaba un `aria-label` no válido para ese rol y no conservaba texto alternativo.
Se retiró ese atributo y se añadió texto `sr-only` «Mi perfil», manteniendo la
ausencia de enlace durante bloqueo. Una regresión demora el cierre de sesión,
comprueba texto/estado sin href ni navegación y finaliza en ingreso; la rama
habilitada conserva nombre, descripción y destino comprobados.

La repetición posterior del ensayo de retorno volvió a fallar. La inspección
del log mostró que la acción de regreso aún no estaba disponible al renderizar
el detalle: se asignaba en la microtarea del efecto, y una activación inmediata
abría la búsqueda separada. Se asigna ahora la referencia de retorno al seleccionar,
antes de navegar, y se conserva al volver a Inicio para Adelante. Las guardas de
cuenta/ruta y la limpieza en otros recorridos/pagehide conservan su alcance.
No se ampliaron esperas ni se atribuye este fallo a saturación del entorno.

Comprobación posterior: **78/78 pruebas afectadas** de Dashboard/HeaderSearch/App/
privateQuery, lint, formato, tipos y build correctos. No se repite backend por
estos cambios de presentación y coordinación frontend. Se solicita seguimiento
independiente de la observación y del ajuste de retorno, sin darlo por cerrado
solo por editar el código.

## 14. Seguimiento de limpieza del retorno — 2026-11-17

El usuario reanuda el trabajo con «continua». El revisor había señalado que
limpiar la búsqueda o cambiar A→B→A en Inicio podía retirar `memory` dejando
`returnPath` sin respaldo. Se sincroniza esa limpieza: `clear()` retira también
la referencia; el efecto elimina la referencia cuando ya no existe memoria;
la acción de regreso vuelve a comprobar cuenta/ruta contra la memoria vigente
al ejecutarse, con destino habitual `/perfiles` si el contexto se ha retirado.
Se conserva el origen preparado antes de navegar y el regreso con Adelante
mientras su memoria siga vigente.

Dos pruebas nuevas recorren selección→Atrás→limpiar→Adelante→Volver y
selección→Atrás→cuenta 1→cuenta 2→cuenta 1 sin guest→Adelante→Volver, comprobando
destino `/perfiles` y ausencia de otra consulta de búsqueda. **Ambas pasaron
antes de editar**: la limpieza existente al resolver la ruta podía evitar el
efecto visible del estado residual. No se atribuye a estas pruebas una reproducción
fallida; el ajuste refuerza explícitamente la coherencia de la memoria señalada
por inspección y la revalida al usarla.

Después del ajuste: **80/80 pruebas afectadas**, cuatro archivos, lint, formato,
tipos y build correctos. No se modifica backend ni cambia la presentación
de las diez mediciones/capturas anteriores. Se solicita seguimiento independiente
de esta corrección y F-019-V01; el intento del revisor al terminar la jornada
anterior falló por límite de uso, sin informe final de seguimiento atribuible.
La revisión final del usuario y el cierre de T18 siguen pendientes.

Seguimiento recibido el 2026-11-17 del mismo rol configurado `technical-reviewer`:
F-019-V01 corregido y limpieza/acción de retorno coherentes, **sin hallazgos
pendientes, bloqueos técnicos o preguntas indispensables**. El revisor matiza
su observación anterior como referencia residual detectada estáticamente, sin
regresión visible acreditada, conforme a las pruebas anteriores al ajuste.
Inspeccionó fuentes y pruebas, sin ejecutarlas ni modificar archivos; las
80 pruebas y controles son evidencia del principal. No aprueba ni cierra la
feature. Se mantienen 17/18 tareas y revisión final del usuario pendiente.

## 15. Menú lateral desplegable — 2026-11-17

El usuario solicita desplegar la navegación mediante un botón hamburguesa.
Se reutiliza el panel nativo existente en todos los tamaños, con botón junto
al logo y cerrado inicialmente. Se retira la barra fija de escritorio para
que el contenido ocupe el ancho disponible. Cierra con su botón, Escape, clic
fuera o elección de destino; conserva bloqueo del fondo, teclado y restitución
del foco. Cambiar de tamaño no lo cierra. Los destinos, bloqueos y funciones
«Próximamente» conservan sus reglas. Ajuste local autorizado de presentación
de navegación existente, sin otra ronda SDD, dependencias o contratos nuevos.

Verificación: **81/81 pruebas frontend afectadas**, Dashboard (9), HeaderSearch
(19), App (42) y privateQuery (11); lint, formato, tipos y build correctos.
Se amplía la prueba del panel con estado inicial, ubicación del botón en el
header, clic dentro/fuera, cierre visible y foco; otra comprueba navegación al
perfil y limpieza del bloqueo de desplazamiento. Los stubs DOM no acreditan
por sí solos modalidad real. Después del ajuste final del logo para anchos
estrechos y `aria-haspopup`, se repiten lint, formato, tipos y build con éxito.

Ensayo real aislado con cuentas ficticias: **12 mediciones**, desarrollo y
preview a 320, 360, 768, 1100, 1280 y 1600 px. Sin solapamiento de zonas del
header, desbordamiento horizontal ni errores de página; contenido ocupa el
ancho liberado, botón de 44 px y panel dentro del viewport. Verificados
Tab/Mayús+Tab, Escape, cierre visible, clic fuera conservando clic en padding,
foco al disparador al cerrar, persistencia al pasar 360→1280, cierre al elegir
Inicio, navegación al perfil con scroll restaurado y retiro del desplegable de
búsqueda al abrir el panel. Datos y capturas en la
[evidencia](../../../docs/evidence/FEAT-019/README.md#menú-hamburguesa--2026-11-17).

Dos intentos del ensayo terminaron por una expectativa incorrecta del script:
tras elegir Inicio se esperaba foco en el disparador, cuando la navegación
enfoca el título. Se corrigió esa expectativa y el ensayo completo pasó sin
cambiar lógica de foco. No se repite backend, que no cambia. No se acreditan
otros navegadores, lectores de pantalla ni dispositivos físicos. Se solicita
seguimiento independiente acotado; revisión final del usuario y T18 pendientes.

Seguimiento del rol configurado `technical-reviewer` completado: **sin hallazgos
ni bloqueos técnicos**, preguntas indispensables o mejoras necesarias. Revisó
fuentes, pruebas, log aportado, script, doce mediciones y cuatro capturas sin
editar ni ejecutar controles. Considera la evidencia proporcional al ajuste;
no concede aprobación o cierre. Se detuvo únicamente el entorno ficticio tras
el ensayo. Enlaces locales y `git diff --check` correctos; T18 sigue pendiente.

## 16. Deslizamiento de entrada — 2026-11-17

Por solicitud del usuario, el menú se desliza hacia la derecha desde fuera del
borde izquierdo al abrir. Animación CSS de 240 ms `ease-out`, aplicada solo
al diálogo abierto y cuando `prefers-reduced-motion: no-preference`; con
movimiento reducido aparece directamente. Reapertura vuelve a animar y el
cierre sigue siendo inmediato. Ajuste visual local autorizado, sin lógica,
dependencias o ronda SDD adicional; revisión final y T18 pendientes.

Formato CSS y build correctos. Ensayo real aislado con cuentas ficticias:
**ocho casos** en desarrollo/preview, 360/1280 px y ambas preferencias de
movimiento. La animación se pausa para medir inicio y punto medio, y se
reanuda hasta terminar: desplazamiento horizontal de izquierda a derecha,
duración de 240 ms y posición final `x=12`. Sin desbordamientos ni errores de
página; reapertura y cierre con Escape durante la entrada conservan foco y
limpieza de scroll. Con movimiento reducido no existe animación. Datos en
[menu-motion.json](../../../docs/evidence/FEAT-019/menu-motion.json).

Dos intentos iniciales del script fallaron por su preparación: midió antes del
render de React y pasó opciones a `context.newPage()` que requerían configurar
viewport y media explícitamente. Corregido solo el ensayo; los ocho casos pasan
sin ajustes adicionales de la aplicación. No se amplían ni repiten suites por
este cambio exclusivamente CSS; las 81 pruebas anteriores conservan su alcance.
No se acreditan otros navegadores o dispositivos físicos. Seguimiento técnico
independiente acotado solicitado.

Seguimiento del rol configurado `technical-reviewer`: **sin hallazgos ni bloqueos
técnicos**, preguntas indispensables o mejoras necesarias. Inspeccionó CSS,
script, ocho casos y captura, sin ejecutar controles ni editar. Las posiciones
medidas no acreditan fluidez o rendimiento en dispositivos físicos. Entorno
ficticio detenido; enlaces locales y `git diff --check` correctos. No aprueba
ni cierra la feature; T18 continúa pendiente.

## 17. Simplificación de tarjetas del resumen — 2026-11-17

El usuario solicita retirar «Declarado por ti» y «Actualización del dato
declarado» de las tarjetas del dashboard. Se eliminan del componente compartido
de las cinco secciones, conservando valores, estados, límite de tres entradas,
cantidad adicional y acceso al perfil. La procedencia y fechas persistidas y
su presentación en el perfil completo se conservan. Esta instrucción explícita
actualiza para el dashboard la presentación de metadatos de FEAT-006 spec §4;
su documento de cierre conserva el contexto histórico. Ajuste local autorizado,
sin nueva ronda SDD ni cierre de la feature.

Se actualiza la prueba existente con metadatos ficticios para comprobar su
ausencia en todo el resumen, incluidos elementos `time`, y conservar los
antecedentes, cantidades y estados. **22/22 pruebas correctas** (Dashboard 9,
presentación 13), lint, formato, tipos y build correctos. La prueba de proyección
conserva autoría/fecha y comprueba que el perfil no se modifica. No cambia CSS,
backend o contratos; no se repite navegador por retirar estos elementos de
texto. Seguimiento independiente acotado solicitado; T18 pendiente.

Seguimiento del rol configurado `technical-reviewer` recibido: **sin hallazgos
ni bloqueos técnicos**, preguntas indispensables o mejoras necesarias. Revisó
fuentes, prueba y log sin ejecutar controles ni editar; considera proporcional
la verificación. Enlaces locales y `git diff --check` correctos. No concede
aprobación ni cierre; revisión final del usuario pendiente.

## 18. Iconos compactos y recuento con color — 2026-11-17

El usuario solicita iconos algo menores y números con color, tomando su segunda
captura como referencia visual. Se reducen los cuatro contenedores de 65 × 79
a 48 × 48 px, ajustando los SVG a un máximo de 28 × 32 px y conservando sus
proporciones. El contador real de medicamentos usa el morado de su icono
(`#6760be`); los demás indicadores mantienen su disponibilidad y no se añaden
recuentos del mockup. Ajuste local CSS autorizado, sin dependencias ni otra
ronda SDD. Las capturas personales aportadas no se incorporan al repositorio.

Formato CSS y build correctos. Ensayo Chromium del frontend real con API
totalmente interceptada y datos ficticios, sin consultar el backend: cuatro
anchos (320/360/768/1280), iconos dentro de sus contenedores y sin desbordamiento
horizontal; color y tamaño de la cifra comprobados. Se comprueban además cero
con color y estado desconocido sin recuento. Cero errores de página o solicitudes
inesperadas. Datos y capturas en la
[evidencia](../../../docs/evidence/FEAT-019/README.md#indicadores-compactos--2026-11-17).
No se repiten suites ni se añaden pruebas para este ajuste exclusivamente CSS;
los resultados anteriores conservan su alcance. No acredita integración backend,
otros navegadores o teléfonos físicos. Seguimiento independiente solicitado;
la tarea T18 de revisión final y cierre continúa pendiente.

Seguimiento del rol configurado `technical-reviewer`: **sin hallazgos ni bloqueos
técnicos**, preguntas indispensables o mejoras necesarias. Inspeccionó CSS,
renderizado, script, mediciones y ambas capturas sin editar ni ejecutar controles.
Confirma alcance exclusivamente visual y límites de la API interceptada; no
aprueba ni cierra la feature. Enlaces locales y `git diff --check` correctos.

## 19. Iconos del resumen de salud — 2026-11-17

El usuario solicita iconos en el resumen para hacerlo más amigable, tomando
su segunda captura como referencia. Se añade pulso al título y símbolos de
corazón, flor, cápsula, hoja y gota a las cinco tarjetas, en soportes de 32 px
con tonos suaves. SVG locales en JSX, sin dependencias o imágenes remotas.
Son decorativos (`aria-hidden`, sin foco); los textos y nombres accesibles
se conservan. No se incorporan estados o datos del mockup. Ajuste visual local
autorizado, sin otra ronda SDD ni cierre de la feature.

Lint, formato, tipos y build correctos. Ensayo Chromium con frontend real y
API totalmente interceptada con datos ficticios: cinco anchos (320, 360, 768,
1100 y 1280), sin desbordamiento horizontal o errores de página. Comprobados
seis iconos dentro de sus encabezados y las seis etiquetas accesibles intactas;
los símbolos no se anuncian como imágenes ni reciben foco. Capturas móvil y
escritorio inspeccionadas; datos en la
[evidencia](../../../docs/evidence/FEAT-019/README.md#iconos-del-resumen--2026-11-17).
No se añaden pruebas ni repiten suites por este ajuste decorativo; los resultados
anteriores conservan su alcance. No acredita integración backend, lector de
pantalla, otros navegadores o dispositivos físicos. Seguimiento independiente
solicitado; revisión final del usuario y tarea T18 pendientes.

Seguimiento del rol configurado `technical-reviewer`: **sin hallazgos ni bloqueos
técnicos**, preguntas indispensables o mejoras necesarias. Inspeccionó código,
CSS, script, JSON y ambas capturas sin editar ni ejecutar controles. Confirma
el carácter decorativo y la conservación de encabezados/datos; mantiene los
límites de API interceptada y lector de pantalla sin acreditar. Enlaces locales
y `git diff --check` correctos. No concede aprobación ni cierre.

## 20. Tarjeta amable en el espacio libre — 2026-11-17

El usuario solicita aprovechar el hueco junto al grupo sanguíneo con un mensaje
amigable y una personita, tomando su segunda captura como referencia. Se añade
«Tu bienestar, paso a paso» y «Reúne tu información de salud y tenla a mano para
tu próxima consulta». Ocupa la sexta celda del grid, junto a sangre desde 600 px
y debajo en una columna. No incorpora datos médicos, consejos clínicos o acciones.
Solo aparece cuando el resumen propio está disponible. Ajuste local autorizado,
sin dependencias o nueva ronda SDD; revisión final y T18 pendientes.

Ilustración original de persona ficticia creada con la herramienta integrada
`image_gen`, sin enviar capturas o datos personales. PNG local transparente,
decorativo (`alt=""`), carga diferida/decodificación asíncrona y dimensiones
reservadas. Procedencia, tamaño y prompt íntegro en el
[inventario](../../../src/frontend/src/features/dashboard/assets/README.md#ilustración-de-bienestar--2026-11-17).

Lint, formato, tipos y build correctos; después del ajuste final de ancho relativo
de imagen y carga diferida se repiten formato, tipos y build. Ensayo Chromium del
frontend real con API totalmente interceptada y datos ficticios: siete anchos
(320/360/600/768/1100/1280/1600), texto e imagen sin solapamiento, ilustración
cargada y dentro de la tarjeta, al lado de sangre desde 600 y debajo en móvil.
Sin desbordamiento horizontal, errores de página o solicitudes inesperadas.
Capturas móvil/escritorio inspeccionadas; datos en la
[evidencia](../../../docs/evidence/FEAT-019/README.md#tarjeta-de-bienestar--2026-11-17).
No se añaden pruebas ni repiten suites por este ajuste de contenido decorativo;
no se acredita integración backend, otros navegadores o dispositivos físicos.
Seguimiento independiente solicitado.

Seguimiento del rol configurado `technical-reviewer`: **sin hallazgos ni bloqueos
técnicos**, preguntas indispensables o mejoras necesarias. Inspeccionó código,
CSS, inventario, script, siete mediciones y capturas del grid sin editar ni
ejecutar controles. No midió rendimiento de carga ni reprodujo generación;
se mantienen los límites de navegador/API interceptada. Enlaces locales y
`git diff --check` correctos. No concede aprobación ni cierre; T18 pendiente.

## 21. Commit y publicación de la rama — 2026-11-17

El usuario solicita «vamos a hacer commit de los cambios a github». Se autoriza
crear un commit y publicar la rama `codex/FEAT-019-busqueda-header` en `origin`
(`Seyth382/MEDLINK`). No supone aprobación final/cierre de T18, integración en
`main` ni despliegue. Se incluyen implementación del buscador, ajustes visuales,
pruebas, SDD, documentación y evidencia ficticia revisadas en esta conversación.

La comprobación final de la suite completa encontró una prueba de Historial
que aún esperaba el enlace en la barra fija: 301 correctas y una fallida.
Se adapta al recorrido hamburguesa→Historial, con simulación del diálogo en
JSDOM y restauración de sus descriptores tras cada prueba; no cambia producción.
La repetición completa pasa **302/302 pruebas frontend en 14 archivos**, lint,
formato, tipos y build. Backend conserva el resultado de 571 pruebas y controles
de §10; no se atribuye una nueva ejecución backend a este commit.

Revisión del conjunto pendiente: archivos de código/documentación/evidencia
del alcance, sin originales personales, configuración privada o resultados
generados ajenos a la entrega. Sin coincidencias en el control de patrones de
credenciales y datos personales conocidos; no constituye garantía de ausencia
de secretos. Remoto `main` comprobado en `03f0e72`, base de la rama; no existía
todavía la rama remota. Se solicita seguimiento técnico de la adaptación de la
prueba y de esta evidencia antes del commit.

Seguimiento del rol configurado `technical-reviewer` completado: **sin hallazgos
ni bloqueos técnicos**, preguntas indispensables o mejoras necesarias. Inspeccionó
el diff de la prueba, documentos y ambos logs sin editar ni ejecutar controles.
Confirma el ajuste del recorrido y restauración de descriptores; distingue la
publicación autorizada de la aceptación final pendiente. No constituye una
auditoría global ni comprobación independiente del remoto. T18 sigue pendiente.

## 22. Revisión final y cierre — 2026-11-23

El usuario confirma que FEAT-019 y FEAT-020 ya están revisadas y solicita
marcarlas como cerradas. Se registra hoy la aprobación final expresa de
FEAT-019 y se completa T18: **18/18 tareas completadas**.

Se conservan los resultados y límites de las verificaciones y las revisiones
técnicas independientes anteriores, sin hallazgos pendientes. El cierre incluye
el alcance implementado y sus ajustes posteriores documentados en estas tareas.
No se repiten pruebas de aplicación por este registro exclusivamente documental.
Actualizados especificación, plan, roadmap, índices y registro de cambios.

La integración previa en `main` está comprobada en el historial local mediante
el PR #17, commit `37389e1`. Este cierre no inicia la fase 6
ni autoriza un despliegue o nuevas operaciones de Git.
