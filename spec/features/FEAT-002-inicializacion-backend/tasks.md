# FEAT-002 — Tareas de inicialización del backend

Estado del documento: Aprobado; tareas verificadas y cierre aprobado por el usuario.
Fecha de preparación: 2026-10-28.
Última actualización: 2026-10-29.
Aprobación del documento completo: Usuario, 2026-10-28.

## 1. Fuentes y uso

Desglose exclusivo de [spec.md](spec.md) y [plan.md](plan.md), aprobados por el
usuario el 2026-10-28. El usuario aprobó estas tareas y autorizó implementar FEAT-002 el 2026-10-28
(«feat002 aprobada, marcala e implementala»). La aprobación habilita su ejecución;
no constituye cierre ni aprobación final del resultado.

Ejecutar en el orden indicado, respetando las dependencias. Cada resultado debe
comprobarse y registrarse antes de marcar su tarea. Una configuración escrita
no acredita su funcionamiento; las tareas posteriores verifican la integración.
Si falta una decisión necesaria, detener el trabajo y consultarla antes de
introducirla en este desglose o en la implementación.

## 2. Entorno y dependencias

Fuente: [plan, versiones](plan.md#2-versiones-de-partida) y
[etapa 1](plan.md#1-preparar-proyecto-imagen-y-configuración).

- [x] **T01 — Comprobar el entorno Docker de trabajo.**
  Resultado: cliente, Compose y motor accesibles con versiones registradas;
  se identifica el entorno macOS y la disponibilidad de los puertos del plan.
  Una limitación queda registrada sin considerarla una comprobación aprobada.
  Dependencias: ninguna.

- [x] **T02 — Preparar las exclusiones de Git y de los contextos de build.**
  Resultado: entornos Python, caches, dependencias locales, secretos y datos
  quedan excluidos; manifiestos, lockfiles, migraciones y ejemplos se conservan
  entre los entregables. La revisión de los contextos confirma esas exclusiones.
  Depende de T01.

- [x] **T03 — Preparar Python y uv en el contenedor de desarrollo.**
  Resultado: un contenedor permite comprobar las versiones Python y uv fijadas
  en el plan, sin depender del Python o uv global del equipo. La imagen de
  Python queda referenciada por versión y digest registrado.
  Depende de T02.

- [x] **T04 — Declarar y resolver el proyecto Python.**
  Resultado: `src/backend/` contiene `pyproject.toml`, `.python-version` y
  `uv.lock`, con las dependencias y versiones del plan separadas por uso.
  La resolución e instalación dentro del contenedor terminan sin conflictos;
  una sincronización bloqueada posterior no modifica el lockfile.
  Depende de T03.

- [x] **T05 — Completar la imagen de desarrollo del backend.**
  Resultado: la imagen instala el proyecto desde el lockfile y permite
  ejecutar Django y sus herramientas de calidad y pruebas. El entorno uv
  permanece fuera de los montajes previstos del código y no contiene secretos.
  Depende de T04.

## 3. Configuración, usuario y esquema

Fuente: [plan, etapas 1 y 2](plan.md#3-secuencia-técnica) y
[spec, alcance](spec.md#4-alcance).

- [x] **T06 — Crear la estructura mínima Django.**
  Resultado: `config/` concentra ajustes, rutas y entrada del servidor;
  `apps/accounts/` contiene el módulo de cuentas. La aplicación se carga sin
  crear módulos de negocio ajenos a la inicialización ni aplicar migraciones.
  Depende de T05.

- [x] **T07 — Preparar la configuración externa y su ejemplo.**
  Resultado: ajustes y `.env.example` recogen las variables definidas en el
  plan, con valores ficticios y lectura mediante la biblioteca estándar.
  Se distinguen configuración base, desarrollo y sustituciones de pruebas;
  no se incorporan secretos fijos como alternativa a variables obligatorias.
  Depende de T06.

- [x] **T08 — Definir el usuario personalizado.**
  Resultado: `accounts.User` usa las bases Django del plan, `BigAutoField` y
  únicamente la información mínima de la spec. `AUTH_USER_MODEL` apunta a él
  antes de generar o aplicar migraciones; no existe un usuario alternativo
  basado en nombre de usuario.
  Depende de T07.

- [x] **T09 — Implementar la creación interna de cuentas.**
  Resultado: el manager centraliza validación y normalización del correo,
  creación ordinaria y de superusuario, y manejo de contraseñas con Django.
  Están disponibles la creación ordinaria desde la consola y `createsuperuser`
  interactivo, sin sembrar cuentas ni almacenar contraseñas en argumentos o archivos.
  Depende de T08.

- [x] **T10 — Conectar la búsqueda y autenticación interna.**
  Resultado: el manager y `ModelBackend` usan el correo como identidad y la
  búsqueda no distingue mayúsculas. Se conservan los mecanismos de contraseña
  y actividad Django; no se crean endpoints de autenticación.
  Depende de T09.

- [x] **T11 — Preparar restricciones y migración inicial.**
  Resultado: la primera migración de cuentas crea el usuario, la unicidad
  del correo, la restricción sobre `Lower(email)` y la comprobación de correo
  no vacío previstas en el plan. Las migraciones quedan versionadas y revisadas,
  sin aplicarlas a datos existentes ni realizar operaciones destructivas.
  Depende de T10.

## 4. Servicios de desarrollo e integración HTTP

Fuente: [plan, etapas 3 y 4](plan.md#3-coordinar-desarrollo-migraciones-y-persistencia)
y [spec, entorno y contrato](spec.md#4-alcance).

- [x] **T12 — Configurar PostgreSQL y los volúmenes de desarrollo.**
  Resultado: `compose.yaml` incorpora PostgreSQL con versión y digest fijados,
  comprobación de disponibilidad, red interna y volumen persistente. El volumen
  privado independiente se destina a la ruta del plan y no se monta en el frontend.
  Depende de T07 y T11.

- [x] **T13 — Preparar la imagen del frontend existente.**
  Resultado: la imagen usa Node.js y pnpm del plan y las dependencias de
  FEAT-001, con digest registrado e instalación congelada. No cambia
  `pnpm-lock.yaml` ni incorpora dependencias de frontend nuevas.
  Depende de T02.

- [x] **T14 — Completar los servicios Compose de desarrollo.**
  Resultado: frontend y backend usan las imágenes preparadas, configuración
  acotada a cada servicio y código local montado sin ocultar sus dependencias.
  Puertos y publicación en localhost corresponden al plan; PostgreSQL no
  publica puertos al host. La configuración Compose es válida.
  Depende de T05, T07, T12 y T13.

- [x] **T15 — Preparar el procedimiento explícito de migraciones y arranque.**
  Resultado: se puede iniciar la base y aplicar las migraciones por separado;
  el arranque de la API comprueba disponibilidad y ejecuta `migrate --check`.
  Una migración pendiente o un fallo de base detiene ese arranque sin aplicar
  migraciones automáticamente. El comando explícito de migración sigue siendo utilizable.
  Depende de T11 y T14.

- [x] **T16 — Implementar la comprobación técnica de disponibilidad.**
  Resultado: la vista DRF en `config/` consulta `SELECT 1` y aplica el contrato
  de `/api/health/`, con captura de errores de base y respuesta JSON mínima.
  Su excepción anónima y la ausencia de autenticación de sesión se limitan
  a esa vista; no expone detalles internos ni escribe datos.
  Depende de T06 y T07.

- [x] **T17 — Configurar la política global DRF y los middlewares.**
  Resultado: sesiones, autenticación y CSRF quedan configurados con los
  mecanismos Django y la política DRF del plan. Se mantienen hosts locales
  explícitos y `DEBUG=False` para el recorrido de entrega; no se publican
  rutas de cuentas, panel administrativo ni vistas auxiliares de pruebas.
  Depende de T10 y T16.

- [x] **T18 — Conectar el proxy Vite.**
  Resultado: `/api/` se reenvía al backend conservando el Host del navegador;
  el destino permite el modo integrado y el modo independiente previsto.
  No se amplía indiscriminadamente el acceso entre orígenes ni se modifica
  la pantalla existente para demostrar la conexión.
  Depende de T14 y T17.

## 5. Aislamiento y pruebas automatizadas

Fuente: [plan, etapa 5](plan.md#5-aislar-pruebas-y-verificar-la-integración) y
[spec, criterios](spec.md#6-criterios-de-aceptación).

- [x] **T19 — Preparar los recursos aislados de pruebas.**
  Resultado: un perfil Compose reutiliza la imagen backend con PostgreSQL
  independiente, red propia, credenciales separadas y almacenamiento temporal.
  No monta los volúmenes de desarrollo; sus ajustes apuntan únicamente a esos recursos.
  Depende de T05, T07 y T14.

- [x] **T20 — Configurar pytest, pytest-django y Ruff.**
  Resultado: existen comandos para análisis estático, comprobación de formato,
  pruebas y comprobaciones Django; se pueden ejecutar en el contenedor.
  pytest-django usa la configuración aislada y gestiona sus migraciones y base
  de pruebas. No se añade otra herramienta de calidad o de pruebas.
  Depende de T11 y T19.

- [x] **T21 — Probar creación, normalización y persistencia de cuentas.**
  Resultado: las pruebas sobre PostgreSQL verifican identidad estable, campos
  técnicos, hash y contraseña no utilizable, ausencia de privilegios ordinarios
  y creación de superusuario técnico. Cubren correo ausente o inválido,
  espacios exteriores, mayúsculas y preservación de puntos y sufijos `+`.
  Depende de T09 y T20.

- [x] **T22 — Probar autenticación interna por correo.**
  Resultado: las pruebas verifican acceso interno con credenciales válidas y
  variaciones de mayúsculas, y rechazo de contraseña incorrecta, identidad
  inexistente y cuenta inactiva. La evidencia no se presenta como login HTTP.
  Depende de T10 y T20.

- [x] **T23 — Probar las garantías persistentes del correo.**
  Resultado: las pruebas comprueban el rechazo por PostgreSQL de correo vacío
  y duplicados, incluida distinta capitalización, mediante escrituras que
  no dependan de la validación previa del manager. Solo persisten valores admitidos.
  Depende de T11 y T20.

- [x] **T24 — Probar creación concurrente de la misma identidad.**
  Resultado: dos conexiones sincronizadas y transacciones reales intentan
  guardar la misma identidad de correo; solo queda una cuenta persistida y
  el intento rechazado no deja una escritura parcial ni oculta el conflicto.
  Depende de T23.

- [x] **T25 — Verificar las migraciones desde una base vacía.**
  Resultado: se aplica el esquema con el usuario personalizado desde el inicio;
  repetir la migración no duplica datos. Las comprobaciones confirman que no
  quedan migraciones pendientes ni cambios de modelos sin su migración.
  Depende de T15 y T20.

- [x] **T26 — Probar el contrato de la ruta técnica.**
  Resultado: las pruebas con cliente DRF verifican éxito, fallo de base, métodos
  de escritura rechazados y ausencia de efectos persistentes o información
  sensible. La presencia de cookies no altera la excepción anónima ni el 405
  de los métodos no admitidos, conforme al plan.
  Depende de T16, T17 y T20.

- [x] **T27 — Probar la política global y la protección CSRF.**
  Resultado: una vista presente solo en el URLconf de pruebas comprueba la
  denegación anónima por defecto y la protección CSRF con comprobaciones
  activadas; se comprueba también la configuración de sesiones. No se usa
  autenticación forzada para acreditar autenticación o CSRF ni se atribuye
  este resultado a un recorrido HTTP de inicio de sesión.
  Depende de T17 y T20.

- [x] **T28 — Ejecutar los controles del backend.**
  Resultado: pasan Ruff, formato, comprobaciones Django y todas las pruebas
  anteriores en el contenedor, con resultados y comandos registrados.
  Cualquier fallo se conserva como pendiente hasta corregirlo y repetir su control.
  Depende de T21–T27.

- [x] **T29 — Ejecutar los controles existentes del frontend.**
  Resultado: pasan lint, formato, tipos, prueba y build del frontend afectado
  con sus versiones existentes y lockfile intacto. No se atribuye el build
  al cumplimiento de la comprobación de tipos ni a un despliegue de producción.
  Depende de T13 y T18.

## 6. Comprobación operativa y entrega

Fuente: [plan, etapas 5 y 6](plan.md#5-aislar-pruebas-y-verificar-la-integración)
y [spec, entorno de cierre](spec.md#d-02--entorno-de-cierre-aprobado).

- [x] **T30 — Verificar arranque y HTTP con servicios reales.**
  Resultado: el procedimiento levanta los tres servicios y la página conserva
  contenido y estilos. La ruta técnica cumple su contrato directamente y por
  Vite. Se comprueban caída y recuperación de PostgreSQL, y se distingue la
  indisponibilidad del backend del 503 que sí devuelve la aplicación.
  Depende de T15, T18, T28 y T29.

- [x] **T31 — Verificar la actualización del código local.**
  Resultado: cambios temporales de backend y frontend se reflejan durante
  desarrollo sin reconstruir las imágenes por cada edición. Se restaura el
  contenido de entrega y se observa su restauración.
  Depende de T30.

- [x] **T32 — Comprobar configuración y límites de exposición.**
  Resultado: la configuración válida arranca y la ausencia de variables
  obligatorias falla de forma clara sin mostrar secretos. Se verifica que
  PostgreSQL no se publica, los accesos al host se limitan a localhost, los
  archivos privados no se sirven públicamente y no hay secretos o datos médicos
  reales en entregables, imágenes del frontend ni respuestas examinadas.
  Depende de T30.

- [x] **T33 — Verificar persistencia tras parada y recreación.**
  Resultado: una cuenta ficticia y un archivo de control privado mantienen
  identidad y contenido después de detener y recrear los contenedores sin
  borrar volúmenes. Se registran el procedimiento y sus resultados.
  Depende de T30.

- [x] **T34 — Comprobar el aislamiento al ejecutar y limpiar las pruebas.**
  Resultado: una nueva ejecución de pruebas y la limpieza de sus recursos no
  modifican la cuenta ni el archivo de desarrollo comprobados en T33. Se
  conserva evidencia de los recursos usados, sin registrar credenciales.
  Depende de T19, T28 y T33.

- [x] **T35 — Documentar el recorrido y funcionamiento verificados.**
  Resultado: README e índice explican requisitos, configuración, organización,
  comandos reales, cuentas internas, migraciones, controles, diagnóstico y
  parada/recreación conservando datos. Distinguen resultados macOS de Windows
  y compatibilidad móvil diferidos, sin prometer comprobaciones no ejecutadas.
  Depende de T31, T32 y T34.

- [x] **T36 — Repetir el recorrido desde otra copia limpia.**
  Resultado: siguiendo el README en macOS se construye e instala sin cambiar
  lockfiles y se repiten migraciones, arranque, controles, fallos y recuperación
  de conexión y conservación de datos. Se registran versiones, comandos y
  limitaciones, y se detienen los servicios temporales al finalizar.
  Depende de T35.

- [x] **T37 — Consolidar evidencia y documentación para revisión final.**
  Resultado: cada criterio dispone de evidencia trazable, se revisan los
  entregables contra el alcance aprobado y se actualizan tareas, README,
  índice, roadmap y changelog con resultados y límites reales. La entrega
  incluye la revisión técnica de implementación correspondiente y conserva
  pendiente el cierre hasta la revisión final del usuario.
  Depende de T36.

## 7. Cobertura de aceptación

La tabla relaciona los criterios de la spec con su preparación y comprobación;
no acredita que se hayan cumplido.

| Criterio | Tareas relacionadas |
|---|---|
| CA-01 | T01–T05, T13, T35 y T36. |
| CA-02 | T06, T12–T15, T18, T30 y T36. |
| CA-03 | T08, T11, T15, T25 y T36. |
| CA-04 | T08, T09, T21 y T33. |
| CA-05 | T09, T11 y T21–T24. |
| CA-06 | T10 y T22. |
| CA-07 | T16, T18, T26, T30 y T36. |
| CA-08 | T17 y T27. |
| CA-09 | T12, T32 y T33. |
| CA-10 | T19, T20 y T34. |
| CA-11 | T14, T20, T28, T29, T31 y T36. |
| CA-12 | T02, T05, T07, T14, T17, T32 y T34. |
| CA-13 | T30, T33 y T35–T37. |

## 8. Registro de evidencia y revisión

Durante la implementación, registrar por tarea: fecha, entorno y versiones,
criterios relacionados, archivos o servicios examinados, comando o procedimiento
real, resultado, límites y soporte de la comprobación. Diferenciar pruebas
automatizadas, revisión de archivos y recorridos con servicios reales.

No registrar contraseñas, cookies, secretos ni datos médicos. Las comprobaciones
fallidas o inaccesibles permanecen pendientes. Windows y la matriz de navegadores
y teléfonos conservan el tratamiento aprobado en la spec; no son tareas
ejecutadas ni se incorporan nuevos entornos a este desglose.

La revisión del diseño SDD completo se registra en `plan.md`; la revisión de
código y su tratamiento se registrarán aquí después de implementar y ejecutar
los controles pertinentes. La preparación documental original no ejecutó tareas de la
aplicación; la ejecución autorizada se registra a continuación.

Verificación documental del 2026-10-28: cinco documentos en UTF-8/LF y con
salto final; 40 enlaces locales y anclas válidos. Comprobadas las 37 tareas
pendientes, sus resultados observables, dependencias anteriores sin ciclos y
la cobertura de los trece criterios. `git diff --check` no encontró incidencias;
no hay cambios de código en `src/` ni backend o Compose implementados.

## 9. Evidencia de implementación — 2026-10-28

Entorno: macOS 14.6.1 ARM64; Docker Desktop 4.91.0 (239619), cliente y motor
29.8.0, Compose 5.5.1. Contenedores Linux ARM64. Rama de trabajo existente
`codex/FEAT-002-inicializacion-backend`; conservados los cambios documentales
locales de FEAT-001 y de preparación SDD. No hay commit, publicación o integración.

Las comprobaciones las ejecutó el agente principal. Los guiones temporales
usados para agrupar operaciones están fuera de los entregables, en
`/private/tmp/medlink-feat002-{verify,config,extra}.py`; utilizan la biblioteca
estándar del Python del agente como orquestador, no como entorno de aplicación.
Los comandos reproducibles para el equipo están en el README. Ninguna
comprobación usa información médica real. `.env` local contiene valores generados,
excluidos de Git e imágenes; no se registran sus valores.

| Tareas / criterios | Procedimiento y resultado |
|---|---|
| T01; CA-01, CA-12 | `docker version`, `docker compose version`, `sw_vers`, `uname -sm` y comprobación de listeners con `lsof`: motor accesible y puertos 5175/8000 disponibles antes del arranque. El primer acceso al socket fue denegado por el sandbox y se repitió con autorización. |
| T02–T05; CA-01, CA-12 | Exclusiones Git y contextos de build por listas permitidas; imágenes oficiales inspeccionadas con `docker buildx imagetools inspect`. Construido target `tools`, generado `uv.lock` con `uv lock` dentro del contenedor y construidos backend/frontend con `docker compose build backend frontend`. Python 3.13.18 y uv 0.13.6 comprobados dentro del backend. `uv sync --locked` pasó sin cambiar el hash del lockfile. El frontend instaló con `pnpm install --frozen-lockfile`; `pnpm-lock.yaml` se conserva intacto. |
| T06–T11; CA-03–CA-06 | Proyecto `config/` y `apps/accounts/`, ajustes externos y modelo configurados antes de generar `accounts/0001_initial.py` con `makemigrations accounts`. Migración revisada; crea `BigAutoField`, email único, `Lower(email)` único y comprobación no vacío. Las 21 pruebas incluyen cuenta ordinaria, hash, contraseña no utilizable, superusuario, fechas UTC, identidad estable, formato y normalización, alias, autenticación por correo e inactividad, restricciones y concurrencia real. |
| T09; CA-04 | `docker compose run --rm backend python manage.py createsuperuser` verificado con TTY real: correo y contraseña ficticios introducidos interactivamente. La contraseña se generó en memoria, sin argumentos ni archivos. La primera tentativa sin TTY fue omitida por Django; no se contó como creación. La repetición con terminal confirmó éxito. |
| T12–T15; CA-02, CA-03, CA-09 | `compose config --quiet` válido; PostgreSQL sin puerto publicado y dos volúmenes nombrados. `up -d --wait db`, migración explícita y `up -d backend frontend`. Antes de migrar la base vacía, el arranque salió con código 1; tras migrar arrancó. Repetidos `migrate --noinput`, `migrate --check` y `makemigrations --check --dry-run` sin pendientes ni cambios. El script no aplica migraciones automáticamente. |
| T16–T18, T26–T27; CA-07, CA-08 | DRF exige sesión y autenticación globalmente; health tiene excepción local sin autenticación de sesión. Cliente con CSRF activado, sesión autenticada realmente y URLconf exclusivo de pruebas: rechazo anónimo, rechazo POST sin token y aceptación con token. Health devuelve 200/503 mínimos y 405 para POST/PUT/PATCH/DELETE, también con sesión. No se acredita login HTTP. Proxy Vite mantiene Host y admite destino independiente configurable. |
| T19–T20, T28; CA-10, CA-11 | `docker compose --profile test run --rm tests sh -c "ruff check . && ruff format --check . && python manage.py check --database default && pytest -v"`: Ruff y formato correctos (22 archivos Python), check sin incidencias y **21 pruebas aprobadas** (5,46 s; repetición operativa 5,52 s). PostgreSQL independiente en red propia interna, tmpfs de base y archivos, sin volúmenes de desarrollo. |
| T21–T25; CA-03–CA-06 | pytest usa PostgreSQL 17.11. Restricciones comprobadas mediante escrituras directas, sin manager. Concurrencia con `Barrier`, dos conexiones con PID distintos y transacciones: un éxito, un `IntegrityError`, exactamente una identidad persistida. Migraciones aplicadas por pytest-django desde base temporal vacía y repetición idempotente, sin `auth_user`. |
| T29; CA-11 | Dentro del frontend: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`: todos correctos; una prueba aprobada y build de 16 módulos. Node 24.22.1 y pnpm 12.15.0. El build no se presenta como comprobación de tipos ni despliegue. |
| T30; CA-02, CA-07 | HTTP real en 8000 y 5175: GET 200 JSON y cuatro métodos de escritura 405. `stop db`: ambas rutas 503 con solo `status=unavailable`; intento de arranque con base detenida falla y muestra mensaje. `up -d --wait db`: ambas recuperan 200. `stop backend`: conexión directa fallida y error del proxy distinto del JSON de aplicación; recuperación 200 al iniciarlo. Página comprobada en navegador integrado: contenido y estilos conservados. |
| T31; CA-11 | Edición temporal del encabezado React: el navegador abierto mostró «MEDLINK recarga verificada» mediante HMR; restaurado y observado «MEDLINK». Edición temporal de health: HTTP directo observó `reload-check` y después `ok` al restaurar. Sin reconstruir imágenes. Los archivos quedaron con sus bytes originales. |
| T32; CA-12 | Siete variables obligatorias retiradas una por una del proceso backend: error por nombre y sin valores secretos. Cuatro variables externas vacías provocan rechazo de Compose. Inspección de configuración efectiva: puertos solo 127.0.0.1, base sin publicación, secretos ausentes del entorno frontend, red y montajes de pruebas separados. Valores secretos locales ausentes de entregables Git, configuración e historial de imagen frontend; no existen `.env` ni ruta privada en los directorios de aplicación examinados de esa imagen. Backend usa `DEBUG=False`; no hay datos médicos reales en entregables. |
| T33–T34; CA-09, CA-10 | Cuenta `persistencia@example.test` y archivo `control-feat002.txt` con texto ficticio, en volumen privado. `down`, `up -d --wait db`, `up -d backend frontend`: conserva pk, correo y contenido. Solicitudes a cuatro rutas candidatas de privado/media en ambos puertos no entregan el archivo; backend devuelve 404 y Vite puede entregar su página SPA. Repetida suite de pruebas y limpieza solo de `test-db` con `stop` y `rm -f`: cuenta y archivo de desarrollo idénticos. No se eliminan volúmenes nombrados. |
| T35; CA-13 | README actualizado con requisitos reales, variables, migración/arranque explícitos, creación interna, controles, diagnóstico y parada conservando datos. Guía de backend e índice explican configuración, contrato, identidad, sesiones y aislamiento. Copia limpia en ejecución para validar el recorrido escrito. |

Digests multiarquitectura fijados en Dockerfiles y Compose: Python
`sha256:281d39ff02e3b389401586134ff9e6572954687822a58055ec07a60ded4e0b7f`,
PostgreSQL `sha256:839fbb5a4942a7758dd93e18b42ea5649807491a0545b5eeeb8f0b8bb11857a5`
y Node `sha256:be8204d4bd327363357f532187b752ff62759c31bedf98e9e18fc08c9cbd605c`.
La selección se conserva dentro de las líneas y parches del plan aprobado.

Incidencias de preparación corregidas: Ruff detectó líneas extensas de la
migración generada; se formatearon y dividieron los textos, repitiendo controles
con éxito. El primer guion operativo omitió activar `test` al inspeccionar
Compose y no encontró esa red; se corrigió la inspección y el recorrido completo
pasó. Una consulta auxiliar desde Node a un hostname interno recibió HTML y no
acreditó recarga; se repitió por HTTP en localhost y confirmó cambio y restauración.
No se presentan intentos fallidos como verificaciones aprobadas.

Windows/PowerShell y matriz completa de escritorio/teléfonos siguen diferidos
según D-02. La revisión del navegador integrado no acredita esos entornos.
La base es de desarrollo, sin HTTPS ni servidor de producción. Revisión final
del usuario y cierre pendientes.

## 10. Copia limpia y verificación final — 2026-10-28

T36 / CA-01 y CA-13: copia de los archivos entregables en
`/private/tmp/medlink-feat002-clean`, sin `.git`, dependencias instaladas, entornos,
caches ni `.env` original. Se preparó `.env` independiente con valores generados
y puertos 15175/18000. Proyecto Compose `medlink-feat002-clean`, redes y volúmenes
propios. Se siguió el recorrido del README usando `docker compose -p
medlink-feat002-clean` en lugar del proyecto por defecto.

1. `build backend frontend` correcto, con las imágenes/digests y lockfiles del
   plan; instalación frontend congelada. Docker reutilizó capas disponibles del
   backend; la primera construcción del workspace ya había instalado desde cero.
2. `up -d --wait db`; intento de `run --rm --no-deps backend sh
   scripts/start-development.sh` antes de migrar: código 1 y mensaje explícito.
   `run --rm backend python manage.py migrate --noinput` aplica las migraciones
   desde base vacía; `up -d backend frontend` inicia la integración.
3. Repetido recorrido operativo del apartado 9 en ambos puertos: éxito, métodos
   rechazados, base detenida y recuperación, backend detenido y recuperación,
   migraciones idempotentes, archivo privado inaccesible, límites localhost y
   recreación conservando cuenta y archivo de control.
4. Controles frontend repetidos: lint, formato, tipos, una prueba y build correctos
   (16 módulos). Controles backend iniciales: Ruff/check/formato y 21 pruebas
   correctas en 7,55 s. Tras la corrección revisada del comando y el refuerzo de
   health se actualizaron esos archivos de la copia, reconstruyó la imagen y
   repitieron controles y todo el recorrido operativo: **25 pruebas correctas en
   8,14 s**, con Ruff y formato de 26 archivos y check Django sin incidencias.
   En el workspace, la misma repetición final pasó **25 pruebas en 7,98 s**.
5. Las pruebas y la retirada de `test-db` no alteraron el pk ni correo de la cuenta
   ficticia persistente ni los bytes del archivo privado de desarrollo. Se
   conservaron los hashes de ambos lockfiles antes/después del recorrido.

| Lockfile | SHA-256 final, idéntico entre las dos copias |
|---|---|
| `src/backend/uv.lock` | `6b76c15ddc575bd165186e4ca5683ba9454113251782758eb9550f37754e1538` |
| `src/frontend/pnpm-lock.yaml` | `6c9c61b08eee22e0813f3c23ac97c5434f3bdbb34d573be46001592513b48a3e` |

El lockfile frontend coincide además byte por byte con `HEAD`. Ninguna instalación
cambió las versiones aprobadas. La copia limpia no necesitó Python/uv/Node/pnpm
globales para construir y ejecutar los componentes; los guiones del agente son
solo apoyo de comprobación y no un requisito adicional del equipo.

### Correcciones y pruebas durante la revisión

- **H-01, baja — `createsuperuser` validaba antes de normalizar.** El revisor
  identificó que el comando Django rechazaba correo rodeado de espacios antes
  de llamar al manager. Dos regresiones mediante el comando real `call_command`
  y entrada simulada reprodujeron el rechazo. Se extendió únicamente el comando
  de cuentas para reutilizar `normalize_email` antes de validar, tanto en el
  prompt como en `--email`. Se conservan las validaciones Django y la búsqueda
  de duplicados por el manager. La primera repetición reveló el orden necesario
  de descubrimiento de comandos; `accounts` ahora precede a `auth`. Tres pruebas
  cubren entrada inválida, espacios/mayúsculas, opción `--email` y duplicado sin
  alterar la cuenta existente. Pasaron en las dos bases aisladas. Se confirmó
  además con TTY real el correo ficticio `  Operador.Espacios+CLI@EXAMPLE.test  `:
  creación correcta con contraseña introducida sin argumentos ni archivos.
  No requirió cambiar modelo, migraciones ni dependencias.
- **Refuerzo local de health:** captura `django.db.Error`, cubriendo también
  `InterfaceError`. La regresión parametrizada confirma que ambos errores de
  base conservan el JSON 503 mínimo. La caída operativa observada era
  `OperationalError`; no se afirma haber observado `InterfaceError` en servicio.
- Durante estas correcciones hubo una comprobación de formato fallida y dos
  pruebas fallidas mientras Django aún seleccionaba el comando original. Se
  corrigieron antes de la repetición final completa. Una tentativa TTY iniciada
  con el comando anterior expiró; la repetición con el comando seleccionado
  confirmó el caso. No se ocultaron fallos ni se aceptaron riesgos pendientes.

El alcance funcional permanece igual: fundación técnica sin registro/login HTTP,
datos médicos, carga/descarga, permisos de negocio ni panel administrativo.

## 11. Revisión técnica independiente de implementación — 2026-10-28

Seleccionado el agente configurado mediante `agent_type="technical-reviewer"`.
Examinó directamente el SDD, constitución, guía, cambios sobre `HEAD`, backend
completo, migración, pruebas, Compose, imágenes, proxy y documentación.
Diferenció cambios documentales previos de FEAT-001. Leyó las pruebas y recibió
la evidencia del principal; no ejecutó suites, builds, instalaciones, migraciones
ni servicios, ni modificó archivos. La restricción de solo lectura fue de
comportamiento, sin sandbox independiente.

Informe: **con observación H-01 baja resuelta, sin bloqueos técnicos identificados**.
El hallazgo sobre normalización de `createsuperuser`, su corrección y las pruebas
están en la sección 10. El revisor releyó el comando, orden de apps, tres
regresiones y refuerzo de health; no encontró hallazgos pendientes críticos,
altos o medios. Contrastó las fuentes oficiales Django 5.2.18 para el punto de
validación y el descubrimiento de comandos, y Psycopg 3.3.6 para la clasificación
de errores. Comprobó por lectura los hashes actuales idénticos de ambos lockfiles
en las dos copias; la comparación temporal y los resultados ejecutados son
responsabilidad del principal.

Cobertura: identidad, hash/actividad, restricciones, migraciones, concurrencia,
sesiones/CSRF, contrato health, exposición local, almacenamiento privado,
aislamiento y reproducibilidad. No aplican documentos médicos, aceptación de
aportes, procesamiento ni producción en esta feature. Windows y matriz de
navegadores/teléfonos conservan el aplazamiento aprobado. La revisión no garantiza
ausencia de defectos, no sustituye aprobación humana ni cierra la feature.

Resultado operativo final: 25 pruebas correctas en ambas copias y recorrido
completo repetido tras las correcciones. `createsuperuser` con espacios confirmado
con TTY real. Servicios de la copia limpia detenidos y retirados con
`docker compose -p medlink-feat002-clean --profile test down`, conservando sus
volúmenes. Los servicios habituales del workspace quedan disponibles en localhost.
La revisión final del usuario y el cierre permanecen pendientes.

Revisión complementaria del mismo `technical-reviewer` sobre las secciones 10 y
11: sin nuevos hallazgos; confirma cubiertos los pendientes anteriores de
evidencia, incluida la reconstrucción final, repetición operativa, 25 pruebas en
ambas copias, lockfiles y TTY con espacios. H-01 permanece resuelto. No identifica
pendientes técnicos adicionales ni propone mejoras. Esta revisión complementaria
fue documental, sin ejecutar controles o modificar fuentes.

T37 completada: trece criterios trazados a la evidencia, 37 tareas verificadas,
README, guía, índice, roadmap y changelog actualizados. Comprobación documental
final: ocho documentos UTF-8/LF con salto final, 72 enlaces locales y anclas
válidos, secretos locales ausentes de los archivos entregables examinados y
`git diff --check` sin incidencias. Se conservaron los cambios previos de FEAT-001.
La aprobación de tareas y la implementación disponible no se registran como
cierre: falta la revisión final expresa del usuario. No se realizaron commits,
publicación, despliegue ni integración en `main`.

## 12. Revisión final y cierre — 2026-10-29

El usuario solicita expresamente cerrar FEAT-002 y comenzar la planificación de
la siguiente feature. Se registra como aprobación final del resultado y cierre,
con las 37 tareas verificadas, trece criterios trazados y revisión técnica
independiente sin bloqueos pendientes en las secciones 9–11.

Se conserva la evidencia del 2026-10-28: 25 pruebas backend correctas en el
workspace y la copia limpia, controles frontend y recorrido integrado en macOS.
No se repitieron suites ni servicios para este cierre documental. Windows y la
matriz completa de navegadores y teléfonos mantienen el aplazamiento aprobado;
se incorporan a la especificación del primer recorrido funcional de FEAT-003.

Al revisar Git el 2026-10-29, `main` contiene el merge `079dd8f` de la PR #1 de
FEAT-002 y no presenta cambios locales pendientes antes de comenzar esta tarea.
Las menciones anteriores a ausencia de commits o integración describen el
momento de aquellas verificaciones. El cierre se documenta en la rama
`codex/FEAT-003-identidad-acceso`; esta actualización no publica ni integra cambios.
El estado global queda actualizado en el [roadmap](../../constitution/roadmap.md).
