# FEAT-001 — Plan técnico de inicialización del frontend

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-10-26.
Aprobación del documento completo: Usuario, 2026-10-26.
Última actualización: 2026-10-27.
Ajuste derivado de la reducción de alcance aprobada por el usuario, 2026-10-27.

## 1. Base y decisiones

Implementar la [especificación aprobada](spec.md) mediante un proyecto Vite
independiente en `src/frontend/`, siguiendo el [stack](../../constitution/tech-stack.md),
la [arquitectura](../../constitution/architecture.md) y las
[convenciones](../../constitution/conventions.md). El alcance y los criterios
de aceptación permanecen en la especificación.

El usuario confirmó el 2026-10-26:

- **jsdom** como entorno DOM de las pruebas de componentes: simula las API
  necesarias para probar React desde Node.js; no verifica la disposición visual.
- **Instaladores oficiales de Node.js y pnpm con versión fija**, sin añadir
  un gestor de versiones de Node.js.

El 2026-10-27 el usuario aprobó que el uso de esos instaladores no condicione
el cierre: se admite el entorno temporal con las versiones fijadas utilizado
en la evidencia. La instalación global sigue siendo una opción de preparación
del equipo; no se incorpora un gestor de versiones ni se cambian dependencias.

La revisión de este plan sigue el flujo de [AGENTS.md](../../../AGENTS.md).

## 2. Versiones de partida

