# FEAT-021 — Evidencia de historial por tratamientos

Comprobaciones del 2026-11-23. El proyecto Compose `medlink-feat021` se
usó para las suites, y `medlink-feat021-browser` para el recorrido con
PostgreSQL y originales ficticios. La segunda instancia usó volúmenes propios
y puertos 5186 para desarrollo y 4186 para preview.

## Suites

La regresión inicial de Historial y tratamientos pasó 22 pruebas backend en
PostgreSQL. Incluyó migración desde Salud 0004, dos conexiones concurrentes,
recuento y página tras un cambio intercalado, validación, sesión, CSRF,
pertenencia múltiple y proyecciones de resultados e informes.

- Backend. 624 pruebas en la suite completa, con Ruff, configuración de
  Django y coherencia de migraciones correctos. Tras ampliar la evidencia
  de migración y original inaccesible pasaron las 7 pruebas temáticas.
  La base del ensayo de navegador pasó `migrate --check`.
- Frontend. 327 pruebas en la suite completa, con formato, tipos, lint
  y build correctos. Después de reforzar las comprobaciones de cuenta y
  salida de página pasaron 23 pruebas de Historial, tipos y lint.
- Seguimiento de la revisión. Pasaron 79 pruebas de Salud e Informes en
  PostgreSQL y las 23 de Historial en frontend. Se repitieron Ruff,
  comprobación Django, coherencia de migraciones, formato, tipos, lint
  y build para los cambios de paginación y foco.

En la instancia local de desarrollo, `migrate --plan` mostró únicamente
Salud 0005. Se aplicó esa migración aditiva y pasó `migrate --check`. Las
suites y el recorrido de Chromium se ejecutaron con datos ficticios aparte.

Comandos de las suites desde la raíz, con el proyecto de pruebas aislado:

```sh
docker compose -p medlink-feat021 --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q'
docker compose -p medlink-feat021 run --rm --no-deps frontend sh -c 'pnpm format:check && pnpm typecheck && pnpm lint && pnpm exec vitest run --maxWorkers=2 && pnpm build'
```

## Recorrido de navegador

[Mediciones](browser.json) de Chromium 158.0.8127.18 a 360 y 1280 px en
desarrollo y preview. Ocho comprobaciones de ancho del índice y el detalle
con nombres largos. Se comprobó foco de encabezado, activación por teclado,
creación, pertenencia a varios tratamientos, consulta tras recarga y nueva
sesión, asociación desde «Sin tratamiento», retiro, navegación de vuelta a
la cronología, descarga de PDF y acceso a resultados e informe aceptado.
El seguimiento repitió los cuatro recorridos con Enter y Tab. El JSON
registra los destinos del foco al abrir, cancelar y guardar formularios,
al cerrar selectores y al retirar un vínculo.
[Recuperación con teclado](focus-recovery.json) comprobó otra salida a
360 px. Tras interrumpir de manera controlada la creación y la primera
consulta, «Comprobar el cambio» obtuvo la respuesta real de recurso
ausente y devolvió el foco al nombre del tratamiento.
Una segunda cuenta con el documento compartido recibió un error al abrir el
tratamiento directo y solo encontró sus propios archivos sin asignar.
Las capturas contienen únicamente datos ficticios.

| Vista | Desarrollo, 360 px | Preview, 1280 px |
|---|---|---|
| Índice | [Captura](indice-dev-360.png) | [Captura](indice-preview-1280.png) |
| Detalle | [Captura](detalle-dev-360.png) | [Captura](detalle-preview-1280.png) |

El ensayo se corrigió al usar el paquete Playwright incluido en el entorno,
marcar como omitida la configuración inicial de las cuentas ficticias y
crear las sesiones mediante el endpoint de acceso. Los intentos previos
encontraron un paquete temporal incompleto y esperas en el acceso o el menú
del dashboard. La corrida final completó los cuatro recorridos y el
aislamiento. El ensayo cubre Chromium en macOS.

## Cuadrícula de tratamientos — 2026-11-23

Pasaron las 23 pruebas de Historial, el formato, tipos, lint y build. Se
comprobó la vista en Chromium 158 a 360 y 1280 px, en desarrollo y preview.
Siete tratamientos ficticios por vista. La cuadrícula tiene dos columnas a
360 px y cuatro a 1280 px, sin desbordamiento. Las tarjetas conservan el
cuadrado cuando cabe el nombre y ganan altura para mostrar los textos largos.
Se verificaron dos nombres con el mismo inicio y finales distintos. Se abrió el detalle por toque o clic fuera del texto,
también con Enter, y se verificó el regreso al índice.

