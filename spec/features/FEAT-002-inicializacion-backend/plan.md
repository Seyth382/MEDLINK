# FEAT-002 — Plan técnico de inicialización del backend

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-10-28.
Última actualización: 2026-10-29.
Aprobación del documento completo: Usuario, 2026-10-28.

## 1. Base y decisiones

Hoja de ruta técnica derivada de la [especificación aprobada](spec.md), el
[stack](../../constitution/tech-stack.md), la
[arquitectura](../../constitution/architecture.md) y las
[convenciones](../../constitution/conventions.md). Alcance, reglas y contratos
permanecen en la especificación.

El usuario confirmó el 2026-10-28:

- Backend y controles dentro de Docker Compose, con Python y uv en el contenedor.
- `BigAutoField` como identificador interno de las cuentas.
- Migraciones mediante un paso explícito anterior al arranque de la API;
  el arranque comprobará que no queden pendientes.

## 2. Versiones de partida

Selección documental del 2026-10-28 dentro de las líneas aprobadas. Instalación,
resolución conjunta y ejecución se verificarán durante la implementación.

| Grupo | Selección y referencia primaria |
|---|---|
| Python | [3.13.18](https://www.python.org/downloads/release/python-31318/), imagen `python:3.13.18-slim-bookworm`. |
| Django y DRF | [Django 5.2.18](https://docs.djangoproject.com/en/5.2/releases/5.2.18/) y [DRF 3.18.3](https://www.django-rest-framework.org/community/release-notes/#3183). |
| Base y controlador | [PostgreSQL 17.11](https://www.postgresql.org/docs/17/release-17-11.html), imagen `postgres:17.11-bookworm`; [psycopg 3.3.6](https://pypi.org/project/psycopg/3.3.6/) con extra `binary` para desarrollo. |
| Gestor Python | [uv 0.13.6](https://pypi.org/project/uv/0.13.6/), incorporado a la imagen del backend. |
| Pruebas y calidad | [pytest 9.2.0](https://pypi.org/project/pytest/9.2.0/), [pytest-django 4.14.0](https://pypi.org/project/pytest-django/4.14.0/) y [Ruff 0.17.3](https://pypi.org/project/ruff/0.17.3/). |
| Frontend | Imagen `node:24.22.1-bookworm-slim`, pnpm 12.15.0 y dependencias existentes de FEAT-001. |
| Herramientas del equipo | Docker 29.8.0 y Compose 5.5.1 como versiones de referencia observadas en el cliente local. El motor y los servicios aún no se han comprobado. |

Las etiquetas están publicadas para ARM64 y AMD64 en los catálogos oficiales de
[Python](https://raw.githubusercontent.com/docker-library/official-images/master/library/python),
[PostgreSQL](https://raw.githubusercontent.com/docker-library/official-images/master/library/postgres)
y [Node](https://raw.githubusercontent.com/docker-library/official-images/master/library/node).
Al implementar se fijarán sus digests y la resolución completa en `uv.lock`,
sin modificar `pnpm-lock.yaml` ni usar etiquetas `latest`. Una incompatibilidad
se resolverá antes de continuar; cambiar de línea requiere autorización.

## 3. Secuencia técnica

### 1. Preparar proyecto, imagen y configuración

Crear el proyecto uv en `src/backend/`, separando dependencias de ejecución y
desarrollo. Fijar Python en `.python-version` y el manifiesto; usar sincronización
bloqueada con uv y mantener su entorno fuera de los montajes del código, conforme
a la [integración oficial con Docker](https://docs.astral.sh/uv/guides/integration/docker/).
Excluir entornos, caches, secretos y datos de los contextos de build y de Git.

Organizar Django con `config/` para ajustes, rutas y comprobación técnica, y
`apps/accounts/` para usuario, manager, migraciones y pruebas. Usar ajustes de
desarrollo y una configuración de pruebas que reutilice la configuración base
y sustituya sus recursos. La configuración leerá variables del proceso con la
biblioteca estándar, sin añadir un gestor de configuración externo.

### 2. Definir identidad e integridad antes de migrar

Construir `accounts.User` sobre `AbstractBaseUser` y `PermissionsMixin`, con
`BaseUserManager` y `ModelBackend` de Django. Declarar `AUTH_USER_MODEL` antes
de generar las migraciones. El manager centralizará validación, normalización,
creación y búsqueda de correo sin distinguir mayúsculas; reutilizará el hash de
Django y permitirá `createsuperuser` interactivo. La creación ordinaria se
documentará mediante el manager desde la consola Django, sin contraseñas en
argumentos o archivos. Referencia: [usuario personalizado Django 5.2](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/#specifying-a-custom-user-model).

Combinar `EmailField(unique=True)` con una restricción única sobre `Lower(email)`
y una comprobación de correo no vacío en PostgreSQL. La validación del manager
cubrirá el formato; las [restricciones de base](https://docs.djangoproject.com/en/5.2/ref/models/constraints/)
garantizarán integridad ante escrituras que compitan o eviten el manager.
La primera migración de cuentas incluirá el usuario y sus restricciones.

### 3. Coordinar desarrollo, migraciones y persistencia

Crear `compose.yaml` en la raíz con frontend, backend y PostgreSQL. Usar una
comprobación de disponibilidad de PostgreSQL y dependencias de arranque de
[Compose](https://docs.docker.com/compose/how-tos/startup-order/). El procedimiento
será: construir, iniciar la base, aplicar las migraciones explícitamente y
arrancar la aplicación. Antes de servir, Django ejecutará `migrate --check`;
un fallo detendrá el arranque sin aplicar migraciones automáticamente.

Publicar Vite en `127.0.0.1:5175` y Django en `127.0.0.1:8000`, con puertos
configurables ante conflictos. PostgreSQL usará 5432 solo en la red interna.
Los servidores escucharán dentro de sus contenedores y recargarán el código
montado; sus dependencias permanecerán en rutas propias del contenedor.

Usar volúmenes nombrados independientes para PostgreSQL y
`/var/lib/medlink/private`. No montar el almacenamiento privado en el frontend
ni añadir rutas estáticas que lo sirvan. Documentar parada y recreación sin
eliminar esos volúmenes.

### 4. Conectar API y frontend

Configurar DRF con `SessionAuthentication` e `IsAuthenticated`, y conservar los
middlewares Django de sesión, autenticación y CSRF. Implementar la comprobación
técnica en `config/` mediante una vista DRF con consulta mínima `SELECT 1` y
captura de errores de base, respetando el contrato de la spec. Esa vista tendrá
acceso anónimo explícito y no procesará autenticación de sesión, para que los
métodos no admitidos mantengan su respuesta 405 incluso si reciben cookies.

Configurar el proxy Vite de `/api/` hacia `backend:8000`, conservando el Host
del navegador. Usar JSON para la comprobación técnica y errores públicos sin
trazas, con `DEBUG=False` en el recorrido de entrega y hosts locales explícitos.
Mantener el modo independiente de Vite mediante un destino local configurable;
la integración no requiere un cambio de pantalla ni nuevas dependencias frontend.

### 5. Aislar pruebas y verificar la integración

Añadir un perfil Compose de pruebas que reutilice la imagen del backend con un
PostgreSQL independiente, red propia y almacenamiento temporal. No montará los
volúmenes de desarrollo. Los ajustes de pruebas apuntarán exclusivamente a esos
recursos; pytest-django gestionará la base de pruebas y sus migraciones.

| Área | Enfoque de comprobación | Criterios |
|---|---|---|
| Identidad y esquema | Pruebas del manager, autenticación interna, restricciones y migraciones sobre PostgreSQL. Para concurrencia, transacciones reales y dos conexiones sincronizadas; comprobar que solo persiste una identidad. | CA-03–CA-06. |
| HTTP y protección | Cliente DRF para el contrato y errores; vista disponible solo en el URLconf de pruebas para verificar la política global y CSRF con comprobaciones activadas. No atribuirlo a un login HTTP. | CA-07 y CA-08. |
| Operación | Recorrido con contenedores reales: proxy, caída y recuperación de servicios, recarga, conservación de datos y comprobación de que las pruebas no alteran desarrollo. | CA-02 y CA-07–CA-12. |
| Reproducibilidad y calidad | Copia limpia, lockfiles intactos, Ruff, comprobaciones Django, pytest y controles existentes del frontend. | CA-01, CA-11–CA-13. |

### 6. Documentar y entregar evidencia

Crear `.env.example` con nombres y valores ficticios para `DJANGO_SECRET_KEY`,
`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `FRONTEND_PORT` y
`BACKEND_PORT`. Compose proporcionará host y puerto internos de base, destino
del proxy y ruta privada; las pruebas tendrán configuración y credenciales
independientes. Los secretos se inyectarán únicamente en los servicios que los
necesiten y no se copiarán a imágenes ni se enviarán al frontend.

Actualizar README e índice con los comandos efectivamente comprobados y la
explicación del funcionamiento. Registrar resultados y límites en las tareas
cuando se autoricen, y reflejar el avance en roadmap y changelog. Verificar en
macOS según D-02 de la spec; conservar explícita la validación Windows diferida.

## 4. Revisión y estado

Revisión acotada del borrador por `technical-reviewer` el 2026-10-28: sin
hallazgos técnicos confirmados ni redundancia sustancial con la spec. Se contrastaron
constitución, especificación, dependencias del frontend y referencias oficiales.
Se incorporó su sugerencia de aclarar «configuración base» en los ajustes de
pruebas. No ejecutó instalaciones, controles ni servicios ni modificó archivos;
la restricción de solo lectura fue de comportamiento, sin aislamiento adicional.

El usuario aprobó este plan el 2026-10-28 y autorizó preparar exclusivamente
[tasks.md](tasks.md) a partir de la especificación y el plan aprobados.
En esa etapa las tareas eran un borrador; la autorización posterior para
implementar se registra al final del documento.
La consulta documental de versiones y herramientas no acredita instalación ni
ejecución de esta base.

La revisión técnica independiente del diseño completo se realiza con spec,
plan y tareas, antes de solicitar autorización para implementar, según
[AGENTS.md](../../../AGENTS.md) y la
[guía de revisión técnica](../../../docs/development/technical-review.md).

Verificación documental del 2026-10-28: cuatro documentos en UTF-8/LF, 25 enlaces
locales y anclas válidos, estados coherentes y `git diff --check` sin incidencias.
No se ejecutaron pruebas de aplicación por este cambio documental.

## 5. Revisión del diseño SDD completo — 2026-10-28

Revisor: agente configurado `technical-reviewer`, seleccionado mediante
`agent_type = "technical-reviewer"`. Examinó directamente spec, plan y las 37
tareas, AGENTS, guía de revisión y constitución; contrastó las dependencias
pertinentes del frontend y su documentación, Git y las referencias oficiales
de Django, DRF, uv y Compose.

Informe: **sin hallazgos técnicos confirmados**. El desglose conserva las
decisiones aprobadas, presenta resultados observables y cubre los trece
criterios, incluidos concurrencia, CSRF, persistencia, aislamiento y recuperación.
No identificó decisiones necesarias ausentes ni mejoras opcionales necesarias.
Tratamiento: no hubo hallazgos que corregir ni riesgos que aceptar.

Límites: revisión de diseño, sin ejecución de pruebas, builds, instalaciones,
migraciones o servicios y sin modificaciones del revisor. Leyó la prueba del
frontend y recibió la evidencia documental del principal; no existen pruebas
nuevas de backend. Motor, digests y compatibilidad efectiva quedan pendientes
de ejecución como prevé el plan. La restricción de solo lectura fue de
comportamiento, sin aislamiento independiente.

La revisión no acredita funcionamiento ni garantiza ausencia de defectos.
Al concluir esa revisión las tareas seguían pendientes de aprobación humana.
La autorización posterior del usuario se registra a continuación; se conservan
las aprobaciones previas de spec y plan.

## Autorización de implementación — 2026-10-28

El usuario aprueba FEAT-002, incluidas sus tareas, y solicita marcarla e
implementarla. Se autoriza ejecutar el diseño SDD revisado sin hallazgos.
Las referencias anteriores a falta de autorización describen las etapas previas;
la revisión final del resultado y el cierre permanecen pendientes.

## Revisión final y cierre — 2026-10-29

El usuario aprueba el resultado y solicita cerrar FEAT-002. Los pendientes de
revisión final mencionados en los registros anteriores corresponden a esas
etapas y quedan resueltos con esta instrucción. La evidencia, las limitaciones
conservadas y el registro de cierre están en las [tareas](tasks.md#12-revisión-final-y-cierre--2026-10-29).
El cierre no amplía el alcance aprobado ni incorpora funcionalidades de acceso.
