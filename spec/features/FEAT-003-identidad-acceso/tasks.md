# FEAT-003 — Tareas de identidad y acceso

Estado del documento: Aprobado por el usuario el 2026-10-30.
Fecha de preparación: 2026-10-29.
Aprobación del documento completo: Usuario, 2026-10-30.
Implementación: Autorizada e iniciada el 2026-10-30.
Ajuste de alcance aprobado por el usuario: 2026-10-31, T38–T42 diferidas fuera del cierre.
Revisión final y cierre: Aprobados por el usuario el 2026-10-31; feature completada.

## 1. Fuentes y uso

Desglose exclusivo de [spec.md](spec.md) y [plan.md](plan.md), aprobados por el
usuario el 2026-10-29. La aprobación del usuario del 2026-10-30 habilita implementar estas tareas.

El avance y los límites se registran abajo; T38–T42 quedan diferidas fuera de
los requisitos de cierre y avance por decisión del usuario del 2026-10-31.
Los registros del 2026-10-30 conservan el alcance que regía entonces. Los criterios de
aceptación se identifican como CA y se trazan en la sección 9. No introducir
herramientas, reglas, contratos o decisiones diferentes de las dos fuentes;
si falta una decisión necesaria, consultar al usuario antes de continuar con
el trabajo afectado.

## 2. Preparación, registro y persistencia