[Mediciones](cuadricula.json) · [Móvil](cuadricula-360.png) ·
[Escritorio](cuadricula-1280.png).

## Color por tratamiento — 2026-11-23

La suite afectada de Salud e Informes pasó 87 pruebas en PostgreSQL.
Ruff, comprobación de Django y coherencia de migraciones pasaron.
Se comprobó Salud 0006 con tratamientos previos, huellas de alta y vínculos.
La primera comprobación de tipos frontend detectó una opción no admitida
por la biblioteca de pruebas. Se corrigió la consulta. Pasaron 332 pruebas
de frontend, controles y build. El ajuste final del selector también pasó
las 27 pruebas de Historial, formato, lint y build.

En la instancia local, el plan solo contenía Salud 0006, que añade la
preferencia con valor neutro y su restricción. Se aplicó esa migración
y pasó `migrate --check`. Los recorridos usaron la instancia ficticia.

[Mediciones de Chromium](colores.json) en cuatro recorridos de desarrollo y
preview a 360 y 1280 px. Se usaron cuentas y documentos ficticios en Compose
aislado. Se recorrieron los seis colores con flechas, se comprobó el foco
al abrir y cerrar, y se verificaron cancelación, recarga, nueva sesión y
conservación del documento y color de otro tratamiento. Los contrastes
mínimos medidos fueron 5,74:1 para texto y 9,38:1 para indicadores de
selección y foco, con el fondo adyacente más desfavorable de cada medición.

[Selector en móvil](selector-color-360.png) ·
[Tarjetas en escritorio](tarjetas-color-1280.png).

El seguimiento de la revisión simuló un cambio concurrente entre dos
lecturas. También comprobó el descarte del borrador al cambiar o
perder la sesión y la recuperación de una edición cuya respuesta se perdió.
En PostgreSQL, la prueba de CSRF inicia sesión por la API y confirma que
el rechazo conserva el color y la versión. En Chromium, se demoró un POST
sin token tras un inicio de sesión real. El backend respondió `403 csrf_failed`,
la interfaz conservó el color anterior y devolvió el foco a la opción elegida.
El reintento explícito con Enter guardó el nuevo color y devolvió el foco a
«Cambiar color». [Resultado del rechazo en Chromium](rechazo-color.json).

Tras las correcciones, volvieron a pasar las 87 pruebas de Salud e Informes
y los controles del backend. Una corrida de frontend con concurrencia
predeterminada agotó tiempos de espera en varias suites. La corrida final
con `pnpm test --maxWorkers=2` pasó las 336 pruebas en 16 archivos, incluidas
31 de Historial. Pasaron también lint, formato, tipos y build.

## Selector compacto y guardado al elegir — 2026-11-23

Pasaron 337 pruebas de frontend en 16 archivos, incluidas las 32 de
Historial, además de lint, formato, tipos y build. Las regresiones cubren
el bloqueo tras un conflicto y una comprobación fallida, la recuperación
sin reenviar el cambio, el rechazo con retorno de foco y el nuevo envío
con la versión recuperada tras otra selección. Si una primera lectura
recupera el color y el refresco posterior falla, el círculo conserva ese
color y el foco va al botón «Consultar de nuevo».

En Chromium con datos ficticios, a 360 y 1280 px, el círculo midió 44 por
44 px y abrió cinco alternativas. Enter, Espacio, Tab y Escape permitieron
abrir, elegir, recorrer y cerrar. Abrir, recorrer y cerrar emitió cero
escrituras. Durante el alta, elegir emitió cero escrituras hasta crear.
En el detalle, se observó un POST por elección. Se confirmó persistencia
tras recarga y nueva sesión. Los mínimos medidos fueron 12,22:1 para texto,
3,87:1 para muestras y 9,50:1 para el foco probado.

[Mediciones](selector-compacto.json) · [Móvil](selector-compacto-360.png) ·
[Escritorio](selector-compacto-1280.png).

El seguimiento en Chromium reprodujo un 409 con dos sesiones de una
cuenta ficticia y simuló un 503 durante el refresco posterior. El círculo
mantuvo el color recuperado. «Consultar de nuevo» recibió el foco y solo
leyó el detalle. Al elegir otra vez con Enter, se guardó con la versión
vigente y el foco volvió al círculo. [Medición](recuperacion-selector-compacto.json).

En el ajuste visual posterior, Chromium a 360 y 1280 px mostró el ícono de
paleta de 24 por 24 px dentro del botón de 44 por 44 px. Se comprobaron
el nombre accesible, el cambio de tinte, el teclado y la persistencia.
Pasaron las 32 pruebas de Historial, lint, formato, tipos y build.
