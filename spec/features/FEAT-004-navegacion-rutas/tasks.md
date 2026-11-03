# FEAT-004 — Tareas de navegación por rutas

Estado del documento: Aprobado; implementación verificada y revisión final humana aprobada.
Fecha de preparación: 2026-11-01.
Última actualización: 2026-11-03.
Aprobación del documento completo: Usuario, 2026-11-01.
Base: Spec y plan aprobados por el usuario el 2026-11-01.
Autorización de implementación: Implementar y verificar la feature, usuario, 2026-11-01.

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Fuentes y uso

Desglose exclusivo de [spec.md](spec.md) y [plan.md](plan.md), sin nuevas reglas,
herramientas, dependencias o decisiones. La autorización de implementación se registra en la sección 10; las tareas se
marcan únicamente tras su ejecución real y con evidencia en la sección 11.
El registro de revisión de diseño se conserva en el plan y no aprueba las tareas.

Cada tarea define un resultado observable y dependencias anteriores. CA identifica
los criterios aprobados de la spec; la sección 8 traza su cobertura prevista,
sin presentarla como cumplimiento por sí sola. La sección 11 conserva resultados
y límites; el avance de la feature permanece en el roadmap.

## 2. Base y separación de responsabilidades

Fuentes: [plan, decisiones](plan.md#1-base-y-decisiones-técnicas),
[etapa 1](plan.md#1-separar-navegación-y-coordinación-de-acceso) y
[spec, fuentes y base](spec.md#2-fuentes-y-base-existente).

- [x] **T01 — Comprobar la base y los recursos aislados de verificación.**
  Resultado observable: versiones, imágenes, lockfile, comandos y configuración
  de partida identificados; recursos de pruebas y copia limpia separados de
  desarrollo. Disponibilidad y límites del navegador integrado registrados,
  conservando Windows y matriz real como diferidos y cambios locales ajenos.
  Dependencias: ninguna.

- [x] **T02 — Incorporar la dependencia aprobada con resolución reproducible.**
  Resultado observable: `react-router` 8.5.1 declarado como dependencia directa,
  transitivas fijadas con pnpm y tipos incluidos utilizados; instalación con
  lockfile reproducible, sin actualizar dependencias o versiones ajenas al plan.
  Dependencias: T01.

- [x] **T03 — Configurar rutas y estructura de página en la aplicación.**
  Resultado observable: configuración única de las rutas de la spec en `app/`,
  con `BrowserRouter` y `useTransitions={false}`; pantallas y enlaces se integran
  con esa configuración. La estructura admite el router de memoria de las pruebas
  sin mantener un catálogo de rutas diferente. No habilita funciones futuras.
  Dependencias: T02.

- [x] **T04 — Extraer el coordinador persistente de acceso.**
  Resultado observable: formularios, cliente HTTP y coordinación quedan en
  `features/auth/`; el coordinador vive por encima de las pantallas y conserva
  estados de comprobación, visitante, cuenta y error, generación de consultas
  y bloqueo de escritura. No depende del montaje de un formulario ni modifica API.
  Dependencias: T03.

## 3. Pantallas, sesión y navegación

Fuentes: [spec, mapa](spec.md#3-mapa-del-primer-recorrido),
[reglas](spec.md#4-reglas-de-navegación-y-sesión) y
[plan, etapa 2](plan.md#2-resolver-rutas-y-comprobar-sesión-antes-de-mostrar-identidad).

- [x] **T05 — Vincular las comprobaciones a la ubicación vigente.**
  Resultado observable: se conserva la preparación CSRF y consulta de cuenta;
  cada resultado se asocia a ubicación y generación actuales. El render muestra
  estado neutro antes de habilitar identidad o redirección y descarta consultas
  anteriores. Un error de conexión mantiene incertidumbre y recuperación explícita.
  Dependencias: T04.

- [x] **T06 — Resolver entrada y accesos según sesión comprobada.**
  Resultado observable: `/` dirige a ingreso o inicio; visitante en `/inicio`
  vuelve al ingreso y cuenta autenticada en ingreso/registro llega al inicio.
  La identidad solo aparece tras comprobación vigente. Las redirecciones usan
  `replace` y destinos constantes, sin retorno externo ni parámetros de redirección.
  Dependencias: T05.

- [x] **T07 — Integrar formularios con enlaces y limpieza al salir.**
  Resultado observable: ingreso y registro usan enlaces para navegar, cambiando
  URL y permitiendo Atrás/Adelante. Al abandonar la ruta se desmonta el formulario
  y se descartan contraseñas y errores locales; volver no recupera esos valores
  ni reenvía solicitudes. Ningún dato sensible se escribe en URL o historial.
  Dependencias: T06.

- [x] **T08 — Conectar registro, ingreso, inicio básico y cierre.**
  Resultado observable: registro exitoso vuelve al ingreso con aviso y sin
  autenticar; ingreso comprobado lleva al inicio y cierre confirmado al ingreso.
  El inicio reutiliza identidad y acciones existentes. Los avisos son transitorios
  en memoria y las transiciones usan los destinos aprobados sin bucles.
  Dependencias: T07.

- [x] **T09 — Incorporar la pantalla de ruta desconocida.**
  Resultado observable: una ruta de interfaz no reconocida muestra «Página no
  encontrada» y enlace a `/`, sin identidad privada ni enlaces activos a funciones
  pendientes. La pantalla no interpreta las rutas API como contenido de interfaz.
  Dependencias: T03, T05.

- [x] **T10 — Aplicar foco, título y semántica en cada pantalla.**
  Resultado observable: el título corresponde a la pantalla resuelta; el foco
  permite identificar el contenido nuevo y los errores. Navegación mediante
  enlaces y acciones mediante botones, con etiquetas en español y teclado.
  Dependencias: T08, T09.

## 4. Operaciones pendientes y recuperación de página

Fuentes: [plan, etapa 3](plan.md#3-coordinar-escrituras-cambios-de-ruta-y-respuestas-tardías),
[etapa 4](plan.md#4-invalidar-vistas-al-ocultar-y-recuperar-la-página) y
[spec, protección](spec.md#protección-y-errores).

- [x] **T11 — Mantener el bloqueo de escritura fuera de los formularios.**
  Resultado observable: una operación pendiente bloquea otro envío y la
  navegación ofrecida por la aplicación, incluso si se desmonta su formulario.
  Atrás/Adelante del navegador sigue funcionando; cambiar ubicación invalida
  avisos, actualizaciones y redirecciones del intento sobre la pantalla anterior.
  Dependencias: T04, T08.

- [x] **T12 — Reconciliar operaciones abandonadas sin repetirlas.**
  Resultado observable: una solicitud ya enviada mantiene su bloqueo hasta
  terminar; al abandonarla se descartan sus avisos/redirecciones y se consulta
  la sesión para la ubicación vigente. No se habilita identidad privada u otra
  escritura antes de resolver operación y reconciliación ni se finge cancelación.
  Dependencias: T05, T11.

- [x] **T13 — Conservar recuperación de errores y respuestas inciertas.**
  Resultado observable: ingreso/cierre inciertos recuperan sesión por consulta;
  registro incierto no inventa éxito; CSRF se renueva y espera nuevo envío explícito.
  Errores y cuotas no causan reintentos automáticos. Los resultados verifican
  vigencia y pantalla de origen antes de actualizar la interfaz.
  Dependencias: T12.

- [x] **T14 — Retirar la vista privada y campos sensibles al abandonar la página.**
  Resultado observable: `pagehide` y ocultación por visibilidad invalidan consultas
  y retiran síncronamente la región privada, sin esperar un efecto posterior a
  pintar. `pagehide` limpia también campos sensibles de formularios; una instantánea
  conservada no debe restaurar identidad visible ni contraseñas anteriores.
  Dependencias: T05, T07, T13.

- [x] **T15 — Revalidar al recuperar foco, visibilidad o página conservada.**
  Resultado observable: recuperación y `pageshow` mantienen estado neutro hasta
  comprobar sesión; eventos coincidentes se deduplican y respetan el bloqueo de
  escritura/reconciliación. No se lee la cookie HttpOnly ni se confía solo en
  cabeceras de caché para proteger el contenido anterior.
  Dependencias: T12, T14.

## 5. Resolución de HTML, API y archivos

Fuentes: [plan, etapa 5](plan.md#5-resolver-enlaces-directos-y-separar-html-api-y-archivos)
y [spec, CA-03 y CA-07](spec.md#6-criterios-de-aceptación).

- [x] **T16 — Aplicar la resolución HTML controlada en Vite.**
  Resultado observable: plugin local con la misma política en desarrollo y
  preview, con `appType: 'mpa'`, conservando transformación HTML y HMR. Solo
  solicitudes GET/HEAD de documento HTML de interfaz reciben `index.html`;
  espacios de archivos/herramientas y rutas de archivo con extensión quedan
  para Vite. Recursos ausentes o métodos de escritura no se convierten en la SPA.
  Dependencias: T03.

- [x] **T17 — Compartir el proxy API en desarrollo y preview.**
  Resultado observable: `/api` y sus subrutas se entregan al backend con destino
  y Host existentes; sus respuestas y errores no pasan por el fallback HTML.
  La clasificación usa pathname/encabezados y no construye rutas de filesystem
  desde entradas del usuario. No cambia API, Compose ni datos de backend.
  Dependencias: T16.

## 6. Pruebas y controles pertinentes

Fuentes: [plan, etapa 6](plan.md#6-verificar-documentar-y-entregar) y
[spec, aceptación](spec.md#6-criterios-de-aceptación).

- [x] **T18 — Probar rutas, accesos y transiciones con el router de memoria.**
  Resultado observable: la configuración real de pantallas se prueba con
  visitante/cuenta, entrada directa, redirecciones, registro sin ingreso automático,
  inicio/cierre, página desconocida y recuperación de errores, comprobando URL,
  contenido, avisos, foco y ausencia de información sensible en historial.
  Dependencias: T10, T13.

- [x] **T19 — Probar escrituras abandonadas y respuestas fuera de orden.**
  Resultado observable: con promesas controladas se demuestra bloqueo persistente,
  limpieza al navegar, descarte de avisos/redirecciones obsoletos y reconciliación
  en la ruta vigente. Se verifica ausencia de escrituras repetidas, incluidos
  pérdida de respuesta, rechazo CSRF y cuota, sin atribuir efectos a una cancelación.
  Dependencias: T12, T13.

- [x] **T20 — Probar retirada y recuperación de identidad por eventos de página.**
  Resultado observable: eventos controlados cubren ocultación, `pagehide`,
  `pageshow`, foco, sesión vencida/cambio de cuenta y fallos de comprobación;
  se comprueba retirada síncrona, limpieza de contraseñas, deduplicación y bloqueo
  de respuestas antiguas. No se presenta esta simulación como restauración real.
  Dependencias: T15.

- [x] **T21 — Ejecutar controles y regresiones del frontend.**
  Resultado observable: pasan lint, formato, tipos, pruebas y build existentes,
  con las regresiones de FEAT-003 adaptadas a la navegación y las comprobaciones
  T18–T20; lockfile y resolución final registrados sin actualizaciones ajenas.
  Dependencias: T17–T20.

- [x] **T22 — Ejecutar controles y regresiones del backend aislado.**
  Resultado observable: Ruff, Django, pruebas de acceso/sesiones/CSRF/cuotas y
  comprobaciones de migraciones del README pasan con PostgreSQL de pruebas,
  sin recursos de desarrollo alterados ni cambios de contratos, modelos o datos.
  Dependencias: T01.

## 7. Recorridos reales, documentación y entrega

Fuentes: [plan, etapa 6](plan.md#6-verificar-documentar-y-entregar),
[etapa 4](plan.md#4-invalidar-vistas-al-ocultar-y-recuperar-la-página) y
[spec, CA-03–CA-10](spec.md#6-criterios-de-aceptación).

- [x] **T23 — Reconstruir e integrar el recorrido real en desarrollo y preview.**
  Resultado observable: imagen frontend reconstruida tras añadir la dependencia;
  Compose, proxy, sesiones y CSRF reales permiten registro, ingreso, inicio,
  recarga y cierre en ambos modos. Quedan versiones, comandos y resultados
  registrados con datos ficticios, sin autenticación forzada como evidencia.
  Dependencias: T21, T22.

- [x] **T24 — Comprobar apertura directa y separación HTTP de recursos.**
  Resultado observable: en desarrollo y preview se abren y recargan rutas conocidas
  y una desconocida; GET/HEAD HTML funciona según el plan. API/health, API inexistente,
  archivos inexistentes incluso con `Accept: text/html` y métodos de escritura
  conservan su tratamiento, sin falso éxito HTML ni regresión de HMR en desarrollo.
  Dependencias: T23.

- [x] **T25 — Recorrer historial y abandono de operaciones en el navegador.**
  Resultado observable: Atrás/Adelante y redirecciones mantienen URL/pantalla
  coherentes, sin bucles ni reenvíos; cierre o cambio de cuenta no recuperan
  identidad anterior. Contrastar el recorrido real con T19 para operaciones
  pendientes y registrar qué casos fueron reales y cuáles controlados en pruebas.
  Dependencias: T23.

- [x] **T26 — Comprobar abandono y recuperación real de la página.**
  Resultado observable: en navegador integrado se abandona y recupera la página,
  comprobando estado neutro, revalidación y limpieza de datos. Registrar si hubo
  restauración real desde caché de navegación; si no se observa, explicar el
  límite y distinguirlo de T20, sin acreditar una restauración no ejecutada.
  Dependencias: T25.

- [x] **T27 — Comprobar teclado, foco, título y tamaños de pantalla.**
  Resultado observable: ingreso, registro, inicio y página desconocida se recorren
  en español por teclado, con foco y título correctos, errores comprensibles y
  mensajes largos sin desbordamiento a 360 y 1280 px en navegador integrado.
  Windows y matriz real siguen diferidos y no se dan por comprobados.
  Dependencias: T23.

- [x] **T28 — Repetir el recorrido desde copia limpia en macOS.**
  Resultado observable: fuentes y lockfile sin dependencias/builds del host
  construyen y ejecutan desarrollo/preview con recursos propios; se repiten
  apertura directa, recarga, proxy y recorrido funcional, conservando el lockfile.
  Registrar comandos, entornos, resultados y límites sin alterar desarrollo.
  Dependencias: T24–T27.

- [x] **T29 — Documentar funcionamiento y consolidar evidencia por criterio.**
  Resultado observable: README y documentación explican rutas, sesión, operaciones
  pendientes, resolución de recursos y requisitos futuros de alojamiento; tareas
  registran controles, recorridos reales, fallos y límites de cada criterio sin
  secretos o datos personales. Roadmap y changelog reflejan el estado real.
  Dependencias: T21, T22, T28.

- [x] **T30 — Obtener revisión técnica independiente de implementación.**
  Resultado observable: informe sobre código, pruebas y evidencia frente al SDD
  aprobado, con hallazgos tratados dentro del alcance. Correcciones pertinentes
  se verifican y vuelven a revisar; no quedan bloqueos críticos/altos sin resolver
  y las decisiones importantes o aceptación de riesgos corresponden al usuario.
  Dependencias: T29.

- [x] **T31 — Entregar el resultado para revisión final del usuario.**
  Resultado observable: diez criterios trazados a evidencia, cambios y límites
  explicados, documentación actualizada y revisión técnica registrada. La feature
  no se cierra hasta la aprobación final del usuario; ninguna comprobación
  no ejecutada se acredita por inferencia.
  Dependencias: T30.

## 8. Cobertura de aceptación prevista

| Criterio de spec | Tareas de implementación y comprobación |
|---|---|
| CA-01 | T03, T05–T07, T18, T23–T25, T28. |
| CA-02 | T08, T11–T13, T18–T19, T23, T25, T28. |
| CA-03 | T16–T17, T23–T24, T28. |
| CA-04 | T05, T07–T08, T11–T13, T18–T19, T25. |
| CA-05 | T04–T06, T11–T15, T19–T20, T25–T26. |
| CA-06 | T05–T08, T18–T19, T23, T25. |
| CA-07 | T09, T16–T18, T24, T28. |
| CA-08 | T07, T09–T10, T18, T27–T28. |
| CA-09 | T01–T02, T13, T17–T23, T28. |
| CA-10 | T29–T31. |

Es trazabilidad de diseño; no acredita resultados. Las limitaciones se conservarán
en la evidencia futura y el cierre seguirá sujeto al alcance y aprobación reales.

## 9. Autorización y revisión de preparación — 2026-11-01

El usuario aprobó el plan y solicitó continuar con tareas. Se registra esa
aprobación en el plan y se prepara únicamente este documento. No se ejecutaron
tareas de implementación, pruebas de aplicación, instalaciones, builds o servicios.
El diseño SDD completo fue revisado por el agente configurado `technical-reviewer`,
seleccionado mediante `agent_type="technical-reviewer"`: sin hallazgos demostrables
ni bloqueos técnicos identificados. Alcance, evidencia y límites están registrados
en la sección 7 del plan. La revisión no aprueba este desglose ni autoriza implementar.

Comprobación documental del principal: catorce documentos Markdown UTF-8/LF con
salto final, 158 enlaces locales/anclas válidos, tareas T01–T31 consecutivas y
pendientes, resultados observables y dependencias anteriores sin ciclos, y
cobertura prevista de los diez criterios. `git diff --check` sin incidencias.
Estos controles documentales no equivalen a pruebas de la aplicación ni a
ejecución de las tareas; la aprobación humana sigue pendiente.

## 10. Aprobación de tareas e implementación — 2026-11-01

El usuario indicó «feat actual aprobada, marcala e implemetala». Se registra
la aprobación completa de tareas y la autorización para implementar y verificar
FEAT-004 desde el SDD aprobado, cuya revisión independiente de diseño ya está
registrada en el plan. La implementación pasa a en progreso; esta autorización
no constituye revisión final ni cierre de la feature. Se conservan los cambios
locales preexistentes de documentación y la rama `codex/FEAT-004-navegacion-rutas`.

## 11. Evidencia de implementación — 2026-11-01

### Base, alcance y resolución (T01–T17)

- Rama existente `codex/FEAT-004-navegacion-rutas`; se conservaron los cambios
  documentales locales anteriores de constitución, cierre de FEAT-003 y SDD/ADR.
  No se hicieron commits, integración, publicación ni despliegue.
- Host macOS 14.6.1 ARM64, Docker Engine 29.8.0, Compose 5.5.1. Herramientas en
  contenedores: Node 24.22.1, pnpm 12.15.0, React/React DOM 19.3.1, Vite 8.3.3,
  TypeScript 6.0.3; Python 3.13.18 y Django 5.2.18. PostgreSQL 17.11 con digest
  del Compose existente. No se sustituyó la instalación global del host.
- `docker compose run --rm --no-deps -v /Users/nico/Desktop/MEDLINK/src/frontend:/work -w /work frontend pnpm add --save-exact --lockfile-only react-router@8.5.1`.
  Se añadió únicamente la dependencia directa aprobada y dos transitivas:
  `@remix-run/route-pattern` 0.22.1 y `cookie-es` 3.1.1; diff del lockfile sin
  versiones ajenas actualizadas. `docker compose build frontend` instaló con
  `--frozen-lockfile`; `docker compose up -d frontend` recreó el frontend.
- Configuración de rutas en `App`, `BrowserRouter useTransitions={false}` en la
  entrada y coordinador persistente `features/auth/useAccess.ts`. Ubicación y
  generación/época delimitan respuestas; formularios locales desmontables y avisos
  transitorios en memoria. Foco/títulos, estados neutros, error y recuperación.
- Escrituras sin reenvío automático, bloqueo fuera del formulario, descarte del
  resultado abandonado y reconciliación de sesión en la ubicación actual. CSRF,
  errores, cuotas y recuperación mantienen el contrato previo. Sin cambios de
  fuentes backend, Compose, API, modelos, permisos, almacenamiento o migraciones.
- `pagehide`/ocultación retiran la región con `flushSync` y desmontan formularios;
  recuperación deduplicada mediante foco/visibilidad/`pageshow`. Vite comparte
  resolución HTML controlada y proxy exacto `/api`/subrutas en dev y preview,
  con `appType: 'mpa'` y HMR conservado. No se construyen rutas de filesystem
  desde nombres enviados ni se habilitan funciones de salud pendientes.
- Documentación oficial contrastada durante implementación: BrowserRouter 8.5.1,
  manifiesto publicado del router, hooks de plugin y `appType` de Vite, con las
  fuentes enlazadas en la sección 3 del plan. La instalación real acreditó la
  compatibilidad prevista; no se cambió la versión aprobada.

### Controles y casos controlados (T18–T22)

Comandos ejecutados desde la raíz; pruebas y servicios dentro de contenedores.

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && pytest -v && python manage.py makemigrations --check --dry-run && python manage.py migrate --check && uv sync --locked'
docker compose --profile test run --rm tests sh -c 'python manage.py migrate --noinput && python manage.py migrate --check && uv sync --locked'
docker compose run --rm frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
```

Resultados: Ruff correcto y 33 archivos con formato; Django sin incidencias;
**68 pruebas backend aprobadas** en PostgreSQL de pruebas, con red `testing`,
credenciales ficticias y sin volúmenes de desarrollo. Incluyen sesión real, CSRF,
cuotas, aislamiento, fallos, persistencia y concurrencia. `makemigrations` no detectó
cambios. El primer `migrate --check` encontró el esquema base de pruebas sin
inicializar (pytest usa otra base temporal) y cortó ese comando antes de uv.
Se aplicaron explícitamente las migraciones existentes únicamente en esa base
ficticia aislada y la segunda ejecución pasó `migrate --check` y `uv sync --locked`
(16 paquetes resueltos, 13 comprobados). No se migró ni modificó la base de desarrollo.

Frontend: lint sin advertencias, Prettier, tipos estrictos, **31 pruebas aprobadas**
y build de 96 módulos. Las 10 regresiones originales siguen cubiertas, adaptadas
a enlaces y router de memoria; los 21 casos adicionales cubren matriz de entradas,
redirecciones, desconocida sin identidad, historial y limpieza, rechazo de destinos
externos, escrituras abandonadas con éxito/respuesta perdida/CSRF/cuota, bloqueo
persistente hasta reconciliar, descarte de consultas obsoletas y cambio de cuenta.
Los eventos controlados verifican retirada **dentro del manejador síncrono**,
limpieza de contraseñas y recuperación/deduplicación; no acreditan caché real.

En la primera pasada lint señaló una advertencia por acceder a la generación
mutable en un cleanup. Se retiró esa invalidación redundante: montaje/época ya
invalidan las consultas. La repetición de lint, tipos y regresiones pasó. El
formato se aplicó con Prettier existente, sin cambios de herramientas ni reglas.
La última pasada completa se ejecutó también sobre fuentes finales idénticas
al workspace en la copia limpia, con instalación reproducible (detalle inferior).

### Recorridos reales y HTTP (T23–T27)

Navegador integrado IAB de la sesión; versión de motor no expuesta como evidencia
verificable. No se usaron Playwright instalado, autenticación forzada, lectura de
cookies HttpOnly ni peticiones que sustituyeran el formulario para acreditar login.
Las cuentas y contraseñas del recorrido fueron ficticias; no se registran secretos.

- Desarrollo `127.0.0.1:5175` y preview `127.0.0.1:4175`, con el proxy y backend
  reales. Preview iniciado con `docker compose run --rm --name medlink-feat004-preview -p 127.0.0.1:4175:4175 frontend sh -c 'pnpm build && pnpm preview --host 0.0.0.0 --port 4175 --strictPort'`.
  Tras el ajuste final del aviso de registro, `docker exec medlink-feat004-preview pnpm build`
  actualizó el build servido. Registro confirmado → ingreso con aviso y campos
  vacíos; ingreso → inicio con correo propio; recarga conserva estado comprobado;
  cierre → ingreso con confirmación. Ejecutado en ambos modos con cuentas distintas.
- Abiertas y recargadas `/`, `/ingresar`, `/registro`, `/inicio` y `/desconocida`
  en ambos modos. Visitante en inicio vuelve a ingreso; cuenta autenticada que
  abre registro llega al inicio. URL/título/contenido coherentes y foco en el
  encabezado resuelto. Las consultas reales mostraron estado neutro durante recarga.
- Atrás/Adelante entre ingreso y registro descartó contraseñas, sin reenvío;
  después del cierre, Atrás no recuperó la cuenta anterior. Un cierre en una
  segunda vista, compartiendo host/cookies, impidió recuperar la identidad previa
  al volver desde un documento distinto. También se mostró una cuenta distinta
  tras ingresar con ella, sin conservar la identidad de la anterior.
- Ingreso real abandonado con Atrás hacia `/desconocida`: observado un botón
  «Procesando…» antes de salir; al terminar permaneció `/desconocida`, con enlace
  habilitado e identidad ausente. Volver mediante `/` mostró la cuenta comprobada,
  acreditando el efecto del servidor y su reconciliación sin forzar redirección
  sobre la desconocida. Registro/cierre pendientes, errores tardíos y orden de
  respuestas se controlaron en pruebas; no se atribuyen a este recorrido real.
- Abandono de documento desde registro con contraseña ficticia escrita y vuelta:
  campos vacíos al recuperar. Abandono/vuelta de privado tras cierre en otra vista:
  ingreso sin identidad anterior. **No se acreditó `pageshow.persisted` ni una
  restauración real desde bfcache**; el navegador no expuso esa señal mediante las
  capacidades usadas. La introspección de `performance.timeOrigin` no estuvo
  disponible en el evaluador de lectura. Estos recorridos no sustituyen la
  simulación controlada y no se presentan como prueba de caché real.
- Las cuatro pantallas se comprobaron a **360 y 1280 px**. Medición DOM:
  `innerWidth` y `document.documentElement.scrollWidth` iguales en cada caso.
  Registro incluyó los tres errores largos reales de contraseña corta/común/numérica,
  sin desbordamiento; resumen enfocado. Comprobados título y foco de las pantallas,
  Tab hacia campos, cierre y enlace de salida. La capacidad de viewport afecta a
  la pestaña seleccionada: se descartaron mediciones iniciales del ancho anterior
  y se repitieron las ocho combinaciones con igualdad de ancho explícita.
- HMR real: cambio temporal del rótulo de App observado sin recarga y luego
  restaurado. Sin marcador temporal en las fuentes finales. Consola revisada en
  el recorrido final de desarrollo, sin errores ni advertencias observados.

Matriz HTTP real mediante `node:http` desde el contenedor frontend con
`Host: 127.0.0.1`: **34 casos por modo**, 68 comprobaciones correctas en total.
GET/HEAD HTML de las cinco rutas y una desconocida profunda devuelven documento
correcto; ocho rutas reservadas/archivos/API ausentes mantienen 404 para GET/HEAD;
health JSON devuelve 200 y health solicitado como HTML conserva 406 de DRF;
POST/PUT/DELETE a registro y GET sin documento HTML no devuelven SPA (404).
HEAD no incluye cuerpo y mantiene tipo HTML en rutas de interfaz.

Dos expectativas del primer script se corrigieron sin cambiar la aplicación:
Host interno `frontend` obtuvo 403 por la restricción existente de Vite; se usó
Host local aprobado. Health con `Accept: text/html` obtuvo el 406 correcto de DRF,
por lo que se añadió el caso JSON 200 y se mantuvo HTML 406 como respuesta propia.
Script temporal: `/private/tmp/medlink-feat004-http.mjs`; ejecutado por stdin con
`docker compose exec -T frontend node --input-type=module - http://frontend:5175 http://medlink-feat004-preview:4175`.

### Copia limpia aislada en macOS (T28)

Copia de fuentes a `/private/tmp/medlink-feat004-clean`, sin `.git`, `.env`,
configuración de agentes, dependencias, builds, entornos Python o cachés del host.
`.env` propio exclusivamente ficticio; proyecto Compose `medlink-feat004-clean`,
red y volúmenes propios. Puertos 5275/8100 y preview 4275, sin tocar los recursos
operativos del proyecto original. Docker reutilizó capas de imágenes, sin copiar
`node_modules`/`dist` del host. La independencia es de fuentes/recursos, no una
reinstalación de Docker ni un borrado de su caché de imágenes.

```sh
docker compose -p medlink-feat004-clean --project-directory /private/tmp/medlink-feat004-clean build backend frontend
docker compose -p medlink-feat004-clean --project-directory /private/tmp/medlink-feat004-clean up -d --wait db
docker compose -p medlink-feat004-clean --project-directory /private/tmp/medlink-feat004-clean run --rm backend python manage.py migrate --noinput
docker compose -p medlink-feat004-clean --project-directory /private/tmp/medlink-feat004-clean up -d backend frontend
docker compose -p medlink-feat004-clean --project-directory /private/tmp/medlink-feat004-clean run --rm --name medlink-feat004-clean-preview -p 127.0.0.1:4275:4175 frontend sh -c 'pnpm build && pnpm preview --host 0.0.0.0 --port 4175 --strictPort'
docker compose -p medlink-feat004-clean --project-directory /private/tmp/medlink-feat004-clean run --rm frontend sh -c 'pnpm install --frozen-lockfile && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
```

Instalación frozen sin cambio de resolución, lint/formato/tipos correctos,
31 pruebas y build aprobados con fuentes frontend finales comparadas byte a byte.
Build final: CSS 11.02 kB, JS 269.14 kB (85.56 kB gzip); no se añade presupuesto
ni se infiere rendimiento de usuario a partir de esos tamaños.
SHA-256 del lockfile antes y después:
`077b71dbbf001c7efa0c69de824119d44a3bd2d39e1fb61cf958008a61a92c61`.

En navegador, repetidos registro/ingreso/inicio/recarga/cierre por formulario real
con dos cuentas ficticias nuevas, una por modo; apertura directa y recarga de las
cinco rutas en 5275 y 4275, con resultados esperados. Repetida la matriz HTTP
completa en esta red: **otras 68 comprobaciones correctas**. Las sesiones y datos
solo pertenecen a la base ficticia de la copia limpia. Cookies del mismo host
se comparten entre puertos y las bases distintas no reconocen sesiones ajenas;
no se presenta el cambio de puerto como aislamiento de cookies.

### Cobertura obtenida y límites (T29)

| Criterio | Evidencia y estado para revisión |
|---|---|
| CA-01 | Matriz de rutas con router de memoria y apertura directa real en cuatro servidores (dev/preview original y limpio). Cubierto. |
| CA-02 | Regresiones frontend/backend y registro/ingreso/cierre reales en ambos entornos y modos. Cubierto. |
| CA-03 | Apertura directa/recarga, proxy y recorrido desde copia limpia con lockfile conservado. Cubierto en macOS con Docker y navegador integrado. |
| CA-04 | Historial real, ingreso pendiente abandonado real y promesas controladas de registro/ingreso/cierre/reconciliación. Cubierto con distinción de casos reales y simulados. |
| CA-05 | Estados neutros, retirada síncrona y orden de respuestas en pruebas; recarga, cierre en otra vista y abandono/vuelta reales. Límite: restauración real bfcache no acreditada; no se infiere de eventos simulados. |
| CA-06 | Cuenta autenticada redirigida, destinos constantes y parámetros externos ignorados; sin datos sensibles en historial/URL. Cubierto. |
| CA-07 | Pantalla desconocida y 136 comprobaciones HTTP acumuladas entre entorno original y limpio, sin falso éxito SPA para API/archivos. Cubierto. |
| CA-08 | Títulos/foco y semántica en pruebas y teclado real; ocho combinaciones pantalla/ancho y errores largos sin desbordamiento. Cubierto en navegador integrado. |
| CA-09 | 34 pruebas frontend (incluidas las correcciones de la sección 12), 68 backend y controles pertinentes; backend/Compose sin cambios. Cubierto, con aislamiento de pruebas y copia limpia. |
| CA-10 | README, guía, índice, ADR, constitución pertinente, tareas y changelog actualizados. Revisión independiente de código y revisión final humana pendientes en este momento. |

Windows y la matriz real de escritorio/teléfonos siguen diferidos, sin acreditarse
ni bloquear el avance según la decisión vigente. No hay publicación o entorno de
producción. La aprobación de implementar no cierra la feature. T30 y T31 se
registrarán tras su ejecución real; los resultados anteriores no los anticipan.


## 12. Revisión técnica y tratamiento de hallazgos — 2026-11-01

Revisor configurado `technical-reviewer`, seleccionado mediante
`agent_type="technical-reviewer"`. Inspeccionó directamente instrucciones,
constitución, SDD, diff del frontend, archivos nuevos y contratos relacionados.
Distinguió los cambios documentales previos y confirmó backend/Compose sin cambios.
Usó la evidencia de la sección 11 y ejecutó únicamente inspecciones y
`git diff --check`, sin ejecutar pruebas ni modificar archivos. Sandbox heredado
con restricción de escritura de comportamiento, sin aislamiento independiente
acreditado. La revisión no concede aprobación humana ni cierre.

Informe inicial: **bloqueo técnico R-01 (Alta)** y **R-02 (Baja)**.

- **R-01**, `useAccess.ts` inicial, líneas 150–163 y 104–109: el indicador global
  de recuperación podía seguir activo al cambiar de ubicación. Una consulta
  antigua pendiente impedía invalidar identidad al recuperar foco de una ruta
  nueva; al terminar también podía continuar consultando esa ubicación, incluso
  durante una escritura iniciada allí. Afectaba CA-05/T15. Se reprodujo con
  `docker compose run --rm frontend pnpm test -t 'una recuperación obsoleta'`:
  la regresión falló mostrando el correo después del foco con sesión vencida.
- **Tratamiento de R-01**: recuperación identificada por época y propietario;
  un final antiguo solo limpia su propio indicador. Lecturas de recuperación y
  reintento explícito realizan una sola comprobación y descartan respuestas
  obsoletas; únicamente una escritura mantiene la reconciliación entre ubicaciones
  con su bloqueo persistente. La microtarea comprueba montaje, visibilidad,
  época y ausencia de escritura antes de consultar.
- **R-02**, sección 4 del plan: estado de preparación contradictorio con los
  encabezados y tareas. Se actualizó a implementación disponible y se identificaron
  las revisiones previas como antecedentes históricos.

Tres regresiones nuevas comprueban foco nuevo con la recuperación antigua aún
pendiente, liberación de la antigua durante otra recuperación sin borrar su dueño
ni duplicar consultas, y liberación durante una nueva escritura sin consultar
sesión, habilitar identidad o interferir con el envío. Se ejecutó:

```sh
docker compose run --rm frontend sh -c 'pnpm exec prettier --write src/features/auth/useAccess.ts src/app/App.test.tsx && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
```

Resultado posterior a la corrección: lint, formato y tipos correctos,
**34 pruebas frontend aprobadas**, build correcto (96 módulos; JS 269.28 kB,
85.59 kB gzip). Los 31 casos de la sección 11 siguen pasando; las tres regresiones
nuevas verifican la corrección, sin sustituir ni repetir por inferencia los
recorridos reales previos. La comprobación en copia limpia y la nueva revisión
independiente del alcance corregido siguen pendientes en este punto.


Nueva revisión independiente por el mismo agente configurado: **R-01 y R-02
resueltos, sin hallazgos pendientes ni bloqueos técnicos identificados**. Inspeccionó
la corrección, las tres regresiones, el plan y su tratamiento; ejecutó únicamente
`git diff --check`. Confirmó propiedad/época, deduplicación vigente, comprobación
previa de bloqueo, final que solo limpia al propietario y ausencia de reconciliación
obsoleta. No identificó decisiones adicionales ni mejoras que condicionaran entrega.
No ejecutó las pruebas ni concedió aprobación final. Conserva los límites de
bfcache, compatibilidad diferida y sandbox heredado de su informe anterior.

Terminó también la repetición posterior en copia limpia: instalación frozen,
lint, formato, tipos, **34 pruebas y build correctos**, sobre fuentes comparadas
byte a byte y lockfile conservado. La primera evidencia de 31 pruebas es el
antecedente previo a esta corrección. Build final: JS 269.28 kB (85.59 kB gzip).
Después se reconstruyó la imagen frontend y se actualizaron ambos builds de
preview con fuentes corregidas. Comprobación final en navegador integrado:
ingreso → registro → Atrás al ingreso, títulos/foco correctos y sin errores o
advertencias de consola observados. Esta comprobación breve no se presenta como
repetición del recorrido íntegro de la sección 11; sus regresiones sí se repitieron.

## 13. Entrega para revisión final — 2026-11-01

T01–T31 ejecutadas con evidencia y correcciones registradas. La implementación
queda disponible en la rama de trabajo y en `http://127.0.0.1:5175/ingresar` para
revisión del usuario. CA-10 dispone ahora de documentación y revisión independiente
sin bloqueos; **la aprobación final humana sigue pendiente**. FEAT-004 conserva
estado global `[~]` y no se cierra por terminar estas tareas. No se realizaron
commits, integración, publicación ni despliegue.

Límites conservados: restauración real desde bfcache no acreditada, aunque sí se
verificaron eventos controlados y abandono/regreso reales; Windows y matriz real
de navegadores/teléfonos diferidos según la decisión vigente. Los servicios de
preview, copia limpia y PostgreSQL de pruebas se detienen al terminar; los volúmenes
nombrados se conservan, sin borrado de datos ni cambios de los servicios habituales.


## 14. Autorización de commits y publicación de rama — 2026-11-01

El usuario solicita realizar los commits pendientes y subirlos a GitHub. Autoriza
registrar los cambios documentales de FEAT-003 y el trabajo de FEAT-004 en commits
Conventional Commits y publicar `codex/FEAT-004-navegacion-rutas` en el remoto
existente. Esta autorización no aprueba el cierre de FEAT-004 ni la integración
en `main`; la revisión final del resultado permanece pendiente.

## 15. Revisión final y cierre — 2026-11-03

El usuario indicó «prefecto, tambien esta bien la feat004 y 005» después de
revisar el estado y la reorganización del roadmap. Se registra su aprobación
final del resultado y el cierre de FEAT-004 en el alcance implementado.
Los estados pendientes de las entregas anteriores son antecedentes fechados.

T01–T31 realizadas, criterios trazados, documentación actualizada y revisión
técnica independiente sin hallazgos pendientes tras las correcciones. Se conserva
la evidencia de las secciones 11 y 12: 34 pruebas frontend y 68 backend, controles
y copia limpia. No se repitieron suites por este cierre documental.

Windows y la matriz real de navegadores/teléfonos siguen diferidos; la
restauración real desde bfcache no está acreditada. El cierre no amplía esas
comprobaciones ni acredita un despliegue de producción.

Se actualizan roadmap, SDD y referencias de estado. Esta aprobación no inicia
otra feature ni autoriza nuevas publicaciones, integraciones o despliegues.