Selección documental del 2026-10-26, dentro de las líneas aprobadas. La instalación
y comprobación conjunta durante la implementación se registran en
[las tareas](tasks.md#7-evidencia-de-implementación), distinguiendo los resultados
del entorno disponible y las verificaciones pendientes.

| Grupo | Versiones seleccionadas | Referencia primaria |
|---|---|---|
| Entorno | Node.js 24.22.1; pnpm 12.15.0. | [Node.js](https://nodejs.org/en/download), [pnpm publicado](https://registry.npmjs.org/pnpm/latest). |
| React | React y React DOM 19.3.1. | [Release](https://github.com/react/react/releases/tag/v19.3.1). |
| Compilación | TypeScript 6.0.3; Vite 8.3.3; `@vitejs/plugin-react` 6.1.2. | [TypeScript](https://github.com/microsoft/TypeScript/releases/tag/v6.0.3), [Vite](https://github.com/vitejs/vite/blob/v8.3.3/packages/vite/package.json), [plugin React](https://github.com/vitejs/vite-plugin-react/releases/tag/plugin-react%406.1.2). |
| Estilos | Tailwind CSS y `@tailwindcss/vite` 4.3.3. | [Plugin publicado](https://github.com/tailwindlabs/tailwindcss/blob/v4.3.3/packages/%40tailwindcss-vite/package.json), [integración oficial](https://tailwindcss.com/docs/installation/using-vite). |
| Pruebas | Vitest 5.0.5; React Testing Library 16.3.3; jsdom 30.1.3. | [Vitest](https://github.com/vitest-dev/vitest/releases/tag/v5.0.5), [Testing Library](https://github.com/testing-library/react-testing-library/releases/tag/v16.3.3), [jsdom](https://github.com/jsdom/jsdom/releases/tag/v30.1.3). |
| Calidad | ESLint 10.13.0; typescript-eslint 8.72.0; Prettier 3.9.10. | [ESLint](https://eslint.org/blog/2026/10/eslint-v10.13.0-released/), [typescript-eslint](https://github.com/typescript-eslint/typescript-eslint/releases/tag/v8.72.0), [Prettier](https://github.com/prettier/prettier/releases/tag/3.9.10). |

Los paquetes auxiliares de tipos, reglas y Testing Library se fijarán en el
manifiesto con versiones estables compatibles al resolver las dependencias;
el lockfile conservará la resolución exacta completa. No usar generadores con
`latest` que puedan introducir otras líneas de versión. Una incompatibilidad
se resolverá antes de continuar; salir del stack aprobado requiere revisión.

## 3. Secuencia técnica

### 1. Establecer el entorno reproducible

Preparar un paquete privado en `src/frontend/`, con ESM, el formato estándar
de módulos JavaScript. Declarar Node.js y pnpm en el manifiesto y fijar pnpm
en `packageManager`, conforme a su
[documentación](https://pnpm.io/package_json). Utilizar las versiones fijadas,
con una distribución oficial de Node.js y npm únicamente para instalar pnpm,
siguiendo su [guía](https://pnpm.io/installation). Se admite un entorno temporal
con binarios oficiales; no es obligatorio modificar la instalación global.

Separar React/React DOM de las dependencias de desarrollo. Crear el lockfile
de pnpm y comprobar una instalación que no lo modifique en el entorno disponible.
Usar scripts portables entre macOS y PowerShell; excluir dependencias, salidas
y archivos locales mediante las reglas de Git correspondientes.

### 2. Montar la entrada y la configuración compartida

Crear `index.html`, `src/main.tsx` y `src/app/App.tsx`, con el CSS global junto
a la configuración de la aplicación. La entrada montará el componente raíz
mediante React DOM y cargará el CSS procesado por el plugin oficial de Tailwind.
El plugin React de Vite proporcionará la actualización durante desarrollo.

Separar la configuración TypeScript de la aplicación y de las herramientas,
manteniendo modo estricto y comprobación sin emitir JavaScript. Configurar `@/`
en TypeScript y en Vite mediante una ruta absoluta portable; Vitest reutilizará
la configuración de Vite para resolver los mismos imports. Usar el alias en
la entrada y en la prueba para comprobar su integración.

Implementar la página con HTML semántico y utilidades Tailwind adaptables.
La estructura inicial se limitará a la entrada, `app/` y el soporte de pruebas
necesario; los módulos de negocio se incorporarán en sus propias features.

### 3. Conectar calidad y pruebas

Usar el formato actual de configuración de ESLint y reglas recomendadas de
TypeScript y React. Reservar el formato del código a Prettier y desactivar reglas de formato
incompatibles mediante `eslint-config-prettier`.

Integrar Vitest con [entorno jsdom](https://vitest.dev/guide/environment.html)
y React Testing Library. Colocar `App.test.tsx` junto al componente; usar consultas
por rol y nombre accesible para verificar el contenido inicial. El soporte de
pruebas configurará limpieza del DOM y las aserciones necesarias, sin crear
proveedores o envoltorios que la aplicación todavía no utiliza.

Exponer scripts separados para desarrollo, lint, formato, tipos, pruebas sin
modo observación, build y previsualización. La comprobación de tipos abarcará
aplicación, pruebas y configuración; el build generará `dist/` mediante Vite.

### 4. Verificar y documentar la base

Ejecutar los controles y el recorrido de instalación, edición, build y
previsualización en el entorno disponible, desde copia limpia (CA-01 a CA-06
y CA-10). Comprobar también
el rechazo de un error de tipos temporal, retirándolo antes de entregar.

Revisar la página en desarrollo y en la distribución generada en el navegador
disponible, a 360 y 1280 píxeles CSS: contenido, estilos, consola y desbordamiento
(CA-07). Registrar que el navegador integrado no acredita la
[matriz objetivo](spec.md#d-01--cobertura-de-navegadores). La repetición en Windows
y la matriz de escritorio y teléfonos se difieren a las primeras pantallas y
recorridos funcionales. Mantener la ejecución habitual en localhost.

Documentar requisitos y comandos comprobados en el `README.md` de la raíz y
enlazarlo desde `docs/README.md`. Registrar la evidencia por criterio en las
tareas cuando esa etapa esté autorizada: fecha, versiones, sistema, dispositivo,
resultado y limitaciones. Revisar dependencias y archivos entregados (CA-08 y
CA-09); actualizar roadmap y changelog con el resultado real.

## 4. Dependencias de verificación y revisión

Para cerrar esta inicialización basta la evidencia del entorno disponible,
incluido el recorrido desde copia limpia, junto con documentación actualizada
y revisión final del usuario. Las tareas diferidas conservan su identidad y
sus procedimientos, sin marcarse como ejecutadas. Se retomarán según el roadmap
con las primeras pantallas y recorridos funcionales; la consulta documental no
acredita compatibilidad en equipos no comprobados.
