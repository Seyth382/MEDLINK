# FEAT-019 — Evidencia del buscador del header

Fecha: 2026-11-16, America/Santiago. Implementación autorizada tras aprobación
de spec, plan y 18 tareas. Cuentas exclusivamente ficticias `example.test`,
PostgreSQL y archivos aislados del entorno habitual; no se copia la captura
personal. Revisión final y cierre aprobados por el usuario el 2026-11-23;
registro en [tareas §22](../../../spec/features/FEAT-019-busqueda-header/tasks.md#22-revisión-final-y-cierre--2026-11-23).

Controles: **571 pruebas backend y 298 frontend correctas**, Ruff, formato,
Django, coherencia de migraciones, lint, tipos y build. Comandos, intentos
fallidos y tratamiento están en las [tareas](../../../spec/features/FEAT-019-busqueda-header/tasks.md).
Las pruebas de interfaz se ejecutaron con dos procesos concurrentes, conservando
las esperas existentes; la primera ejecución con paralelismo por defecto agotó
varias esperas. Una preparación de migración preexistente se corrigió para no
depender de un registro eliminado por otro flush transaccional.
Después de un ajuste final de altura se repitieron las **35 pruebas afectadas**,
lint, formato, tipos, build y ensayo real completo, todos correctos. Revisión
técnica independiente y seguimiento sin hallazgos pendientes, 17/18 tareas;
queda revisión final del usuario.

## Escenarios y artefactos

- [Disponibilidad](availability.json): HTTP real desde el entorno aislado;
  inactivar y reactivar una cuenta ficticia cambia conteo 23→22→23 y el detalle
  inactivo devuelve 404. La cuenta se restaura al terminar; la activación se
  induce directamente para el ensayo, no mediante un panel administrativo.
- [integración](integration.json): API con sesión/CSRF reales, validación,
  identidad limitada y paginación de 23 candidatos en 20+3, sin ampliar el modo
  exacto. Navegador en desarrollo y preview: consulta automática y explícita,
  selección, control de regreso, Atrás/Adelante, recarga vacía, Tab/Escape/foco,
  clic fuera y limpieza. Fallo de transporte real inducido con modo offline
  del navegador y reintento posterior; sin localStorage/sessionStorage ni
  excepciones de página. Retiro/restauración reales de un usuario ficticio
  cambian conteo 23→22→23 y su detalle retirado devuelve 404.
- Capturas de resultados: [desarrollo 1280](header-dev-1280.png),
  [desarrollo 360](header-dev-360.png), [preview 1280](header-preview-1280.png)
  y [preview 360](header-preview-360.png). Las cuatro mediciones comprueban
  ancho de documento sin desbordamiento, panel dentro del viewport y scroll
  interno. [Fallo desarrollo](error-dev-360.png) y [fallo preview](error-preview-360.png).
  Dos mediciones adicionales a 360×320 comprueban el ajuste de altura: borde
  inferior 308 px y documento de ancho 360 px en ambos modos. El mínimo inicial
  de 80 px se retiró tras medir desbordamiento en esa ventana reducida.
- La consulta demorada al cerrar sesión se induce mediante interceptación de
  Playwright; el cierre usa la API real y los resultados no reaparecen. Esa
  demora controlada no se presenta como latencia de red medida. Los escenarios
  fuera de orden/errores CSRF tardíos y eventos de página se inducen en Vitest.

## Ajuste de foco solicitado después de la entrega

[focus.json](focus.json) registra ocho estados con ratón y teclado en
desarrollo/preview a 360/1280 px: campo enfocado sin outline interior, contorno
azul redondeado visible, botones con su propio outline al navegar con Tab,
regreso con Shift+Tab y cierre con Escape. Sin desbordamiento ni errores de página.
Capturas nuevas: [desarrollo 1280](focus-dev-1280.png),
[desarrollo 360](focus-dev-360.png), [preview 1280](focus-preview-1280.png) y
[preview 360](focus-preview-360.png). No sustituyen las capturas históricas de
la implementación inicial. Formato y build correctos después del cambio CSS.
Seguimiento técnico independiente del ajuste sin hallazgos; límites en las tareas.

## Disposición del header y acceso mediante icono

[header-arrangement.json](header-arrangement.json) registra diez mediciones
en desarrollo/preview a 360, 768, 1100, 1280 y 1600 px: las zonas del header
no se solapan ni producen desbordamiento horizontal. Enlace «Mi perfil» por
clic y Enter, búsqueda/Escape y cierre de sesión real conservados. El correo
queda como descripción accesible visualmente recortada, sin texto visible de
«Mi cuenta». Cero errores de página.

Capturas: [desarrollo 1280](header-arrangement-dev-1280.png),
[desarrollo 360](header-arrangement-dev-360.png),
[preview 1280](header-arrangement-preview-1280.png),
[preview 360](header-arrangement-preview-360.png), buscador abierto en
[desarrollo](header-arrangement-dev-search.png) y [preview](header-arrangement-preview-search.png).
Vista del header: [escritorio](header-only-dev-1280.png) y [móvil](header-only-dev-360.png).
Controles de lint, formato, tipos, build y 66 pruebas afectadas correctos;
los resultados y el intento fallido están registrados en tareas §13.
La revisión señaló una alternativa textual inválida en el icono bloqueado:
corregida con texto solo accesible y comprobada mediante regresión. Se corrigió
también la disponibilidad del regreso antes de renderizar el detalle, detectada
por la prueba existente. Después pasan 78 pruebas afectadas y los mismos
controles/build; el detalle y los límites están en tareas §13.
El 2026-11-17 se reforzó la limpieza de la referencia de retorno y su comprobación
al usarla, con dos recorridos de limpieza/cambio de cuenta. Pasan 80 pruebas
afectadas y controles/build; ambas pruebas de recorrido ya pasaban antes del
refuerzo, por lo que no se presentan como reproducción de un fallo visible.
Registro y seguimiento técnico en tareas §14.
El seguimiento concluyó sin hallazgos pendientes; confirmó la corrección del
texto accesible y el refuerzo de coherencia, sin atribuir un fallo visible no
reproducido. La revisión final del usuario sigue pendiente.

## Menú hamburguesa — 2026-11-17

Por solicitud del usuario, el panel de navegación existente se abre desde el
header también en escritorio. Se retira el lateral fijo y el contenido utiliza
el ancho disponible. [Mediciones y recorridos](menu.json): desarrollo/preview,
320, 360, 768, 1100, 1280 y 1600 px, doce mediciones sin solapamientos de zonas
del header ni desbordamiento horizontal; disparador de 44 × 44 px y panel
dentro del viewport. Cero errores de página.

Ensayo Chromium con cuentas ficticias del entorno aislado: Tab/Mayús+Tab,
Escape y foco de regreso, cierre visible, clic fuera, clic dentro conservado,
persistencia abierto al cambiar de móvil a escritorio, navegación a Inicio y
perfil con desbloqueo del scroll, y retiro de resultados de búsqueda al abrir
el menú. Dos intentos detectaron una expectativa incorrecta del ensayo sobre
foco al navegar a Inicio; corregida al título del destino, sin cambiar la app.
Ejecución completa posterior correcta. Pasan 81 pruebas frontend afectadas,
lint, formato, tipos y build; alcance e intentos en tareas §15. No se acredita
lector de pantalla, teléfono físico ni otros navegadores.

Capturas: panel abierto en [escritorio](menu-dev-1280-open.png) y
[móvil](menu-dev-360-open.png); header cerrado en
[escritorio](menu-dev-1280-header.png) y [móvil](menu-dev-360-header.png).
Equivalentes compilados: [escritorio abierto](menu-preview-1280-open.png),
[móvil abierto](menu-preview-360-open.png), [header escritorio](menu-preview-1280-header.png)
y [header móvil](menu-preview-360-header.png). Revisión final del usuario pendiente.
Seguimiento independiente del rol `technical-reviewer` sin hallazgos ni bloqueos;
inspeccionó la evidencia sin ejecutar controles ni modificar archivos. Entorno
aislado detenido después del ensayo; servicios habituales conservados.

## Animación de apertura — 2026-11-17

[Ocho estados](menu-motion.json) en Chromium, desarrollo/preview, 360/1280 px,
movimiento normal/reducido. Entrada de 240 ms desde la izquierda, posición
inicial y media medidas pausando la animación y llegada comprobada después
de reanudarla. Sin animación con movimiento reducido. Reapertura y Escape
durante la entrada conservan cierre inmediato, foco y limpieza de scroll.
Sin desbordamientos ni errores de página. [Captura del punto medio](menu-motion-midpoint.png).

Formato CSS y build correctos. Dos preparaciones fallidas del script se
corrigieron antes del ensayo completo; detalle en tareas §16. No se repiten
suites para este cambio CSS ni se acredita otro navegador o teléfono físico.
Seguimiento independiente sin hallazgos ni bloqueos; las posiciones medidas
no acreditan fluidez en dispositivos físicos. Entorno aislado detenido.

## Indicadores compactos — 2026-11-17

[Mediciones](compact-indicators.json) del frontend real en Chromium a 320, 360,
768 y 1280 px. Todas las solicitudes API se interceptan con respuestas ficticias
en un contexto nuevo sin cookies; no se consulta el backend. Iconos de 48 × 48 px,
símbolos dentro del contenedor sin deformación, contador de medicamentos morado
y sin desbordamiento horizontal. Comprobados también cero con color y desconocido
sin recuento. Sin errores de página ni solicitudes inesperadas. Formato CSS y
build correctos; no se repiten suites por este ajuste visual.

Capturas de [escritorio](compact-indicators-1280.png) y
[móvil](compact-indicators-360.png), solo con datos ficticios. No acredita
integración backend, otros navegadores ni teléfonos físicos. Revisión y límites
en tareas §18.

## Iconos del resumen — 2026-11-17

[Mediciones](summary-icons.json) en Chromium del frontend real con API
interceptada y datos ficticios, sin acceso al backend. Cinco anchos a 320,
360, 768, 1100 y 1280 px, sin desbordamiento horizontal, errores de página o
solicitudes inesperadas. Seis iconos decorativos dentro de sus encabezados,
sin foco y con los nombres accesibles del título y tarjetas conservados.
Capturas de [escritorio](summary-icons-1280.png) y [móvil](summary-icons-360.png).
Lint, formato, tipos y build correctos; sin suites nuevas para iconos decorativos.
No acredita integración backend, lector de pantalla, otros navegadores o
dispositivos físicos. Registro y revisión en tareas §19.

## Tarjeta de bienestar — 2026-11-17

[Mediciones](wellness-card.json) del frontend real en Chromium, con API
interceptada y datos ficticios. Siete anchos: 320, 360, 600, 768, 1100, 1280
y 1600 px. La tarjeta ocupa el hueco junto a sangre desde 600 px y queda debajo
en móvil, con texto e ilustración sin solapamiento o desbordamiento. Imagen
local cargada, decorativa y sin controles. Sin errores o solicitudes inesperadas.
Lint, formato, tipos y build correctos; registro en tareas §20.

Capturas de tarjeta en [escritorio](wellness-card-1280.png) y
[móvil](wellness-card-360.png), y del grid completo en
[escritorio](wellness-grid-1280.png) y [móvil](wellness-grid-360.png).
Ilustración creada con herramienta integrada; procedencia y prompt en el
[inventario](../../../src/frontend/src/features/dashboard/assets/README.md#ilustración-de-bienestar--2026-11-17).
No acredita integración backend, otros navegadores o dispositivos físicos.

## Verificación previa al commit — 2026-11-17

Suite frontend completa: **302/302**, catorce archivos; lint, formato, tipos y
build correctos. La primera ejecución tuvo 301 correctas y una prueba de acceso
a Historial fallida porque esperaba la barra fija. Adaptada al recorrido del
menú desplegable y repetido el conjunto con éxito; detalle en tareas §21.
No se repitió backend, cuyo resultado anterior conserva su fecha y alcance.

```sh
docker compose run --rm frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm exec vitest run --maxWorkers=2 --reporter=default && pnpm build'
```

## Reproducción aislada

El [Compose](../../../tools/header_search_verification/compose.yaml) usa el
proyecto `medlink-feat019`, sin volúmenes de desarrollo. Su PostgreSQL/archivos
son efímeros; el seed exige base vacía y se ejecuta una sola vez. Las dos cuentas
de consulta parten con configuración completada para permanecer en el dashboard.
Puertos locales: desarrollo 5183 y preview 4183. Antes de ejecutar el navegador,
comprobar que API, desarrollo y build de preview estén disponibles.

```sh
docker compose -p medlink-feat019 -f tools/header_search_verification/compose.yaml up -d api ui preview
docker compose -p medlink-feat019 -f tools/header_search_verification/compose.yaml exec api python /verification/seed.py
```

El Playwright temporal anterior estaba incompleto. Se preparó **1.59.0** en
`/private/tmp/medlink019-browser`, sin modificar dependencias/lockfiles del
producto. Se reutilizó el Chromium headless ya instalado en el equipo.

```sh
npm install --prefix /private/tmp/medlink019-browser playwright@1.59.0 --ignore-scripts --no-audit --no-fund
MEDLINK_BROWSER_EXECUTABLE=/Users/nico/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell node tools/header_search_verification/browser.cjs /private/tmp/medlink019-browser/node_modules/playwright
docker compose -p medlink-feat019 -f tools/header_search_verification/compose.yaml exec api python /verification/availability.py
```

La ruta del ejecutable es específica del equipo; puede usarse un Chromium
compatible existente mediante esa variable. No se acredita teclado móvil real,
otros sistemas o navegadores ni restauración real desde BFCache. Los estados
visuales y mediciones de viewport pequeño no equivalen a pruebas en un teléfono.

Para detener solo este entorno:

```sh
docker compose -p medlink-feat019 -f tools/header_search_verification/compose.yaml stop
```

Los contenedores se conservan, pero sus bases/archivos tmpfs son efímeros y se
pierden al detenerlos; una siguiente ejecución requiere migrar y preparar otra
vez la base vacía. No se publica, integra o despliega el trabajo.

Al finalizar se ejecutó ese `stop` y se comprobó su término. El entorno habitual
de MEDLINK siguió iniciado; no se detuvieron sus servicios ni se tocaron sus datos.
