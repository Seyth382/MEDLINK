# MEDLINK

Completada: [FEAT-023 — Medicamentos y otros tratamientos por separado](spec/features/FEAT-023-medicamentos-otros-tratamientos/spec.md).
El cuestionario y Mi perfil guardan ambas categorías por separado. Inicio
muestra Otros tratamientos en el Resumen de salud. Revisión final y
[cierre](spec/features/FEAT-023-medicamentos-otros-tratamientos/tasks.md#9-revisión-final-y-cierre--2026-11-28) aprobados el 2026-11-28.

Completada: [FEAT-022 — Ventana de Exámenes](spec/features/FEAT-022-ventana-examenes/spec.md).
SDD y tareas aprobados; implementación y verificación autorizadas el 2026-11-23.
`/examenes` reúne exámenes propios guardados con sus tratamientos o «Sin tratamiento»,
paginación y enlaces privados a documentos y resultados confirmados.
[Funcionamiento](docs/modules/exams.md). Verificación y revisión final en las
[tareas](spec/features/FEAT-022-ventana-examenes/tasks.md), con 18/18 completadas,
[evidencia](docs/evidence/FEAT-022/README.md) y cierre aprobado el 2026-11-28.

Completada: [FEAT-021 — Historial por tratamientos](spec/features/FEAT-021-historial-tratamientos/spec.md).
El usuario aprobó el SDD completo el 2026-11-23. Historial permite crear
tratamientos y asociar documentos propios guardados, incluidos los que aún
no tienen resultados confirmados. Un documento puede pertenecer a varios
tratamientos. Cada tarjeta del tablero admite un color de la paleta, elegido
al crear el tratamiento o desde su detalle. La cronología tiene su propia entrada.
[Funcionamiento](docs/modules/history.md) y
[evidencia](docs/evidence/FEAT-021/README.md). Completadas 20/20 tareas base
y 10/10 de color. El usuario aprobó la revisión final el 2026-11-23.
[Tareas](spec/features/FEAT-021-historial-tratamientos/tasks.md).

Completada: [FEAT-020 — Avatar de perfil elegible](spec/features/FEAT-020-avatar-perfil/spec.md).
Spec, plan y [16 tareas](spec/features/FEAT-020-avatar-perfil/tasks.md) aprobados el
2026-11-17, con implementación y verificación autorizadas. Disponible elección
persistente de Hombre, Mujer, Doctor o Doctora en Mi perfil, con icono en el header.
[Funcionamiento](docs/modules/profiles.md#avatar-privado-de-la-cuenta) y
[evidencia](docs/evidence/FEAT-020/README.md). Pasan 618 pruebas backend y 321
frontend, controles/build; revisión técnica sin hallazgos, 16/16 tareas.
Revisión final y cierre aprobados por el usuario el 2026-11-23.

Completada: [FEAT-019 — Búsqueda de usuarios desde el header](spec/features/FEAT-019-busqueda-header/spec.md),
primer ajuste de pulido antes de Soporte y Administración. Spec, plan y
[18 tareas](spec/features/FEAT-019-busqueda-header/tasks.md) aprobados el 2026-11-16,
con implementación autorizada. El header permite buscar fragmentos de usuario
y elegir perfiles desde un desplegable; [funcionamiento](docs/modules/dashboard.md)
y [evidencia](docs/evidence/FEAT-019/README.md). Revisión final y cierre aprobados
por el usuario el 2026-11-23: 18/18 tareas completadas.

Completada: [FEAT-018 — Aportes de informes y aceptación del titular](spec/features/FEAT-018-aportes-informes/spec.md).
SDD completo y tareas aprobados por el usuario el 2026-11-12. Aporte adicional
por documento, borradores privados, envío inmutable, decisiones del titular,
retirada y correcciones vinculadas; aceptados en el historial mixto.
[Funcionamiento](docs/modules/reports.md) y [evidencia](docs/evidence/FEAT-018/README.md).
Pasaron 551 pruebas backend y 270 frontend, controles y build; migraciones
aditivas aplicadas localmente. Revisión técnica y seguimiento sin hallazgos
pendientes tras corregir dos observaciones medias. Revisión final y cierre
aprobados por el usuario el 2026-11-12: 72/72 tareas completadas.

Completada: [FEAT-017 — Compartición selectiva de documentos](spec/features/FEAT-017-comparticion-documentos/spec.md).
SDD completo aprobado e implementación autorizada el 2026-11-12. Compartir un
original con una cuenta, gestionar/revocar accesos y consultar recibidos ya está
implementado con API separada, recuperación y permisos en backend. Ver
[funcionamiento](docs/modules/sharing.md) y
[evidencia](docs/evidence/FEAT-017/README.md).
Revisión técnica independiente sin hallazgos pendientes. Pasan 496 pruebas
backend y 241 frontend, controles y build. Revisión final y cierre aprobados
por el usuario el 2026-11-12: 60/60 tareas completadas.

Completada: [FEAT-016 — Búsqueda y consulta de perfiles](spec/features/FEAT-016-busqueda-perfiles/spec.md).
SDD e implementación aprobados por el usuario el 2026-11-12. Mi perfil permite
el manejo del usuario y sus reservas; Inicio enlaza a búsqueda por usuario o
nombre y consulta de identidad permitida y salud visible. Pasan 445 pruebas
backend y 217 frontend, controles y build; [evidencia](docs/evidence/FEAT-016/README.md).
Revisión técnica y seguimiento sin hallazgos pendientes; revisión final y cierre
aprobados por el usuario el 2026-11-12. FEAT-016 completada, 50/50 tareas.

Disponible: [FEAT-015 — Visibilidad del resumen de salud](spec/features/FEAT-015-visibilidad-resumen-salud/spec.md).
SDD aprobado e implementación autorizada por el usuario el 2026-11-11.
Mi perfil permite configurar cinco secciones y consultar su vista previa filtrada
en backend, con persistencia y recuperación. Pasan 362 pruebas backend y 195
frontend, controles y build; [evidencia](docs/evidence/FEAT-015/README.md).
Revisión técnica independiente sin hallazgos; revisión final y cierre aprobados
por el usuario el 2026-11-12. FEAT-015 completada, 42/42 tareas.
Estado global en el [roadmap](spec/constitution/roadmap.md).

Aplicación de historial médico personal. La implementación incluye la base de
[frontend](spec/features/FEAT-001-inicializacion-frontend/spec.md) y la
[inicialización del backend](spec/features/FEAT-002-inicializacion-backend/spec.md)
con Django, PostgreSQL y Docker Compose, además del acceso por cuenta de
[FEAT-003](spec/features/FEAT-003-identidad-acceso/spec.md). FEAT-002 quedó cerrada con aprobación
final del usuario el 2026-10-29; la evidencia y limitaciones se conservan en sus
[tareas](spec/features/FEAT-002-inicializacion-backend/tasks.md#12-revisión-final-y-cierre--2026-10-29).
FEAT-003 quedó completada con aprobación final del usuario el 2026-10-31 en su
alcance ajustado; el [cierre](spec/features/FEAT-003-identidad-acceso/tasks.md#16-revisión-final-y-cierre--2026-10-31)
conserva la evidencia y las comprobaciones diferidas.
[FEAT-004, navegación por rutas](spec/features/FEAT-004-navegacion-rutas/spec.md),
tiene spec, plan y [tareas](spec/features/FEAT-004-navegacion-rutas/tasks.md)
aprobados el 2026-11-01. Quedó completada con aprobación final del usuario
el 2026-11-03; el [cierre](spec/features/FEAT-004-navegacion-rutas/tasks.md#15-revisión-final-y-cierre--2026-11-03)
conserva evidencia y límites. Está integrada en `main` mediante PR #3. [FEAT-005, configuración inicial del perfil](spec/features/FEAT-005-perfil-resumen-inicial/spec.md),
tiene spec, plan y [tareas](spec/features/FEAT-005-perfil-resumen-inicial/tasks.md)
aprobados el 2026-11-02. Implementa cuestionario opcional, revisión y edición
privada por paso, con persistencia y control de conflictos. Quedó completada
con aprobación final del usuario el 2026-11-03; el
[cierre](spec/features/FEAT-005-perfil-resumen-inicial/tasks.md#15-revisión-final-y-cierre--2026-11-03)
conserva la evidencia y las comprobaciones diferidas. El [funcionamiento y la API](docs/modules/profiles.md)
explican recuperación, sesión y límites. El perfil se integra con el dashboard
de FEAT-006. [FEAT-009 — Documentos personales](spec/features/FEAT-009-documentos-personales/spec.md)
tiene especificación aprobada el 2026-11-07 para carga, listado, detalle y
descarga privada. Su [plan técnico de alto nivel](spec/features/FEAT-009-documentos-personales/plan.md)
quedó aprobado el mismo día tras confirmar validación local, límites y recuperación
bajo demanda. Sus [52 tareas](spec/features/FEAT-009-documentos-personales/tasks.md)
están completadas; revisión final y cierre aprobados por el usuario el
2026-11-07, con registro en [tareas, sección 16](spec/features/FEAT-009-documentos-personales/tasks.md#16-revisión-final-y-cierre--2026-11-07). El [módulo documental](docs/modules/documents.md)
explica API privada, validación, repetición y recuperación.
[FEAT-010 — Preparación de la evaluación de extracción](spec/features/FEAT-010-evaluacion-extraccion/spec.md)
tiene especificación aprobada el 2026-11-07 para documentos ficticios de laboratorio,
resultados esperados y reglas de comparación, antes de motor e integración.
Su [plan técnico de alto nivel](spec/features/FEAT-010-evaluacion-extraccion/plan.md)
también está aprobado, con generación reproducible local y ReportLab solo como
dependencia de desarrollo. Las
[39 tareas](spec/features/FEAT-010-evaluacion-extraccion/tasks.md) y la implementación
fueron aprobadas el 2026-11-08. Disponible el
[conjunto ficticio de evaluación](docs/evaluation/laboratory/README.md): doce
archivos, referencias revisadas, catálogo, guía y plantilla sin resultados de motor.
Pasan verificador y 13 pruebas; dos generaciones idénticas byte a byte. Revisión
técnica independiente sin hallazgos. Revisión final y cierre aprobados por el
usuario el 2026-11-08; las 39 tareas están completadas, con registro en
[tareas, sección 15](spec/features/FEAT-010-evaluacion-extraccion/tasks.md#15-revisión-final-y-cierre--2026-11-08).

[FEAT-011 — Evaluación local de herramientas de extracción de laboratorio](spec/features/FEAT-011-evaluacion-motores-extraccion/spec.md)
tiene especificación aprobada el 2026-11-08 para comparar dos alternativas
locales con los doce casos de FEAT-010, sin enviar archivos a terceros, y
entregar una recomendación o concluir que ninguna cumple. Su
[plan](spec/features/FEAT-011-evaluacion-motores-extraccion/plan.md) quedó aprobado
el mismo día: Tesseract frente a RapidOCR, lectura directa de PDF con texto,
entorno Docker/uv separado y 2 CPU/4 GiB. Las
[49 tareas](spec/features/FEAT-011-evaluacion-motores-extraccion/tasks.md) derivan
exclusivamente de spec y plan y fueron aprobadas el 2026-11-09, con
autorización para implementar. Revisión técnica independiente del SDD completo
sin hallazgos ni bloqueos. Implementación disponible: 72 intentos reales sin
errores técnicos, 34 pruebas y Ruff correctos, con aislamiento verificado.
[Informe final](docs/evaluation/extraction/report.md): RapidOCR 36/36
estrictos frente a Tesseract 24/36. El usuario confirmó revisión humana completa
y aprobación final el 2026-11-09; se recalcularon seis informes conservando
predicciones, métricas y evidencia provisional. Revisión técnica de implementación
sin defectos técnicos pendientes. **FEAT-011 completada: 49/49 tareas**; registro
en [tareas, sección 17](spec/features/FEAT-011-evaluacion-motores-extraccion/tasks.md#17-revisión-humana-informes-finales-y-cierre--2026-11-09).
La integración del motor corresponde a una feature posterior. La
[evidencia compactada](docs/evaluation/extraction/evidence/README.md) conserva
las corridas completas con hashes y procedimiento de restauración.

[FEAT-012 — Extracción de laboratorio y revisión del titular](spec/features/FEAT-012-extraccion-revision-laboratorio/spec.md)
tiene spec, plan y tareas aprobados por el usuario el 2026-11-09, con autorización
para implementar. Disponible la extracción manual local desde cualquier categoría,
borradores corregibles, descarte y confirmación privada inmutable por documento.
No alimenta el perfil ni el historial cronológico. El [módulo y contrato](docs/modules/processing.md)
y la [guía operativa](docs/development/processing.md) describen uso, preparación,
permisos y recuperación. Dos corridas reales: 12/12 casos ficticios cada una;
232 pruebas backend, 131 frontend y 17 del supervisor/protocolo, con controles
correctos. Evidencia en las [tareas](spec/features/FEAT-012-extraccion-revision-laboratorio/tasks.md).
Revisión técnica de implementación completada, con los tres hallazgos resueltos
y seguimiento sin pendientes. Revisión final y cierre aprobados por el usuario
el 2026-11-10: FEAT-012 completada, 60/60 tareas.
Pulido visual posterior disponible: revisión más compacta, procedencia desplegable
y confirmados legibles como texto, con acceso circular «+» al pie del listado.
137 pruebas frontend y controles correctos, revisión técnica sin hallazgos
pendientes; revisión visual aprobada por el usuario el 2026-11-10.

[FEAT-013 — Consulta del historial cronológico](spec/features/FEAT-013-historial-cronologico/spec.md)
tiene spec, plan y [tareas](spec/features/FEAT-013-historial-cronologico/tasks.md)
aprobados y autorización de implementación del 2026-11-11. Disponible «Mi historial»
en `/historial`, con laboratorios confirmados propios, fechas revisadas y páginas
de veinte, enlazados a resultados y documento de origen. Funcionamiento y API en
[historial cronológico](docs/modules/history.md). Verificación completa: 248 pruebas backend y 152 frontend, controles y build
correctos; revisión técnica y seguimiento sin hallazgos. Revisión final y cierre
aprobados por el usuario el 2026-11-11: 35/35 tareas y fase 3 completada.
Los ajustes posteriores se definirán cuando el usuario los solicite.

[FEAT-014 — Ampliación del perfil personal](spec/features/FEAT-014-ampliacion-perfil-personal/spec.md)
tiene SDD aprobado e implementación autorizada por el usuario el 2026-11-11. Disponible
Mi perfil con vista general, edición por sección y profesión declarada opcional;
el cuestionario conserva sus seis pasos en `/perfil/configuracion`. Aplicada la
migración aditiva; 274 pruebas backend y 172 frontend, controles y build correctos.
Comprobados desarrollo/preview y 360/1280 px con datos ficticios. Funcionamiento en
[perfiles](docs/modules/profiles.md), [evidencia](docs/evidence/FEAT-014/README.md)
y [tareas](spec/features/FEAT-014-ampliacion-perfil-personal/tasks.md).
Revisión independiente sin hallazgos pendientes; revisión final y cierre
aprobados por el usuario el 2026-11-11. FEAT-014 completada, 44/44 tareas.

La página inicial está en español. Su alcance y las
capacidades futuras están en la [misión](spec/constitution/mission.md).

[FEAT-006 — Dashboard de inicio](spec/features/FEAT-006-dashboard-inicio/spec.md)
tiene especificación aprobada el 2026-11-03, con Figma como referencia visual
y funciones futuras identificadas como «Próximamente». Su
[plan técnico](spec/features/FEAT-006-dashboard-inicio/plan.md) también está
aprobado. Las [tareas](spec/features/FEAT-006-dashboard-inicio/tasks.md) quedaron
aprobadas el mismo día, con implementación y verificación autorizadas.
El [dashboard implementado](docs/modules/dashboard.md) muestra el resumen propio,
estados declarados, indicador de medicamentos y recordatorio voluntario, con
recursos originales de Figma y menú móvil accesible. Las capacidades futuras
indican «Próximamente». Pasan 83 pruebas frontend y 114 backend, controles y
copia limpia; capturas y límites en tareas, sección 12. Revisión técnica
independiente sin hallazgos. El usuario aprobó el resultado y cerró FEAT-006
el 2026-11-03; registro en [tareas, sección 15](spec/features/FEAT-006-dashboard-inicio/tasks.md#15-revisión-final-y-cierre--2026-11-03).

[FEAT-007 — Diseño visual del login](spec/features/FEAT-007-diseno-login/spec.md)
tiene su SDD e implementación autorizados el 2026-11-04. `/ingresar` usa la marca,
K2D y los colores del dashboard, con presentación adaptable y estados de sesión
integrados. Conserva el acceso existente; el registro adopta esta presentación
en FEAT-008 y el perfil mantiene su estilo.
La [guía de navegación](docs/development/frontend-navigation.md#presentación-del-login)
y las [tareas](spec/features/FEAT-007-diseno-login/tasks.md) describen el cambio,
la evidencia y sus límites. Revisión final y cierre aprobados por el usuario el
2026-11-04; FEAT-007 completada.

[FEAT-008 — Diseño visual de creación de cuenta](spec/features/FEAT-008-diseno-registro/spec.md)
está implementada y verificada desde la autorización del 2026-11-04. Ingreso y
registro comparten `AccessLayout` y sus estilos; se mantienen los tres campos,
la ayuda, validaciones, mensajes y navegación existentes. Pasan controles,
91 pruebas frontend y build; capturas, API real y estados controlados en sus
[tareas](spec/features/FEAT-008-diseno-registro/tasks.md). Revisión final y cierre
aprobados por el usuario el 2026-11-04; FEAT-008 completada.

## Desarrollo integrado con Docker Compose

Requiere Docker Desktop con motor Linux y Compose. Entorno comprobado: macOS
14.6.1 ARM64, Docker/Engine 29.8.0, Desktop 4.91.0 y Compose 5.5.1. Las imágenes
fijan versiones y digests multiarquitectura; no se requiere Python, uv, Node o
pnpm global para este modo. Docker necesita descargar imágenes y paquetes en
la primera construcción. Es un entorno de desarrollo con datos ficticios.

Desde la raíz, copiar `.env.example` a `.env` (`cp` en macOS o `Copy-Item` en
PowerShell). Cambiar la clave Django y la contraseña PostgreSQL por valores
locales; el ejemplo solo contiene valores ficticios. `.env` está excluido de Git
y de las imágenes. Los puertos 5175 y 8000 deben estar libres; se pueden cambiar
con `FRONTEND_PORT` y `BACKEND_PORT`. No modificar credenciales de una base ya
inicializada esperando que PostgreSQL cambie su contraseña automáticamente.

Antes de construir `laboratory`, preparar los modelos locales verificados según
la [guía del extractor](docs/development/processing.md#preparar-el-motor).

Ejecutar en este orden, también válido para PowerShell:

```sh
docker version
docker compose version
docker compose config --quiet
docker compose build backend frontend laboratory
docker compose up -d --wait db
docker compose run --rm backend python manage.py migrate --noinput
docker compose up -d laboratory backend frontend
docker compose ps
```

Abrir [la página](http://127.0.0.1:5175/) y la
[comprobación por Vite](http://127.0.0.1:5175/api/health/). También se puede
consultar [la API directamente](http://127.0.0.1:8000/api/health/).
La respuesta preparada es `200 {"status":"ok"}`. El servidor puede tardar unos
segundos en estar listo: un contenedor iniciado no acredita disponibilidad.
Si la API responde pero PostgreSQL falla, devuelve `503 {"status":"unavailable"}`.
Si la API está detenida, habrá un error de transporte o proxy distinto.

El backend verifica las migraciones antes de servir; no las aplica durante el
arranque. Con migraciones pendientes o base inaccesible se detiene con un mensaje.
Después de generar una migración nueva, aplicarla con el comando explícito
anterior y ejecutar `docker compose up -d backend`.

El código Python se monta en `/app`, con entorno uv en `/opt/venv`. El frontend
monta `src/`, `index.html` y `vite.config.ts`; sus dependencias están en
`/opt/frontend`. Django recarga cambios Python y Vite actualiza el frontend.
Cambiar dependencias o configuración de imagen requiere reconstruir y recrear
el servicio. No copiar dependencias del host al contenedor.

### Documentos personales

Con sesión válida, abrir [Documentos](http://127.0.0.1:5175/documentos) o usar el
menú y la tarjeta «Documentos» del dashboard. Se admite un PDF, JPEG o PNG de hasta
10 MiB, con título y categoría obligatorios y fecha opcional. El original queda
privado y se descarga desde su detalle. Desde allí, «Compartir documento» permite
conceder consulta y descarga a una cuenta; «Documentos recibidos» los presenta
por separado. [Permisos y recuperación](docs/modules/sharing.md).
Repetir los mismos bytes muestra el
registro existente y conserva sus metadatos. No se requiere completar el perfil.

Para diagnosticar y, de forma explícita, reconciliar cargas vencidas:

```sh
docker compose exec backend python manage.py check_documents
docker compose exec backend python manage.py check_documents --reconcile
```

Consultar [funcionamiento](docs/modules/documents.md) y
[recuperación operativa](docs/development/documents.md) antes de tratar residuos.
El comando no borra archivos ni actúa sobre reservas vigentes. Ante un resultado
incierto en la interfaz, consultar primero el listado; no se reenvía una carga
automáticamente. Evidencia y límites en las
[tareas de FEAT-009](spec/features/FEAT-009-documentos-personales/tasks.md).

### Cuentas internas

El navegador permite registrar una cuenta ficticia, iniciar sesión, consultar
el correo propio y cerrar la sesión actual. El registro no inicia sesión.
La contraseña admite 12–128 caracteres, espacios y Unicode; se rechazan valores
comunes, numéricos o similares al correo. La cuenta se activa sin verificar
correo. La sesión dura 12 horas desde el ingreso y no se renueva por actividad.
La recuperación de contraseña sigue pendiente. El [panel de Administración](docs/modules/administration.md)
requiere el rol Administrador de MEDLINK. El procedimiento de habilitación y
recuperación del rol se documenta en ese módulo.

Para crear una cuenta ficticia con herramientas internas, sin contraseña en
argumentos o archivos:

```sh
docker compose run --rm backend python manage.py shell
```

En la consola interactiva:

```python
from getpass import getpass
from django.contrib.auth import get_user_model
User = get_user_model()
email = input("Correo ficticio: ")
user = User.objects.create_user(email=email, password=getpass("Contraseña: "))
user.pk
```

Para el superusuario técnico:

```sh
docker compose run --rm backend python manage.py createsuperuser
```

No equivale al rol Administrador de MEDLINK
ni concede acceso de producto a historiales. El correo se valida, recorta y
normaliza a minúsculas; puntos y alias `+` se conservan. La base garantiza
unicidad incluso ante concurrencia. Un cambio de correo conserva la identidad
interna. Los permisos sobre datos médicos quedan para futuras features.

### Acceso, cuotas y previsualización

Las rutas y códigos de `/api/auth/` están en la [guía del backend](docs/development/backend.md#api-de-identidad-y-acceso).
La API usa cookies y CSRF incluso sin sesión. Las respuestas no se almacenan en
caché. La interfaz comprueba el estado al abrir, recargar y recuperar foco;
retira la identidad si no puede comprobarla. Ante registro incierto, intentar
iniciar sesión antes de registrar de nuevo. No se reenvían escrituras automáticamente.

Los ingresos admiten 5 intentos por correo + IP y 30 por IP cada 15 minutos;
registro, 5 por IP en una hora. Se cuentan éxitos y rechazos con cuerpo básico
válido, también contraseñas rechazadas en el alta. HTTP 429 incluye segundos de
espera. Vite comparte su IP de origen entre quienes usan esa instancia del proxy.
La cuota persiste en PostgreSQL; reiniciar la API no la restablece.

Para limpiar hasta 500 contadores vencidos sin afectar cuentas ni sesiones:

```sh
docker compose exec backend python manage.py clean_access_quotas
```

Con desarrollo y backend funcionando, ejecutar preview en otro puerto local:

```sh
docker compose run --rm -p 127.0.0.1:4175:4175 frontend sh -c "pnpm build && pnpm preview --host 0.0.0.0 --port 4175 --strictPort"
```

Abrir [preview](http://127.0.0.1:4175/). Vite conserva el proxy `/api/` también en
preview; el backend debe seguir accesible. El puerto del host se enlaza solo a
localhost. Detener con Ctrl+C. Las cookies pertenecen al host, no al puerto:
desarrollo y preview con el mismo host comparten sesión. Instancias de Vite en
contenedores distintos pueden tener IP de origen y cuotas diferentes.

### Controles integrados

```sh
docker compose --profile test run --rm tests sh -c "ruff check . && ruff format --check . && python manage.py check --database default && pytest -v"
docker compose run --rm backend python manage.py makemigrations --check --dry-run
docker compose run --rm backend python manage.py migrate --check
docker compose run --rm backend uv sync --locked
docker compose run --rm frontend sh -c "pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build"
```

Las pruebas crean su propia base PostgreSQL mediante pytest-django, con red
independiente, credenciales ficticias propias y almacenamiento en memoria.
No montan los volúmenes de desarrollo. Para detener y retirar exclusivamente
el contenedor de esa base temporal:

```sh
docker compose --profile test stop test-db
docker compose --profile test rm -f test-db
```

### Parada, recreación y diagnóstico

```sh
docker compose logs --tail 50 backend frontend
docker compose down
docker compose up -d --wait db
docker compose up -d laboratory backend frontend
```

`down` conserva los volúmenes nombrados de PostgreSQL y archivos privados.
No añadir `--volumes` ni `-v`: eliminarlos no pertenece al recorrido habitual.
Para comprobar recreación se puede usar `docker compose up -d --force-recreate`.
El volumen privado solo se monta en el backend y no tiene rutas públicas;
la carga y descarga protegidas están implementadas en FEAT-009. Un volumen local
no es un respaldo.

Si falla el arranque, revisar motor Docker, variables obligatorias, puertos,
estado de `db`, logs y migraciones pendientes. La ausencia de configuración
obligatoria falla por nombre de variable, sin alternativas secretas fijas.
No publicar la salida completa de `docker compose config`, porque contiene la
configuración interpolada; usar `--quiet` para validarla. Los servicios se publican
solo en `127.0.0.1`; PostgreSQL no publica puertos al host. `DEBUG=False`, hosts
locales explícitos y respuesta JSON limitan la exposición en este entorno.

La explicación de identidad, sesiones, contrato HTTP y aislamiento está en
[la guía del backend](docs/development/backend.md). La evidencia y los límites
de FEAT-002 están en sus [tareas](spec/features/FEAT-002-inicializacion-backend/tasks.md).
Windows y la matriz de navegadores/teléfonos quedan como validación diferida
fuera de los requisitos de cierre y avance, por decisión del usuario del
2026-10-31; esta base no constituye un despliegue de producción.

## Requisitos del frontend independiente

- Node.js **24.22.1**, de la [distribución oficial](https://nodejs.org/dist/v24.22.1/).
  Para preparar los equipos se puede utilizar el instalador oficial de macOS o
  Windows. La verificación de esta base utilizó binarios oficiales temporales;
  no requiere una instalación global como condición de cierre.
- pnpm **12.15.0**. Instalar esta versión con npm, según la
  [guía oficial](https://pnpm.io/installation): `npm install --global pnpm@12.15.0`.
  npm se usa únicamente para preparar pnpm; las dependencias del proyecto se
  gestionan con pnpm.

Comprobar `node --version` y `pnpm --version` antes de instalar. El manifiesto y
`.npmrc` rechazan versiones de entorno distintas. Para este modo independiente no se requiere backend,
PostgreSQL, Docker, variables de entorno ni credenciales. El proxy `/api/` usa
`http://127.0.0.1:8000` por defecto; `API_PROXY_TARGET` permite cambiarlo como
variable del proceso Vite. No se incluye en el código enviado al navegador.

## Instalar y desarrollar

Desde la raíz del proyecto, en una terminal de macOS o PowerShell (recorrido
verificado en macOS; su repetición en Windows queda diferida):

```sh
cd src/frontend
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5175 --strictPort
```

Abrir la dirección que informa Vite: con ese comando,
[http://127.0.0.1:5175/](http://127.0.0.1:5175/). Se utilizó 5175 porque 5173
estaba ocupado en el equipo de comprobación. `--strictPort` comunica el conflicto
en lugar de cambiar silenciosamente de puerto. El script `pnpm dev` también
permite usar los valores predeterminados de Vite. Detener el servidor con Ctrl+C.

Editar `src/app/App.tsx` o `src/app/styles.css` permite comprobar la actualización
durante el desarrollo sin generar manualmente `dist/`. La ejecución habitual
permanece en localhost.

## Comprobaciones y distribución

Ejecutar desde `src/frontend/`:

| Comando | Comprobación |
| --- | --- |
| `pnpm lint` | ESLint, reglas de TypeScript, Hooks y React Refresh; sin advertencias. |
| `pnpm format:check` | Formato de los archivos del frontend con Prettier. |
| `pnpm format` | Aplicar el formato de Prettier. |
| `pnpm typecheck` | Tipos estrictos de aplicación, pruebas y configuración, sin emisión. |
| `pnpm test` | Prueba de renderizado con Vitest, Testing Library y jsdom, sin observación. |
| `pnpm build` | Generar la distribución estática en `dist/`. |
| `pnpm preview --host 127.0.0.1 --strictPort` | Servir el build en [http://127.0.0.1:4173/](http://127.0.0.1:4173/). |

El build requiere sus propias comprobaciones de tipos y calidad: Vite no las
ejecuta automáticamente. La previsualización sirve para revisión local y no
constituye un despliegue de producción.

## Funcionamiento de la base

`index.html` define el idioma español y carga `src/main.tsx`. Esta entrada monta
React con `StrictMode` y `BrowserRouter` de React Router 8.5.1, con transiciones
concurrentes desactivadas para retirar la pantalla anterior al cambiar de URL.
`App` define las rutas; `src/features/auth/useAccess.ts` coordina comprobación,
visitante, cuenta y error por ubicación, manteniendo el bloqueo de escritura
al desmontar formularios. Los formularios y el adaptador HTTP están en esa
feature; usan HTML semántico y Tailwind, sin credenciales en almacenamiento web.

`vite.config.ts` integra los plugins oficiales de React y Tailwind y resuelve
`@/` al directorio `src/` mediante una URL absoluta portable. Vitest reutiliza esa
configuración; `src/test/setup.ts` añade aserciones de DOM y limpieza entre pruebas.
`App.test.tsx` usa el router de memoria con las pantallas reales para comprobar
rutas, formularios, identidad, fallos, escrituras abandonadas y eventos de página.
jsdom no verifica la disposición visual ni sustituye un navegador real.

`tsconfig.app.json` comprueba aplicación y pruebas; `tsconfig.node.json`, la
configuración de herramientas, incluido ESLint. Ambos heredan las opciones
estrictas de `tsconfig.json`. Las versiones exactas directas están en
`package.json`; `pnpm-lock.yaml` conserva la resolución completa. No regenerar el
lockfile para una instalación habitual. `.gitignore` excluye dependencias,
distribuciones, archivos locales y secretos, y `.gitattributes` establece LF.

## Navegación y sesión

`/` abre la portada pública de MEDLINK con o sin sesión. Desde allí,
«Registrarse» abre `/registro` y «Ya tengo cuenta» abre `/ingresar`. Al entrar
a cualquiera de esos formularios con una sesión comprobada se abre `/inicio`.
El acceso directo a `/inicio` dirige al ingreso si falta sesión. Una ruta de
interfaz desconocida muestra «Página no encontrada» con enlace a la portada.

Los enlaces permiten Atrás/Adelante. Las redirecciones sustituyen la entrada
actual; registro confirmado vuelve al ingreso sin autenticar, ingreso lleva al
inicio y cierre confirmado al ingreso. Los avisos viven en memoria; salir del
formulario descarta contraseña y errores. No hay retornos externos ni credenciales
en URL o historial. Las funciones de salud aún pendientes no tienen enlaces activos.

Cada ubicación y recuperación de página requiere comprobar sesión antes de mostrar
identidad. Un fallo mantiene el estado incierto y permite «Comprobar de nuevo».
La interfaz retira síncronamente la identidad al ocultarse o abandonar la página,
y descarta los formularios al abandonar el documento. Al volver revalida la sesión.
No se acredita restauración real desde caché de navegación: se verificaron abandono
y vuelta, y los manejadores se cubrieron con eventos controlados.

Durante una escritura se bloquean envíos y enlaces ofrecidos por la aplicación.
Atrás/Adelante sigue disponible; una solicitud enviada puede terminar en el servidor.
Su resultado antiguo se descarta y se consulta la sesión para la ubicación vigente,
sin repetir la escritura. CSRF, cuotas y recuperación de acceso conservan su contrato.

Vite y preview resuelven solo documentos HTML GET/HEAD de interfaz a `index.html`.
`/api` y sus subrutas usan el proxy; archivos, espacios de herramientas y métodos de
escritura conservan sus respuestas propias. Para comprobar health, solicitar JSON:
una API DRF con `Accept: text/html` puede devolver 406, sin convertirse en la SPA.
La futura configuración de alojamiento debe conservar esa separación y las rutas
directas. Preview sigue siendo una comprobación local, sin despliegue de producción.
La [guía técnica](docs/development/frontend-navigation.md) explica coordinación,
resolución HTTP y límites; la [evidencia](spec/features/FEAT-004-navegacion-rutas/tasks.md#11-evidencia-de-implementación--2026-11-01)
conserva comandos y resultados reales.

## Verificación y limitaciones

La evidencia del 2026-10-26 y la revisión de alcance del 2026-10-27 están en las
[tareas de FEAT-001](spec/features/FEAT-001-inicializacion-frontend/tasks.md#7-evidencia-de-implementación).
Se utilizó macOS 14.6.1 en ARM64, con Node.js 24.22.1 obtenido de la distribución
binaria oficial en un directorio temporal y pnpm 12.15.0 instalado allí mediante
`npm install --prefix /private/tmp/medlink-tools --no-package-lock --no-audit --no-fund pnpm@12.15.0`.
Sus directorios `bin` se antepusieron a `PATH` únicamente en los comandos de
comprobación. La instalación global de Node.js y pnpm del usuario no se modificó;
la ejecución de los instaladores gráficos y la instalación global de pnpm no
se comprobaron en esta sesión.

Windows/PowerShell y los dispositivos Android/iPhone no están conectados a esta
sesión. La revisión en el navegador integrado a 360 y 1280 píxeles no acredita
Chrome, Edge, Firefox ni Safari de la matriz objetivo. El usuario aprobó el
2026-10-27 diferir la repetición en Windows y la matriz de escritorio y teléfonos
hasta las primeras pantallas y recorridos funcionales. El 2026-10-31 aprobó
retirar estas comprobaciones de los requisitos actuales y retomarlas cuando
se acuerde y haya equipos, sin bloquear el cierre de FEAT-003 ni el desarrollo
posterior. Se mantiene el diseño adaptable, comprobado en el navegador integrado.
La instalación global
con instaladores específicos tampoco condiciona el cierre de la inicialización.
Los criterios vigentes están cubiertos por la evidencia registrada. FEAT-001
quedó completada el 2026-10-28 con aprobación final del usuario y revisión técnica
independiente sin hallazgos. El informe y el cierre están en las
[tareas](spec/features/FEAT-001-inicializacion-frontend/tasks.md#10-revisión-técnica-independiente-y-cierre--2026-10-28)
y su estado global, en el [roadmap](spec/constitution/roadmap.md).

Al retomar las comprobaciones diferidas en los equipos del usuario, repetir instalación,
desarrollo, edición de contenido y estilos, controles, build y previsualización
desde una copia sin `node_modules/` ni `dist/`. Comparar el lockfile antes y después
y registrar sistema, dispositivo, versión del navegador y resultado en las tareas.
La matriz exige 360 y 1280 píxeles CSS en escritorio y el ancho nativo en teléfonos,
tanto en desarrollo como en previsualización, revisando consola y desbordamiento.

Solo durante las pruebas con teléfonos de la red local, añadir `--host 0.0.0.0`
al comando de desarrollo o previsualización y utilizar la IP local del equipo.
Este procedimiento de red queda pendiente de ejecución; al terminar, detener
ese servidor y volver a los comandos de localhost anteriores.

Consultar el [índice de documentación](docs/README.md) y las
[instrucciones de trabajo](AGENTS.md) para continuar el desarrollo.

La implementación y evidencia de FEAT-003 están en sus
[tareas](spec/features/FEAT-003-identidad-acceso/tasks.md#12-evidencia-de-implementación--2026-10-30).
El [ajuste del 2026-10-31](spec/features/FEAT-003-identidad-acceso/tasks.md#15-compatibilidad-fuera-del-cierre--2026-10-31)
retira Windows y la matriz real de los requisitos de cierre y avance y conserva
su seguimiento diferido en el roadmap. El usuario aprobó el resultado y cerró
FEAT-003 el 2026-10-31 en ese alcance; no se acredita compatibilidad en equipos
no comprobados.
