# MEDLINK

Aplicación de historial médico personal. La implementación actual corresponde a
[FEAT-001](spec/features/FEAT-001-inicializacion-frontend/spec.md): una base de
frontend independiente con una página inicial en español. Su alcance y las
capacidades futuras están en la [misión](spec/constitution/mission.md).

## Requisitos

- Node.js **24.22.1**, de la [distribución oficial](https://nodejs.org/dist/v24.22.1/).
  Para preparar los equipos se puede utilizar el instalador oficial de macOS o
  Windows. La verificación de esta base utilizó binarios oficiales temporales;
  no requiere una instalación global como condición de cierre.
- pnpm **12.15.0**. Instalar esta versión con npm, según la
  [guía oficial](https://pnpm.io/installation): `npm install --global pnpm@12.15.0`.
  npm se usa únicamente para preparar pnpm; las dependencias del proyecto se
  gestionan con pnpm.

Comprobar `node --version` y `pnpm --version` antes de instalar. El manifiesto y
`.npmrc` rechazan versiones de entorno distintas. No se requiere backend,
PostgreSQL, Docker, variables de entorno ni credenciales para esta feature.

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
React con `StrictMode`, importa `App` mediante el alias `@/` y carga el CSS global.
`App` presenta el contenido mínimo mediante un elemento `main` y un encabezado
principal, con utilidades Tailwind que ajustan márgenes y tipografía al ancho.

`vite.config.ts` integra los plugins oficiales de React y Tailwind y resuelve
`@/` al directorio `src/` mediante una URL absoluta portable. Vitest reutiliza esa
configuración; `src/test/setup.ts` añade aserciones de DOM y limpieza entre pruebas.
`App.test.tsx` comprueba la identidad y el alcance comunicado de la versión inicial.
jsdom no verifica la disposición visual ni sustituye un navegador real.

`tsconfig.app.json` comprueba aplicación y pruebas; `tsconfig.node.json`, la
configuración de herramientas, incluido ESLint. Ambos heredan las opciones
estrictas de `tsconfig.json`. Las versiones exactas directas están en
`package.json`; `pnpm-lock.yaml` conserva la resolución completa. No regenerar el
lockfile para una instalación habitual. `.gitignore` excluye dependencias,
distribuciones, archivos locales y secretos, y `.gitattributes` establece LF.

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
hasta las primeras pantallas y recorridos funcionales. La instalación global
con instaladores específicos tampoco condiciona el cierre de la inicialización.
Los criterios vigentes están cubiertos por la evidencia registrada; queda la
revisión final del usuario, como refleja el [roadmap](spec/constitution/roadmap.md).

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
