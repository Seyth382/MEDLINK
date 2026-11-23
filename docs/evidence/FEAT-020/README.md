# FEAT-020 — Evidencia de avatar de perfil elegible

Fecha: 2026-11-17. Implementación y verificación autorizadas por el usuario;
revisión final y cierre aprobados por el usuario el 2026-11-23; registro en
[tareas §14](../../../spec/features/FEAT-020-avatar-perfil/tasks.md#14-revisión-final-y-cierre--2026-11-23). Fuentes: [spec](../../../spec/features/FEAT-020-avatar-perfil/spec.md),
[plan](../../../spec/features/FEAT-020-avatar-perfil/plan.md) y
[tareas](../../../spec/features/FEAT-020-avatar-perfil/tasks.md).

## Entornos y controles

Código de producto sin dependencias o lockfiles nuevos. Backend Django/DRF
con PostgreSQL aislado de `compose.yaml`, nunca la base de desarrollo para
pytest. Ensayo real en el proyecto Compose independiente `medlink-feat020`,
puertos 5184 (desarrollo) y 4184 (preview), dos cuentas y antecedentes ficticios.
Volumen exclusivo `medlink-feat020_avatar-test-data`; no se borraron datos o
volúmenes operacionales ni se cargaron originales personales.

- Pruebas backend seleccionadas: **131 correctas**, incluidas avatar,
  migración nueva y migraciones históricas adaptadas.
- Suite frontend completa final: **321 correctas** en quince archivos, con dos
  procesos; lint, formato, tipos y build correctos.
- Tras ajustar la distribución móvil del icono predeterminado: **75 pruebas
  frontend afectadas correctas**, controles y build repetidos correctamente.
- Suite backend completa: **618 correctas**, Ruff, formato, check Django y
  comprobación de migraciones correctos. [Registro de tareas](../../../spec/features/FEAT-020-avatar-perfil/tasks.md#8-evidencia-de-implementación--2026-11-17).

[controls.json](controls.json) conserva resúmenes de las corridas. Tras verificar
el plan local —solo `profiles.0005_profile_avatar` pendiente— se aplicó esa
migración aditiva al entorno local existente y pasó `migrate --check`, sin
leer datos personales ni usarlos en las pruebas.

Comandos ejecutados desde la raíz, con salidas completas temporales en
`/private/tmp/medlink020-*.log` (no necesarios para usar la aplicación):

```sh
docker compose --profile test run --rm --no-deps tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q'
docker compose run --rm --no-deps frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm exec vitest run --maxWorkers=2 --reporter=dot && pnpm build'
docker compose run --rm --no-deps frontend sh -c 'pnpm exec prettier --write src/features/profile/ProfilePage.tsx src/features/profile/profile.css && pnpm lint && pnpm format:check && pnpm typecheck && pnpm exec vitest run src/features/profile/ProfilePage.test.tsx src/features/profile/avatarApi.test.ts src/features/dashboard/DashboardPage.test.tsx --maxWorkers=2 --reporter=dot && pnpm build'
```

Las nuevas pruebas de backend cubren catálogo, tipos estrictos, sesión/CSRF,
aislamiento, repetición compatible/incompatible, versiones independientes,
rollback, restricciones, proyecciones privadas y dos conexiones concurrentes.
La migración se comprueba desde `profiles.0004`, conservando datos/revisiones
y cuentas sin perfil. Se adaptaron dos comparaciones históricas para contemplar
el campo neutro añadido; no se cambiaron sus expectativas previas.

Frontend comprueba cuatro elecciones, borrador, guardar, cancelar y decisiones
de salida, restablecimiento, header confirmado, errores, respuesta perdida antes
y después de guardar, recuperación fallida, conflicto, CSRF, sesión rechazada,
cuenta distinta, navegación tardía y `pagehide`. El parser rechaza avatar
ausente/inválido en GET y respuestas de comandos, incluido el ofrecimiento.

## Ensayo real, presentación y persistencia

[integration.json](integration.json) registra Chromium **158.0.8127.18**,
ocho mediciones de ancho, cuatro grupos de recorridos y dos grupos de controles
de API, con **cero errores JavaScript**. [browser.cjs](../../../tools/avatar_verification/browser.cjs)
usa Playwright temporal ya disponible, sin añadir una dependencia al producto.

Desarrollo y preview recorrieron las cuatro variantes, vista previa sin
escritura, guardado, header, recarga, selección con flechas/foco y descarte.
Restablecer recuperó la silueta. Búsqueda y menú siguieron operables. No se
crearon entradas en `localStorage` o `sessionStorage`.

Dos sesiones reales del mismo titular causaron 409 al guardar una versión
anterior: se conservó el borrador, se bloqueó guardar y se recuperó explícitamente
la elección vigente. El guardado sin conexión y su reconciliación fallida
mantuvieron bloqueo hasta consultar/revisar; después se guardó Doctora y se
recuperó al cerrar/abrir sesión. Otra cuenta mantuvo el icono predeterminado.
Profesión, salud y cuestionario quedaron iguales a su snapshot inicial.

Capturas inspeccionadas a 360 y 1280 px, sin desbordamiento horizontal:

| Vista | Desarrollo | Preview |
|---|---|---|
| Selector, escritorio | [1280 px](selector-dev-1280.png) | [1280 px](selector-preview-1280.png) |
| Selector, móvil | [360 px](selector-dev-360.png) | [360 px](selector-preview-360.png) |
| Header, escritorio | [1280 px](header-dev-1280.png) | [1280 px](header-preview-1280.png) |
| Header, móvil | [360 px](header-dev-360.png) | [360 px](header-preview-360.png) |

También se conserva [el conflicto entre sesiones](conflict.png). Los dibujos
son SVG locales de cabeza/cabello/ropa; Doctor/Doctora incluyen bata y
estetoscopio. La opción predeterminada ocupa una fila completa para mantener
su texto legible en móvil. La selección tiene texto, radio, borde y foco;
el SVG del header es decorativo dentro del enlace accesible «Mi perfil».

[persistence.json](persistence.json) contiene los dos snapshots ficticios
antes/después y `equal: true`. Se recrearon base, API, desarrollo y preview
conservando exclusivamente el volumen de este proyecto aislado:

```sh
docker compose -p medlink-feat020 -f tools/avatar_verification/compose.yaml up -d test-db api ui preview
docker compose -p medlink-feat020 -f tools/avatar_verification/compose.yaml exec -T api python /verification/seed.py
MEDLINK_BROWSER_EXECUTABLE=/Users/nico/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell node tools/avatar_verification/browser.cjs /private/tmp/medlink019-browser/node_modules/playwright
docker compose -p medlink-feat020 -f tools/avatar_verification/compose.yaml exec -T api python /verification/persistence.py before
docker compose -p medlink-feat020 -f tools/avatar_verification/compose.yaml up -d --force-recreate test-db api ui preview
docker compose -p medlink-feat020 -f tools/avatar_verification/compose.yaml exec -T api python /verification/persistence.py after
```

`seed.py` requiere la base vacía y se ejecuta una sola vez; repetir el ensayo
no requiere repetir la preparación. La recreación no elimina el volumen.

## Intentos fallidos y límites

- La primera corrida de Perfiles tuvo 262 pruebas correctas y una comparación
  histórica fallida por el nuevo campo `avatar`. Se adaptó junto con la
  comparación histórica de profesión y se verificaron las migraciones.
- El primer typecheck de las pruebas nuevas rechazó `exact` en consultas
  `ByRole` de Testing Library. Se retiró esa opción; los nombres de cadena
  conservan su coincidencia exacta por defecto.
- La invocación `pnpm test -- rutas` no filtró la suite y ejecutó los quince
  archivos con quince procesos: 314 pruebas correctas y cinco fallidas. Dos
  errores observados fueron esperas agotadas con Historial/Informes aún
  cargando. La repetición mediante `pnpm exec vitest run --maxWorkers=2` pasó
  las 319, sin modificar esas pantallas o sus pruebas. La suite final pasó
  321 después de añadir dos casos de respuesta tardía ante otra cuenta/logout. La presión del entorno
  es una explicación posible, no un diagnóstico demostrado.
- El primer ensayo de navegador agotó una espera del header tras descartar
  cambios en preview. No se acreditó una causa de producto. El recorrido
  completo posterior pasó con diagnóstico adicional; no se atribuye ese éxito
  al ajuste de distribución móvil, que responde a una observación visual distinta.

Compatibilidad comprobada: macOS/Chromium en desarrollo y preview a los anchos
indicados. No acredita dispositivos físicos, lectores de pantalla, Windows o
la matriz de navegadores diferida del proyecto. No hay actualización en vivo
entre pestañas. No se enviaron documentos a terceros ni se publicó/desplegó.
La revisión independiente de código terminó sin hallazgos ni bloqueos;
informe en tareas §9. El revisor inspeccionó fuentes/evidencia y no ejecutó
las comprobaciones. 15/16 tareas completadas; el cierre requiere revisión
final del usuario.

## Pulido posterior de las tarjetas del perfil

El 2026-11-17 el usuario solicita retirar los mensajes repetidos de declaración
y fecha. Eliminado ese bloque de `Review`, tanto en Mi perfil como en la revisión
del cuestionario, conservando el aviso general único, respuestas y metadatos
en el contrato privado. La captura personal aportada no se copia al repositorio;
se usan exclusivamente las cuentas ficticias del ensayo existente.

Pasaron **64 pruebas de ProfilePage**, lint, formato, tipos y build:

```sh
docker compose run --rm --no-deps frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm exec vitest run src/features/profile/ProfilePage.test.tsx --maxWorkers=2 --reporter=dot && pnpm build'
```

[profile-cleanup.json](profile-cleanup.json) registra cuatro mediciones sin
desbordamiento o errores JavaScript, siete tarjetas/siete controles de edición,
cero fechas/líneas repetidas y un aviso general. La API conserva los metadatos
guardados. Capturas de [desarrollo a 1280](profile-cleanup-dev-1280.png),
[desarrollo a 360](profile-cleanup-dev-360.png),
[preview a 1280](profile-cleanup-preview-1280.png) y
[preview a 360](profile-cleanup-preview-360.png). Comprobación mediante script
temporal `/private/tmp/medlink020-profile-cleanup.cjs`, con el Chromium y
Playwright ya usados; sin nuevas dependencias.

Las 618 pruebas backend y 321 frontend completas corresponden a la entrega
anterior al pulido; para esta eliminación visual se ejecutaron los controles
y pruebas afectados indicados arriba. Seguimiento independiente en tareas §10.
El seguimiento terminó sin hallazgos ni bloqueos; el revisor inspeccionó la
comparación acotada, pruebas, controles, documentación y capturas sin ejecutar
comprobaciones o modificar archivos. Revisión final y cierre siguen pendientes.

## Ficha personal de salud — 2026-11-18

Rediseño visual solicitado directamente por el usuario: una sola hoja en Mi
perfil, con cabecera/avatar, datos personales y antecedentes en filas. Se
conservan siete controles de edición con nombres accesibles, cambio de avatar
y opciones de usuario/visibilidad/vista previa al pie. El cuestionario conserva
su composición; no cambian datos, contratos, permisos o dependencias.

Pasaron **109 pruebas** de las pantallas afectadas (perfil, búsqueda y
visibilidad), lint, formato, tipos y build. Comando final ejecutado:

```sh
docker compose run --rm --no-deps frontend sh -c 'pnpm exec prettier --write src/features/profile/ProfilePage.tsx src/features/profile/profile.css && pnpm lint && pnpm format:check && pnpm typecheck && pnpm exec vitest run src/features/profile/ProfilePage.test.tsx src/features/profile/VisibilityPage.test.tsx src/features/profile/DiscoveryPage.test.tsx --maxWorkers=2 --reporter=dot && pnpm build'
```

La comprobación inicial del diseño también pasó las 64 pruebas de ProfilePage.
No se repiten backend o suites completas anteriores por este cambio visual.

[sheet.json](sheet.json) registra seis mediciones de Chromium en el entorno
aislado, sin desbordamiento o errores JavaScript: ficha única, siete filas sin
redondeado individual y siete controles de edición. En desarrollo y preview
se verificaron edición con teclado/cancelación, usuario, visibilidad, vista
previa y avatar. El snapshot ficticio real es igual antes/después. Los escenarios
de textos largos y datos ausentes son respuestas de lectura simuladas en
Playwright; no acreditan nuevos cambios de backend ni guardan datos.

Capturas: [escritorio](sheet-dev-1280.png), [móvil](sheet-dev-360.png),
[preview escritorio](sheet-preview-1280.png), [preview móvil](sheet-preview-360.png),
[textos largos y veinte entradas](sheet-long-360.png) y
[datos ausentes](sheet-empty-360.png). Las referencias personales del usuario
no se incorporan al repositorio. Script temporal reproducible de la comprobación:
`/private/tmp/medlink020-sheet.cjs`; salidas en
`/private/tmp/medlink020-sheet-checks.log` y `medlink020-sheet-browser.log`.
Seguimiento independiente y estado en tareas §11.
El revisor no identificó defectos funcionales y señaló una descripción antigua
de distribución en dos columnas en el módulo de Perfiles. Corregida para
identificarla como histórica y describir la ficha vigente. No se repiten pruebas
de aplicación por esa corrección documental.
Seguimiento documental independiente confirmó REV-SHEET-01 resuelto, sin
observaciones pendientes; no aprueba el cierre de la feature.

## Listas sin rótulo redundante — 2026-11-18

Solicitud directa del usuario: omitir «Información ingresada» y leer las entradas
directamente. Cambio acotado en `SectionReview`, compartido por Mi perfil y la
revisión del cuestionario; los estados sin datos conservan sus textos.

Pasaron **64 pruebas existentes de ProfilePage**, lint, formato, tipos y build:

```sh
docker compose run --rm --no-deps frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm exec vitest run src/features/profile/ProfilePage.test.tsx --maxWorkers=2 --reporter=dot && pnpm build'
```

[provided-label.json](provided-label.json) registra cuatro mediciones a
360/1280 px en desarrollo/preview, sin desbordamiento o errores JavaScript.
Lecturas simuladas incluyen alergias, condición y medicamento ficticios,
terapias negativas y sangre desconocida: cuatro entradas visibles y cero
rótulos redundantes. Revisión del cuestionario verificada en ambos entornos;
snapshot ficticio real conservado tras el ensayo. No se modifican datos de
servidor ni se usan los datos de la captura personal.

Capturas: [desarrollo 1280](provided-label-dev-1280.png),
[desarrollo 360](provided-label-dev-360.png),
[preview 1280](provided-label-preview-1280.png) y
[preview 360](provided-label-preview-360.png). Script temporal:
`/private/tmp/medlink020-provided-label.cjs`; logs de controles y navegador
en `/private/tmp/medlink020-provided-label*.log`. Seguimiento en tareas §12.
Revisión independiente completada sin hallazgos ni bloqueos, por inspección
de la comparación acotada, evidencia y controles; no ejecutó comprobaciones
ni concede cierre de la feature.
