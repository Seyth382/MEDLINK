# FEAT-023 — Evidencia de implementación

Comprobaciones del 2026-11-28 con cuentas, credenciales y respuestas ficticias.
La [especificación](../../../spec/features/FEAT-023-medicamentos-otros-tratamientos/spec.md)
define los seis criterios de aceptación.

## Backend

- En PostgreSQL aislado, la suite de perfiles pasó 318 pruebas. Incluye la
  migración desde `profiles.0005` con dos perfiles del esquema anterior,
  conservación del marcador de avance y de la revisión histórica, orden y UUID
  de las entradas, preferencias de visibilidad y guardado individual posterior.
- Se comprobaron dos escrituras aisladas con conexiones concurrentes, conflicto
  entre dos ediciones de la misma categoría y rechazo de reutilización de la
  operación en otro recorrido. Con sesiones y CSRF reales se verificaron ambos
  editores y ambas combinaciones de visibilidad con una segunda cuenta.
- El cliente anterior recibe `profile_refresh_required` (409) antes de leer o
  escribir el perfil. Las pruebas incluyen un formulario combinado, un paso
  vigente y las demás escrituras que devuelven el perfil completo. El intento
  antiguo conserva respuestas, revisiones y avance.
- La primera ejecución obtuvo 317 correctas y un fallo en la preparación de la
  prueba de migración. Su fila ficticia de preferencias carecía de fecha y
  operación. Se completó ese dato y la repetición de perfiles pasó 318 pruebas.
- Tras evitar la escritura redundante de la fila de perfil cuando se guarda desde
  un editor, se repitieron Ruff, Django check, verificación de migraciones y las
  siete pruebas específicas de guardado, concurrencia, migración y contrato.

```sh
docker compose -p medlink-feat023 --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest apps/profiles/tests -q'
docker compose -p medlink-feat023 --profile test run --rm tests pytest apps/profiles/tests/test_profile.py apps/profiles/tests/test_declared_treatment_migration.py -k 'treatment or category or categories or split_schema or old_client' -q
```

## Frontend antes del ajuste de Inicio

Lint, formato, tipos y build correctos. Las 359 pruebas frontend incluyen
guardado y salto individual, reanudación con marcadores nuevos y antiguo,
editores para una cuenta completada, recuperación tras perder una respuesta,
aviso de recarga, destinos de Inicio y etiquetas de visibilidad.

```sh
docker compose exec -T frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm exec vitest run --maxWorkers=1 && pnpm build'
```

## Navegador antes del ajuste de Inicio

Chromium 158.0.8127.18, a 360 y 1280 px, con login, API y PostgreSQL del
proyecto aislado `medlink-feat023-web`. Se comprobaron las cinco tarjetas de
Inicio, el clic en la tarjeta completa, el foco y activación con Tab y Enter,
el toque móvil de ambos accesos y las dos filas del perfil. Los textos blancos
sobre morado y verde tuvieron contraste de 5,26:1 y 4,98:1, respectivamente.
Los recorridos comprobados no tuvieron desbordamiento horizontal.

El perfil anterior abrió ambos editores con sus respuestas previas. Se
confirmó una corrección de Medicamentos que conservó el UUID de la entrada,
la otra categoría y la posición del cuestionario. El enlace anterior volvió a
Mi perfil y el cuestionario retomó en Grupo sanguíneo. La cuenta móvil guardó
Medicamentos, saltó Otros tratamientos y, al recargar, abrió Otros tratamientos.
Luego guardó ese segundo paso y vio ambas filas en revisión. Una lectura sin
cabecera de contrato recibió el 409 previsto.

Una repetición del ensayo recibió un 403 de CSRF al ingresar. La
automatización preparó la cookie antes de cargar el formulario y completó el
recorrido con login y API reales.

- [Inicio en escritorio antes del ajuste](inicio-escritorio.png).
- [Filas de Mi perfil en escritorio](perfil-escritorio.png).
- [Pregunta de Medicamentos en móvil](cuestionario-medicamentos-360.png).
- [Pregunta de Otros tratamientos en móvil](cuestionario-otros-tratamientos-360.png).

La evidencia backend cubre la suite de perfiles. El recorrido visual abarca
Chromium y los tamaños indicados.

En desarrollo local quedó aplicada la migración `profiles.0006`. La
verificación de migraciones terminó correctamente y se confirmó HTTP 200
para Inicio con petición HTML y para el estado de sesión de la API.

## Ajuste de Inicio

El usuario solicitó mostrar Otros tratamientos dentro del Resumen de salud
de Inicio. Pasaron 94 pruebas de Inicio, su proyección y Mi perfil, junto con
lint, formato, tipos y build. En Chromium con una cuenta ficticia se comprobaron
las cuatro tarjetas superiores, los datos de Otros tratamientos en el resumen,
el acceso a Medicamentos con teclado y toque, y el editor de Otros tratamientos
desde Mi perfil. Los anchos de 360 y 1280 px no desbordaron horizontalmente.
[Inicio en escritorio tras el ajuste](inicio-resumen-escritorio.png).

## Regresión de cierre de FEAT-022 y FEAT-023

El 2026-11-28 pasaron 324 pruebas de Exámenes y perfiles en PostgreSQL aislado,
con Ruff, verificación de formato, Django check y comprobación de migraciones.
Pasaron las 358 pruebas del frontend, lint, formato, tipos y build. Los
resultados corresponden al código reunido de ambas features antes de publicar.

```sh
docker compose -p medlink-cierre-022-023 --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest apps/health/tests/test_exams.py apps/profiles/tests -q'
docker compose exec -T frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm exec vitest run --maxWorkers=1 && pnpm build'
```

La aprobación final quedó registrada en las tareas de
[FEAT-022](../../../spec/features/FEAT-022-ventana-examenes/tasks.md#10-revisión-final-y-cierre--2026-11-28)
y [FEAT-023](../../../spec/features/FEAT-023-medicamentos-otros-tratamientos/tasks.md#9-revisión-final-y-cierre--2026-11-28).