Fuentes: [plan, base](plan.md#1-base-y-decisiones-técnicas),
[etapa 1](plan.md#1-preparar-cuentas-y-persistencia-de-intentos) y
[spec, registro y contraseña](spec.md#4-alcance-y-reglas).

- [x] **T01 — Comprobar la base y los recursos de verificación.**
  Resultado observable: versiones, imágenes, lockfiles y entorno Compose de
  partida identificados; recursos de pruebas separados de desarrollo y
  disponibilidad o limitaciones de Windows, navegadores y teléfonos registradas.
  No se actualizan dependencias ni se da por comprobado un entorno inaccesible.
  Dependencias: ninguna.

- [x] **T02 — Delimitar las entradas de registro e ingreso.**
  Resultado observable: los serializers admiten únicamente los campos del
  contrato; rechazan desconocidos, preservan contraseñas con espacios y Unicode
  y validan la confirmación de registro sin permitir elegir identidad o permisos.
  Dependencias: T01.

- [x] **T03 — Aplicar la política de contraseña al alta.**
  Resultado observable: el registro invoca explícitamente los validadores
  acordados y comprueba longitud de 12–128 caracteres, con errores en español.
  La autenticación no impone retroactivamente la política de alta a cuentas internas.
  Dependencias: T02.

- [x] **T04 — Implementar la creación ordinaria transaccional.**
  Resultado observable: el caso de uso reutiliza el manager y persiste una
  cuenta activa sin privilegios ni sesión nueva; la unicidad concurrente produce
  un conflicto controlado tras el rollback, sin modificar la cuenta existente.
  Dependencias: T03.

- [x] **T05 — Definir la tabla técnica de cuotas y su migración.**
  Resultado observable: una migración aditiva incorpora la única tabla prevista,
  con clave única por ámbito/origen, contador y período; no modifica usuarios
  ni reescribe migraciones anteriores.
  Dependencias: T01.

- [x] **T06 — Verificar la migración sobre PostgreSQL aislado.**
  Resultado observable: aplicar las migraciones explícitamente y repetirlas
  conserva las cuentas ficticias existentes, crea la tabla de cuotas y no deja
  migraciones pendientes ni cambios de modelos sin migración.
  Dependencias: T05.

## 3. Cuotas y recuperación

Fuentes: [plan, límites](plan.md#1-base-y-decisiones-técnicas) y
[etapa 2](plan.md#2-implementar-las-cuotas-antes-de-autenticar-o-crear).

- [x] **T07 — Identificar el origen y las claves de cuota.**
  Resultado observable: las claves HMAC representan los ámbitos aprobados sin
  persistir correo o IP en claro; solo `REMOTE_ADDR` determina la IP. Cabeceras
  reenviadas no cambian el origen y queda explícita la cuota compartida por Vite.
  Dependencias: T06.

- [x] **T08 — Reservar una cuota individual de forma atómica.**
  Resultado observable: la creación concurrente del contador es segura; una
  transacción corta bloquea y actualiza la fila, inicia el período en el primer
  intento admitido y reutiliza el contador al vencer.
  Dependencias: T07.

- [x] **T09 — Coordinar las dos cuotas de ingreso.**
  Resultado observable: ambos contadores se adquieren en orden estable y se
  comprueban/actualizan conjuntamente. La reserva queda confirmada antes de
  autenticar o crear; un rechazo posterior no devuelve la cuota consumida.
  Dependencias: T08.

- [x] **T10 — Aplicar límites, espera y recuperación por vencimiento.**
  Resultado observable: rigen 5 ingresos por correo + IP y 30 por IP en 15 minutos,
  y 5 registros por IP en una hora; el exceso devuelve 429 con `Retry-After`, sin
  consumir más cuota. Se cuentan éxitos y rechazos en el punto fijado en el plan,
  sin depender de la existencia del correo ni suspender cuentas.
  Dependencias: T09.

- [x] **T11 — Incorporar limpieza acotada de cuotas vencidas.**
  Resultado observable: la limpieza prevista afecta únicamente contadores
  vencidos; no altera cuentas, sesiones, documentos ni cuotas todavía vigentes.
  Dependencias: T10.

- [x] **T12 — Rechazar operaciones si falla la persistencia de cuotas.**
  Resultado observable: una indisponibilidad conocida de PostgreSQL devuelve
  el error de disponibilidad previsto; no se omite el límite ni se continúa
  hacia autenticación o creación de cuenta.
  Dependencias: T10.

## 4. API, CSRF y sesiones

Fuentes: [plan, etapa 3](plan.md#3-exponer-la-api-de-acceso-y-proteger-las-escrituras),
[etapa 4](plan.md#4-completar-el-ciclo-de-sesión) y
[spec, sesión y permisos](spec.md#4-alcance-y-reglas).

- [x] **T13 — Preparar rutas y respuestas del contrato de acceso.**
  Resultado observable: las rutas quedan agrupadas bajo `/api/auth/`; los errores
  usan `code`, `message` y `errors` cuando corresponda, con estados HTTP del plan
  y sin detalles internos. Las respuestas de acceso/cuenta incluyen `no-store`.
  Dependencias: T02, T12.

- [x] **T14 — Preparar CSRF y proteger el despacho de escrituras.**
  Resultado observable: `GET csrf/` devuelve token y prepara cookie; las vistas
  de escritura aplican `csrf_protect`, también para visitantes, y admiten
  `X-CSRFToken`. Se conserva el mismo origen y no se habilita CORS general.
  Dependencias: T13.

- [x] **T15 — Implementar la consulta mínima de sesión.**
  Resultado observable: `GET session/` responde 200 con solo `authenticated`
  booleano, de acuerdo con la sesión y actividad actuales; no revela identidades
  ni convierte un fallo de disponibilidad en estado anónimo satisfactorio.
  Dependencias: T14.

- [x] **T16 — Implementar la consulta privada de cuenta actual.**
  Resultado observable: `GET me/` devuelve solo `id` y `email` del usuario de la
  solicitud; sin sesión válida rechaza el acceso. No acepta un identificador
  para consultar otras cuentas ni expone listados.
  Dependencias: T15.

- [x] **T17 — Publicar el registro con cuotas y CSRF.**
  Resultado observable: `POST register/` conecta validación, reserva de cuota y
  creación; devuelve 201 con mensaje solo tras persistir, sin iniciar sesión.
  Duplicados y sesión ya autenticada producen los conflictos previstos.
  Dependencias: T04, T10, T14.

- [x] **T18 — Publicar el ingreso con expiración absoluta.**
  Resultado observable: `POST login/` usa `authenticate` y `login`, renueva la
  identidad de sesión y devuelve 204 tras persistirla. La expiración es una
  fecha UTC de ingreso + 12 horas, sin renovación por actividad; cookies según
  el plan. Credenciales erróneas, cuenta inexistente e inactiva tienen rechazo
  equivalente y una sesión autenticada debe cerrarse antes de cambiar de cuenta.
  Dependencias: T10, T14, T16.

- [x] **T19 — Publicar el cierre de la sesión actual.**
  Resultado observable: `POST logout/` usa la invalidación Django y responde 204,
  también si ya no hay sesión. La cookie anterior deja de autorizar y otras
  sesiones independientes de la cuenta conservan su acceso.
  Dependencias: T18.

- [x] **T20 — Comprobar las políticas de acceso y métodos.**
  Resultado observable: se conservan sesión y autenticación requeridas por
  defecto; solo las excepciones del contrato son públicas. GET no registra,
  autentica ni cierra cuentas y health mantiene su contrato anterior.
  Dependencias: T15–T19.

## 5. Pruebas de integración del backend

Fuentes: [plan, verificación](plan.md#6-verificar-la-integración-y-documentar) y
[spec, criterios](spec.md#6-criterios-de-aceptación).

- [x] **T21 — Probar registro y autenticación HTTP reales.**
  Resultado observable: pruebas con cuentas ficticias cubren campos desconocidos,
  privilegios, correo normalizado/alias, política y confirmación de contraseña,
  cuenta ordinaria, rechazo equivalente de credenciales y acceso con contraseñas
  internas anteriores. Se comprueban persistencia y ausencia de cambios rechazados.
  Dependencias: T20.

- [x] **T22 — Probar registros concurrentes.**
  Resultado observable: solicitudes que compiten por el mismo correo, incluidas
  variantes de mayúsculas, dejan una sola cuenta; las demás reciben el rechazo
  controlado, sin error interno ni modificaciones a la cuenta ganadora.
  Dependencias: T21.

- [x] **T23 — Probar períodos, claves y fallos de cuotas.**
  Resultado observable: pruebas cubren todos los límites, éxitos y rechazos,
  recuperación al vencer, `Retry-After`, cabeceras ignoradas, correo inexistente,
  persistencia, limpieza acotada y rechazo ante fallo de base sin efectos de acceso.
  Dependencias: T11, T12, T21.

- [x] **T24 — Probar atomicidad bajo concurrencia de cuotas.**
  Resultado observable: conexiones/transacciones concurrentes no exceden los
  límites acordados, no crean contadores duplicados ni consumen parcialmente
  cuotas cuando otra cuota impide la operación.
  Dependencias: T23.

- [x] **T25 — Probar sesión, actividad y aislamiento entre cuentas.**
  Resultado observable: ingreso real, consultas y cookies acreditan identidad
  propia, renovación de clave al ingresar, expiración absoluta, falta de
  renovación por actividad, desactivación con sesión previa y cierre limitado
  a la sesión actual. Reutilizar la cookie cerrada no recupera acceso.
  Dependencias: T21.

- [x] **T26 — Probar CSRF real y métodos sin efectos de acceso.**
  Resultado observable: con comprobaciones CSRF activadas, registro, ingreso y
  cierre rechazan tokens ausentes/inválidos sin sus efectos persistentes y
  funcionan con token válido, incluidas las escrituras anónimas. GET no produce
  esos efectos y el token se puede preparar de nuevo tras ingresar.
  Dependencias: T25.

## 6. Frontend y pruebas de comportamiento

Fuentes: [plan, etapa 5](plan.md#5-integrar-las-pantallas-react),
[verificación](plan.md#6-verificar-la-integración-y-documentar) y
[spec, interfaz y fallos](spec.md#interfaz-y-recuperación-de-fallos).

- [x] **T27 — Implementar el adaptador de API de la feature.**
  Resultado observable: `fetch` usa el mismo origen, cookies y CSRF; distingue
  respuestas con/sin contenido, errores HTTP, transporte e interpretación y
  códigos de aplicación, sin reintentar escrituras automáticamente.
  Dependencias: T20.

- [x] **T28 — Gestionar el estado de sesión y la pantalla activa.**
  Resultado observable: `src/features/auth/` y `App` coordinan comprobación,
  visitante, cuenta, error y operación pendiente en una URL con estado React.
  Arranque, recarga y retorno de foco consultan al servidor; respuestas obsoletas
  no restauran identidades anteriores y no se guardan tokens en almacenamiento web.
  Dependencias: T27.

- [x] **T29 — Construir el formulario de registro.**
  Resultado observable: formulario en español con campos, etiquetas, foco y
  errores asociados; evita envíos duplicados, presenta éxito solo con 201 y
  permite iniciar sesión después. Ante registro incierto indica intentar acceso;
  las contraseñas se limpian al salir del formulario.
  Dependencias: T28.

- [x] **T30 — Construir el formulario de ingreso.**
  Resultado observable: ingreso en español, accesible por teclado y con mensajes
  del contrato; tras 204 comprueba sesión/cuenta antes de mostrar identidad.
  Solo aparece para visitantes y limpia credenciales al salir.
  Dependencias: T29.

- [x] **T31 — Construir la pantalla de cuenta y cierre.**
  Resultado observable: muestra únicamente el correo propio y cierre de sesión,
  con presentación adaptable y semántica. Tras cerrar o detectar sesión vencida
  o inactiva retira la identidad; no anticipa pantallas de salud o personal.
  Dependencias: T30.

- [x] **T32 — Resolver incertidumbre y recuperación CSRF en la interfaz.**
  Resultado observable: pérdida de respuesta de ingreso/cierre dispara consulta
  de estado; si también falla, muestra incertidumbre sin identidad previa.
  Rechazo CSRF prepara nuevo token y espera envío explícito; cuota y caída de API
  muestran errores recuperables sin afirmar éxito ni provocar escrituras repetidas.
  Dependencias: T31.

- [x] **T33 — Probar formularios y cambios de identidad.**
  Resultado observable: Vitest/Testing Library cubren validación, teclado,
  mensajes, operaciones pendientes, ausencia de envíos duplicados/reintentos,
  respuestas obsoletas, expiración detectada, incertidumbre y recuperación CSRF;
  los casos no sustituyen la evidencia de cookies/CSRF del backend y navegador.
  Dependencias: T32.

## 7. Controles y recorridos reales

Fuentes: [plan, etapa 6](plan.md#6-verificar-la-integración-y-documentar) y
[spec, verificación](spec.md#7-verificación-y-preparación-técnica-posterior).

- [x] **T34 — Ejecutar controles y regresiones backend.**
  Resultado observable: pasan Ruff, formato, comprobaciones Django, migraciones
  y suite backend pertinente, incluido health. Quedan registrados comandos,
  resultados y comprobación de que ejecutar/limpiar pruebas no altera desarrollo.
  Dependencias: T22, T24, T26.

- [x] **T35 — Ejecutar controles frontend.**
  Resultado observable: pasan lint, formato, tipos, pruebas y build con versiones
  y lockfile conservados, sin dependencias nuevas ni incorporación de Playwright.
  Dependencias: T33.

- [x] **T36 — Recorrer acceso integrado con Compose real.**
  Resultado observable: navegador, Vite y backend acreditan registro, ingreso,
  recarga, cuenta y cierre, cookies, cuotas a través del proxy y fallo/recuperación
  de API. Se comprueban desarrollo y preview con backend accesible por el proxy,
  sin mostrar éxito o identidad ante resultados inciertos.
  Dependencias: T34, T35.

- [x] **T37 — Repetir desde copia limpia en macOS.**
  Resultado observable: instalación y arranque documentados, migración explícita,
  edición, preview y recorrido funcional se repiten con versiones y lockfiles
  fijados; se conservan comandos, resultados y límites reales.
  Dependencias: T36.

### Validación diferida fuera del cierre — decisión del 2026-10-31

T38–T42 conservan sus procedimientos para retomarlos cuando se acuerde y haya
equipos. No están realizadas ni condicionan el cierre o las siguientes features.
El diseño adaptable sigue comprobándose en el navegador integrado.

- [ ] **T38 — Repetir desde copia limpia en Windows/PowerShell (diferida).**
  Resultado observable: el mismo recorrido de instalación, arranque, edición y
  preview funciona en Windows con versiones registradas; un entorno inaccesible
  permanece pendiente y no se acredita mediante macOS o navegador integrado.
  Dependencias: T37.

- [ ] **T39 — Comprobar navegadores de escritorio en macOS (diferida).**
  Resultado observable: Chrome, Edge, Firefox y Safari reales recorren registro,
  ingreso, recarga, error y cierre; se registran versiones, teclado, estilos,
  consola y ausencia de desbordamiento a 360 y 1280 px.
  Dependencias: T36.

- [ ] **T40 — Comprobar navegadores de escritorio en Windows (diferida).**
  Resultado observable: Chrome, Edge y Firefox reales cubren los mismos casos
  y anchos, con versiones, teclado, estilos, consola y resultados registrados.
  Dependencias: T38.

- [ ] **T41 — Comprobar Chrome en Android (diferida).**
  Resultado observable: un teléfono real recorre registro, ingreso, recarga,
  error y cierre al ancho nativo; se registran versión, estilos, consola y
  desbordamiento, mediante acceso local sin publicar servicios.
  Dependencias: T36.

- [ ] **T42 — Comprobar Safari en iPhone (diferida).**
  Resultado observable: un iPhone real cubre los mismos casos al ancho nativo,
  con versión, estilos, consola, desbordamiento y acceso local registrados.
  Si falta un dispositivo, la comprobación permanece pendiente.
  Dependencias: T36.

## 8. Evidencia, documentación y revisión final

Fuentes: [plan, cierre de verificación](plan.md#6-verificar-la-integración-y-documentar)
y [spec, CA-16](spec.md#6-criterios-de-aceptación).

- [x] **T43 — Documentar el funcionamiento y consolidar evidencia.**
  Resultado observable: README y guía del backend explican API, sesiones, CSRF,
  cuotas, origen compartido del proxy, arranque y preview; cada comprobación
  realizada tiene entorno, comando/procedimiento, resultado y límites registrados,
  sin secretos, cookies, cuerpos de autenticación ni datos personales reales.
  Dependencias: T37. T38–T42 se documentan como diferidas fuera del cierre.

- [x] **T44 — Obtener revisión técnica independiente de implementación.**
  Resultado observable: informe del revisor sobre código, pruebas y evidencia
  contrastados con el SDD aprobado; hallazgos tratados dentro del alcance y
  correcciones relevantes verificadas/revisadas. No quedan bloqueos críticos o
  altos sin resolver; las decisiones importantes se consultan al usuario.
  Dependencias: T43.

- [x] **T45 — Entregar el resultado para revisión final del usuario.**
  Resultado observable: criterios vigentes trazados a evidencia, CA-14 diferido, documentación
  y estado actualizados y límites explícitos; entrega de cambios y verificaciones.
  El cierre de la feature permanece pendiente hasta la revisión final del usuario.
  Dependencias: T44.

## 9. Cobertura de aceptación

Correspondencia vigente tras el ajuste del 2026-10-31; la evidencia ejecutada
y sus límites figuran en la sección 12 y su aplicación al alcance actual en la 15.
T38–T42 son comprobaciones futuras, fuera de las dependencias de aceptación:

| Criterio de spec | Tareas de implementación y comprobación |
|---|---|
| CA-01 | T02–T04, T17, T21, T29, T36–T37. |
| CA-02 | T02–T04, T17, T21–T22. |
| CA-03 | T02, T04, T17, T21. |
| CA-04 | T18, T21, T30, T36–T37. |
| CA-05 | T15–T18, T25, T28, T36–T37. |
| CA-06 | T16, T20–T21, T25. |
| CA-07 | T19, T25, T31, T36–T37. |
| CA-08 | T15–T16, T25, T28, T31–T33. |
| CA-09 | T14, T17–T20, T26–T27, T32. |
| CA-10 | T05–T12, T17–T18, T23–T24, T36. |
| CA-11 | T12–T13, T27–T28, T29–T33, T36. |
| CA-12 | T29–T31, T33, T36–T37; navegador integrado a 360 y 1280 px. |
| CA-13 | T01, T37, T43; copia limpia en macOS. |
| CA-14 | Fuera del alcance vigente; T38–T42 se conservan diferidas. |
| CA-15 | T06, T20–T26, T33–T37. |
| CA-16 | T43–T45. |

## 10. Registro documental y evidencia posterior

El usuario aprobó `plan.md` el 2026-10-29 y solicitó este desglose exclusivamente
desde spec y plan, con tareas pequeñas, ordenadas y verificables, sin decisiones
nuevas ni implementación. Esa instrucción no aprueba las tareas por anticipación.

La revisión independiente del diseño SDD completo del 2026-10-29 se registra en
`plan.md`: sin hallazgos demostrables ni decisiones nuevas necesarias. No
sustituye la aprobación humana de estas tareas ni autoriza implementar. Este
documento conservará después la evidencia de ejecución, fallos, limitaciones y
revisión técnica del código.
Al terminar la preparación del 2026-10-29 no se había ejecutado ninguna tarea
ni prueba de aplicación. La autorización y evidencia posterior están abajo.

Comprobación documental del 2026-10-29: diez documentos UTF-8/LF con salto final,
116 enlaces locales y anclas válidos y `git diff --check` sin incidencias.
Verificados 45 identificadores consecutivos, resultados observables y dependencias
anteriores sin ciclos, cobertura prevista de los dieciséis criterios y enlaces
de tareas únicamente a spec y plan. No hay código modificado ni pruebas de
aplicación ejecutadas por esta preparación.


## 11. Autorización de implementación — 2026-10-30

El usuario indicó «feat003 aprobada, marcala e implementala»: aprueba las tareas
y autoriza implementar spec, plan y tareas. Posteriormente confirmó dejar
pendientes las comprobaciones en equipos no disponibles. Esto no acredita
compatibilidad ni cierra la feature; se conserva el alcance de la matriz.


## 12. Evidencia de implementación — 2026-10-30

Entorno: macOS 14.6.1 (23G93), ARM64; Docker Engine 29.8.0. Contenedores con
Python 3.13.18, uv 0.13.6, Node 24.22.1, pnpm 12.15.0 y PostgreSQL 17.11.
Django 5.2.18 y DRF 3.18.3; versiones, imágenes y lockfiles existentes conservados.
Rama existente `codex/FEAT-003-identidad-acceso`. Se conservaron los cambios
previos de cierre de FEAT-002 y preparación SDD, sin integrarlos ni versionarlos.

### Backend: T01–T26, T34

Archivos: `apps/accounts/{serializers,services,views,urls}.py`, `AccessQuota`,
migración aditiva `0002_accessquota`, comando `clean_access_quotas`, ajustes y
rutas principales. Contratos, límites y decisiones locales implementan el plan.
El backend rechaza campos ajenos, preserva contraseña exacta, valida política
tras reserva de cuota y crea solo cuentas ordinarias. Las dos cuotas de ingreso
se reservan juntas con bloqueo PostgreSQL y orden estable; un rechazo no consume
parcialmente ni autentica. Las claves HMAC no guardan correo/IP en claro.

Comando final ejecutado:

```sh
docker compose --profile test run --rm tests sh -c 'ruff format . && ruff check . && ruff format --check . && python manage.py check --database default && pytest -q && python manage.py makemigrations --check --dry-run'
```

Resultado: Ruff y formato correctos, Django sin incidencias, **68 passed in
28.43s**, sin cambios de modelos pendientes. La suite incluye las regresiones de
FEAT-002/health. CSRF está activado en clientes de registro/ingreso/cierre; no se
usa autenticación forzada para acreditar acceso HTTP. Cubre validación,
privilegios, normalización/alias, contraseña interna anterior, duplicado y
registro concurrente (4 solicitudes, una cuenta), mensajes equivalentes,
actividad, aislamiento, rotación, expiración absoluta y falta de renovación,
reapertura con cookie, logout repetido y sesiones independientes.

También verifica cuotas para identidades inexistentes, cabeceras ignoradas,
consumo de éxitos/rechazos, 429/espera, reutilización al vencer, limpieza y fallo
cerrado de base. Reservas concurrentes con conexiones propias admiten exactamente
5 por correo/IP o 30 por IP, sin filas duplicadas ni consumo parcial. La prueba
de migración repetida conserva una cuenta ficticia y sus credenciales persistidas.

```sh
docker compose --profile test run --rm tests sh -c 'python manage.py makemigrations --check --dry-run && python manage.py migrate --noinput && python manage.py migrate --check && ruff format --check .'
docker compose exec backend python manage.py migrate --noinput
docker compose exec backend python manage.py migrate --check
```

Resultado: migraciones explícitas correctas en PostgreSQL de pruebas y desarrollo;
ninguna pendiente. La migración de desarrollo agregó solo la tabla de cuotas.
Antes/después de la suite final se obtuvo una huella SHA-256 ordenada de usuarios,
sesiones y cuotas de desarrollo: idéntica
`2bf6b929d8c433b5b8b8a1bdc0cd3457f24f09e133d1a9d5c337093a54ca4f49`.
La comparación no imprimió contenido, contraseñas ni cookies. Los contenedores de
pruebas usan exclusivamente red testing y tmpfs, sin volúmenes de desarrollo.

### Frontend: T27–T33, T35

`src/features/auth/` contiene adaptador `fetch` y formularios; `App` coordina
estados de comprobación, visitante, cuenta y error. Respuestas se validan en
runtime, incluidas 201 y 204, sin reintento automático. Generaciones de consulta
descartan respuestas anteriores; las contraseñas se eliminan al salir del
formulario. Los inputs no truncan Unicode con límites UTF-16 distintos de los
caracteres contados por Python; el backend valida longitud autoritativamente.

```sh
docker compose run --rm frontend sh -c 'pnpm format && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
```

Resultado: formato, lint y tipos correctos; **10 pruebas aprobadas** y build
correcto (18 módulos). Casos: registro/ingreso/cierre, confirmación y foco,
limpieza de contraseña, bloqueo de duplicados, preservación de espacios,
recuperación CSRF explícita, ingreso/cierre con respuesta perdida, incertidumbre
sin identidad, registro incierto, cuota, expiración por foco, caída inicial y
respuesta de identidad obsoleta. jsdom no acredita compatibilidad visual real.

Las primeras pasadas detectaron formato Ruff, un efecto React y opciones de
Testing Library no admitidas por los tipos; se corrigieron antes de estos
resultados finales. No se cambiaron dependencias o versiones para resolverlos.

### Integración y copia limpia: T36–T37

Navegador integrado mediante CUA, Vite y Django reales. En desarrollo
`http://127.0.0.1:5175/` se verificó registro ficticio sin ingreso automático,
ingreso con mayúsculas y espacios/Unicode en contraseña, cuenta, recarga y cierre.
Se comprobó rechazo de credenciales por envío con Enter, foco y navegación Tab.
La evidencia de flags de cookies, rotación e invalidación es HTTP de backend;
el recorrido en navegador acredita envío real de cookies y CSRF por el proxy.

Sin desbordamiento horizontal en comprobaciones DOM a 360 y 1280 px: ancho del
documento igual al viewport. Se inspeccionaron registro, ingreso y cuenta; el
registro móvil permite desplazamiento vertical. Capturas revisadas y consola
sin errores/avisos de aplicación en recorridos satisfactorios de desarrollo y
preview. Esto solo acredita el navegador integrado, no Chrome/Edge/Firefox/Safari.

```sh
docker compose run --rm -p 127.0.0.1:4175:4175 frontend sh -c 'pnpm build && pnpm preview --host 0.0.0.0 --port 4175 --strictPort'
```

En `http://127.0.0.1:4175/` se verificó ingreso, consulta, recarga y cierre con API
por proxy. Un primer intento de usar `--service-ports` fue rechazado porque 5175
estaba ocupado; se eligió 4175 sin detener desarrollo. No se publicó en red externa.

Copia limpia en `/private/tmp/medlink-feat003-clean`: solo fuentes, Compose,
README y ejemplo de configuración; sin `.git`, dependencias, caches o builds del
host, y con configuración ficticia propia. Proyecto `medlink-feat003-clean`,
puertos 5176/8001, redes y volúmenes nuevos. Docker reutilizó capas de dependencias
válidas; no se afirma descarga sin caché ni instalación global en macOS.

```sh
docker compose -p medlink-feat003-clean -f /private/tmp/medlink-feat003-clean/compose.yaml build backend frontend
docker compose -p medlink-feat003-clean -f /private/tmp/medlink-feat003-clean/compose.yaml up -d --wait db
docker compose -p medlink-feat003-clean -f /private/tmp/medlink-feat003-clean/compose.yaml run --rm backend python manage.py migrate --noinput
docker compose -p medlink-feat003-clean -f /private/tmp/medlink-feat003-clean/compose.yaml up -d backend frontend
docker compose -p medlink-feat003-clean -f /private/tmp/medlink-feat003-clean/compose.yaml run --rm -p 127.0.0.1:4176:4176 frontend sh -c 'pnpm install --frozen-lockfile && pnpm build && pnpm preview --host 0.0.0.0 --port 4176 --strictPort'
```

Resultado: construcción/arranque/migraciones correctos y lockfile conservado.
En `http://localhost:5176/` se repitieron registro, ingreso, recarga y cuenta;
una edición temporal del texto mostró actualización sin reconstrucción y se
revirtió. Detener solo su backend y recargar retiró el correo y mostró estado
incierto; restaurarlo y pulsar «Comprobar de nuevo» recuperó la cuenta real.
En `http://localhost:4176/` preview recuperó la misma sesión, conservó identidad
tras recargar y permitió cerrar; consola sin errores/avisos de aplicación.

Solicitudes ficticias adicionales por el proxy de la copia limpia demostraron
cuota de registro compartida con el registro del navegador, límites de ingreso
por correo/IP e IP y 429 con espera. El navegador mostró el mismo bloqueo en
5176. Un intento de comprobar esa cuota desde el contenedor distinto de preview
no fue bloqueado: tiene otra IP de origen. Se documenta esta distinción, sin
atribuir una cuota compartida entre instancias diferentes de Vite. El preview
mostró el rechazo uniforme de credenciales para ese intento.

### Compatibilidad pendiente: T38–T42

El inventario CUA de navegadores conectados ofrece solo el navegador integrado
y MCP Apps; no hay Chrome/Edge/Firefox/Safari conectados para ejecutar la matriz.
No se probó la matriz mediante aplicaciones nativas no conectadas. Windows,
Android e iPhone tampoco están disponibles en esta sesión. El usuario confirmó el
2026-10-30 «Dejar pendientes los equipos no disponibles». No se reducen ni
marcan cumplidos CA-12–CA-14, ni se sustituye la matriz por el navegador integrado.
Se conserva pendiente la repetición de instalación, teclado, estilos, consola,
anchos y recorridos en esos entornos. La feature permanece en progreso.

### Trazabilidad de criterios ejecutados

| Criterios | Evidencia y límite |
|---|---|
| CA-01–CA-03 | `test_access.py`: registro, validaciones, privilegios y concurrencia; registro real en navegador integrado. |
| CA-04–CA-09 | HTTP real con CSRF, sesiones, actividad, aislamiento, expiración y cierre; integración Vite/preview. Repetición de navegadores pendiente. |
| CA-10 | Cuotas PostgreSQL, concurrencia, recuperación por vencimiento, fallo de base y proxy compartido. |
| CA-11 | Pruebas frontend de pérdida de respuestas/CSRF/cuota y backend indisponible; caída/recuperación real de copia limpia. |
| CA-12 | Español, etiquetas, foco, Tab/Enter y anchos del navegador integrado comprobados; matriz objetivo pendiente. |
| CA-13 | Copia limpia Compose en macOS comprobada; Windows pendiente. |
| CA-14 | Pendiente completa en navegadores y teléfonos reales. |
| CA-15 | Controles backend/frontend, migraciones y aislamiento comprobados; huella de desarrollo conservada. |
| CA-16 | Documentación y evidencia actualizadas; revisión técnica y revisión final registradas en las secciones siguientes cuando ocurran. |

T43 consolida lo ejecutado y lo pendiente sin esperar equipos inaccesibles. Las
dependencias T38–T42 conservan su estado; documentar el límite no las completa.


## 13. Revisión técnica independiente de implementación — 2026-10-30

Revisor configurado `technical-reviewer`, seleccionado con
`agent_type="technical-reviewer"`, en encargo nuevo sin historial heredado.
Comparación: `HEAD` `079dd8f` (base FEAT-002) y archivos actuales de FEAT-003.
Inspeccionó directamente SDD, constitución, reglas, guía de revisión, backend,
frontend, pruebas, migraciones, configuración, Compose, Vite y documentación.
Distinguió cambios documentales previos de FEAT-002. No existe una instantánea
versionada del SDD aprobado; contrastó documentos y registros de autorización.

Informe: **sin hallazgos demostrables de ninguna severidad y sin bloqueos
técnicos identificados**. La implementación mantiene creación ordinaria,
normalización centralizada, restricciones persistentes, cuotas coordinadas con
transacciones/bloqueos, CSRF, identidad propia y expiración absoluta. Observó
comprobación de respuestas, descarte de consultas obsoletas y recuperación sin
repetición automática. No identificó decisiones nuevas ni mejoras opcionales
necesarias. Tratamiento: no hubo hallazgos que corregir ni riesgos que aceptar.

El revisor leyó las pruebas; los resultados de 68 backend, 10 frontend y demás
controles corresponden al principal y a esta evidencia, no a ejecuciones propias
del revisor. No ejecutó suites, builds, instalaciones, migraciones o servicios,
no pidió permisos y no modificó archivos. Se compararon las huellas SHA-256 de
los **84 archivos** versionados o nuevos no ignorados antes/después: idénticas.
La restricción de solo lectura fue de comportamiento, con sandbox heredado;
la comparación no garantiza aislamiento ni ausencia de efectos fuera del alcance.
No inspeccionó visualmente la captura temporal. La revisión no garantiza ausencia
de defectos, no aprueba la feature ni sustituye la revisión final del usuario.

Después del informe, el principal precisó editorialmente la fecha del plan,
el carácter histórico de su preparación y el siguiente paso del roadmap.
Se registró el inventario real de navegadores conectados; no cambió código,
contratos, alcance o requisitos. No procede repetir pruebas de aplicación por
estos ajustes documentales.

## 14. Entrega y pendientes — 2026-10-30

Implementación disponible en desarrollo local `http://127.0.0.1:5175/`.
Documentación operativa, trazabilidad de los dieciséis criterios y revisión
independiente registradas. T01–T37 y T43–T45 realizadas; T38–T42 pendientes en
los equipos indicados. T45 acredita entrega para revisión, no aprobación final.

Los dos previews y los contenedores de copia limpia se detuvieron y retiraron
con `docker stop` y `docker compose ... down`, sin eliminar volúmenes. La base
temporal de pruebas se detuvo y retiró mediante los comandos documentados
`docker compose --profile test stop test-db` y `rm -f test-db`; desarrollo sigue
activo y su PostgreSQL saludable. No se borraron cuentas de desarrollo ni
volúmenes, ni se publicaron, integraron o desplegaron cambios. Copia y captura
permanecen fuera del repositorio; no se agregaron datos de autenticación a logs.

Pendientes: T38–T42, CA-12–CA-14 en su alcance real y revisión final del usuario
(CA-16). FEAT-003 conserva estado **en progreso**, sin cierre aprobado.

## 15. Compatibilidad fuera del cierre — 2026-10-31

El usuario solicita retirar estas comprobaciones de los requisitos actuales y
realizarlas más adelante. T38–T42 pasan a validación diferida, sin bloquear el
cierre ni las siguientes features; se conserva su seguimiento en el roadmap.
CA-12 se limita al navegador integrado de macOS a 360 y 1280 px; CA-13 a copia
limpia en macOS; CA-14 queda fuera del cierre con su identificador reservado.
T43 ya no depende de ejecutar T38–T42. Los registros y las tablas de evidencia
del 2026-10-30 son históricos y se interpretan con este ajuste posterior.

La evidencia existente en la sección 12 cubre CA-12 y CA-13 ajustados: registro,
ingreso y cuenta sin desbordamiento a ambos anchos, teclado/foco y copia limpia
con desarrollo y preview en macOS. No se ejecuta ni acredita la matriz real.
La revisión técnica previa de código sigue registrada; no cambia código,
seguridad, dependencias ni comportamiento. FEAT-003 continúa **en progreso**:
queda pendiente la revisión final del usuario (CA-16), no el cierre automático.

Verificación documental del principal: siete documentos UTF-8/LF con salto
final, 88 enlaces locales y anclas válidos, T38–T42 sin marcar y explícitamente
diferidas, cambios solo Markdown y `git diff --check` sin incidencias. No se
repiten pruebas de aplicación por este ajuste documental. La revisión técnica
independiente del ajuste y el tratamiento de su observación editorial están
registrados en la sección 6 del plan; informe final sin hallazgos pendientes.

## 16. Revisión final y cierre — 2026-10-31

El usuario solicita «marca feat003 como completada si es asi y continuemos con
la siguiente feature». Se registra como aprobación final del resultado y cierre
en el alcance ajustado el 2026-10-31. CA-01–CA-13 y CA-15 están cubiertos por la
evidencia de la sección 12 con el ajuste de la sección 15; CA-16 queda cubierto
por documentación, revisiones técnicas sin bloqueos pendientes y esta aprobación.
CA-14 está retirado del cierre y T38–T42 siguen diferidas sin realizar.

Se conserva la evidencia existente: 68 pruebas backend, 10 frontend, controles
estáticos, migraciones, build y recorridos integrados/copia limpia en macOS.
No se repiten suites ni servicios por este cierre documental. Las secciones
anteriores describen su estado a la fecha y antes de esta aprobación final.

La implementación ya está integrada en `main` mediante el merge `4c2758b` de
la PR #2. Los ajustes documentales de compatibilidad y este cierre permanecen
en la rama de trabajo de la siguiente preparación, renombrada el 2026-11-01 a
`codex/FEAT-004-navegacion-rutas`; se conservaron los cambios locales previos,
sin commits, publicación o integración nuevos.
El estado global queda en el roadmap. La siguiente feature comienza únicamente
en preparación de su especificación, sin implementación autorizada.

Comprobación documental del cierre y nueva preparación: nueve documentos
UTF-8/LF con salto final, 106 enlaces locales y anclas válidos y
`git diff --check` sin incidencias. Revisión independiente acotada del cierre y
borrador siguiente de documentos por `technical-reviewer` sin hallazgos ni
bloqueos técnicos. Examinó constitución, documentación, configuración de storage
y pruebas aisladas; comprobó `git diff --check` y no ejecutó aplicación, suites,
builds, instalaciones, migraciones o servicios. No modificó archivos ni amplió
permisos; sandbox heredado y restricción de escritura de comportamiento. No
sustituye las revisiones previas de implementación ni acredita nuevas pruebas.
El borrador de documentos que contenía el informe se retiró el 2026-11-01 por
solicitud del usuario para planificar esa capacidad más adelante. Esta precisión
conserva el resultado y los límites de la revisión y no cambia el cierre de FEAT-003.
