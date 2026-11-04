# FEAT-007 — Plan técnico del diseño visual del login

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-04.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-04.
Aprobación del plan: Usuario, 2026-11-04.
Autorización vigente: Tareas aprobadas e implementación autorizada por el usuario el 2026-11-04.

## 1. Enfoque y decisiones

Aplicar el cambio en el frontend existente, conforme a la
[arquitectura](../../constitution/architecture.md), el
[stack](../../constitution/tech-stack.md) y las
[convenciones](../../constitution/conventions.md). Se conservan las versiones
fijadas de React, TypeScript, Vite, Tailwind y las herramientas de verificación.

La inspección de `App`, `AccessForm`, recursos y pruebas no identificó decisiones
técnicas relevantes pendientes de consulta. La separación de presentación,
reutilización mínima y ausencia de dependencias nuevas se derivan de la spec
aprobada y de las convenciones; los ajustes de composición son locales y reversibles.

## 2. Hoja de ruta técnica

### 1. Compartir la base visual realmente reutilizada

Extraer a `src/shared/` la marca, las fuentes K2D con su licencia y los valores
visuales comunes a login y dashboard. Actualizar sus imports y conservar la
procedencia de los recursos. Los iconos, Inter y la composición específica del
dashboard permanecen en su feature.

Mantener las declaraciones de fuente compartidas sin cambiar la tipografía
global. Aplicar los valores comunes mediante variables CSS bajo contenedores
explícitos y conservar los valores efectivos del dashboard. Esta extracción
evita que el login importe recursos internos de otra feature y no crea una
biblioteca general de componentes.

### 2. Integrar un contenedor de login en la composición de rutas

Incorporar en `features/auth/` un contenedor de presentación para el login y
seleccionarlo desde `App` para `/ingresar`, tanto en el formulario como durante
la comprobación y el error de sesión. Los otros destinos conservan su contenedor.

Mantener `useAccess` y `useProfile` montados fuera de la selección visual. No
duplicar controladores ni modificar sus operaciones; conservar las claves de
ubicación que limpian el formulario al navegar. Estabilizar el contenedor entre
estados de la misma ruta para que la presentación no provoque reinicios de sesión.

### 3. Adaptar la presentación del formulario y sus estados

Reutilizar `AccessForm` y su flujo de envío. Incorporar clases o una variante
visual explícita para login; el modo de registro conserva su presentación.
Estilizar también `Checking` y `SessionError` desde el contenedor de login,
evitando cambios globales a `.primary`, `.notice` o los controles HTML.

Construir la composición adaptable con Grid/Flex y Tailwind, con anchos flexibles
y alturas determinadas por el contenido. Mantener semántica, asociaciones de
errores, regiones de aviso y gestión de foco en los componentes existentes;
la jerarquía de encabezados debe seguir siendo coherente al cambiar de contenedor.

### 4. Verificar la integración y entregar evidencia

Reutilizar las regresiones de `App` y acceso para sesión, navegación, bloqueo,
errores y limpieza de credenciales. Añadir únicamente cobertura de integración
que falte para el nuevo contenedor y sus estados; evitar pruebas de clases CSS.
Ejecutar los controles frontend del README: lint, formato, tipos, pruebas y build.

En el navegador integrado de macOS, revisar desarrollo y preview a 360 y 1280 px:
recursos, geometría, teclado, estados normal/pendiente/error y recuperación.
Recorrer ingreso con cuenta ficticia, salida y enlace a registro; contrastar
registro, perfil, dashboard y página desconocida con su presentación anterior.
Guardar capturas y relacionar los resultados con CA-01–CA-08 en las futuras tareas.
Las pruebas DOM no sustituyen esta comprobación visual y de foco.

Actualizar la documentación de funcionamiento y el inventario de recursos
afectados, además del roadmap y changelog. Tras implementar y verificar, solicitar
la revisión técnica independiente y entregar el resultado al usuario para revisión final.

## 3. Fundamento técnico

Consultado el 2026-11-04, aplicable a las líneas de versión utilizadas:

- [React: conservación y reinicio de estado](https://react.dev/learn/preserving-and-resetting-state):
  identidad de componentes y claves al separar presentación y coordinación.
- [Vite: recursos estáticos](https://vite.dev/guide/assets.html): imports y URLs
  de fuentes e imágenes integrados en desarrollo y build.
- [Tailwind: variables de tema](https://tailwindcss.com/docs/theme): variables
  CSS ordinarias para valores compartidos sin ampliar el tema global.

## 4. Revisión y siguiente etapa

Revisión del principal: el plan describe estructura, integración y verificación;
los textos, reglas, propuesta visual y criterios permanecen en la spec.
No se han ejecutado controles de aplicación ni comprobaciones en navegador.
La revisión independiente del SDD completo, conforme a
[la guía](../../../docs/development/technical-review.md), se registra en la sección 5.

Revisión preliminar independiente del 2026-11-04: agente configurado
`technical-reviewer`, seleccionado mediante `agent_type="technical-reviewer"`.
Contrastó spec, plan, constitución, código, recursos y pruebas pertinentes:
sin hallazgos demostrables, redundancia sustancial ni decisiones relevantes
pendientes. Solo inspeccionó; no ejecutó suites ni navegador ni modificó archivos.
Recibió los controles documentales del principal. Sandbox heredado, con restricción
de lectura de comportamiento; esta revisión preliminar no sustituyó la del SDD completo.

El usuario aprobó el plan el 2026-11-04 y autorizó preparar [tasks.md](tasks.md)
exclusivamente desde spec y plan, sin decisiones nuevas y sin implementar código.
Esta aprobación no aprueba por anticipación las tareas ni cierra la feature.

## 5. Revisión del diseño SDD completo — 2026-11-04

Nueva revisión por el agente configurado `technical-reviewer`, seleccionado con
`agent_type="technical-reviewer"` y contexto independiente. Inspeccionó spec,
plan, las 29 tareas, constitución, guía, código, recursos y pruebas pertinentes.
Informe: **sin hallazgos demostrables, bloqueos técnicos ni decisiones faltantes**.
Confirmó derivación, granularidad, dependencias y cobertura de CA-01–CA-08.
No hubo hallazgos que corregir ni riesgos que aceptar.

Solo inspeccionó: no modificó archivos ni ejecutó pruebas, builds o navegador.
Recibió los controles documentales del principal: seis documentos UTF-8/LF,
79 enlaces/anclas válidos, tareas consecutivas con resultados observables y
dependencias sin ciclos, y `git diff --check` sin incidencias. Las pruebas de
aplicación y la evidencia visual siguen pendientes. Restricción de lectura de
comportamiento sobre sandbox heredado, sin aislamiento independiente acreditado.

Esta revisión permite entregar el desglose para revisión humana; no aprueba
las tareas, no autoriza implementar y no cierra la feature.

## 6. Ejecución autorizada — 2026-11-04

El usuario aprobó las tareas y autorizó implementar el SDD completo. La base
compartida, contenedor estable y estilos acotados se implementaron sin modificar
`AccessForm`, sus coordinadores ni el backend. La presentación explícita se
aplica desde `.login-card`, suficiente para conservar el marcado y comportamiento
compartidos sin añadir una variante innecesaria al formulario.

La selección del contenedor usa `matchPath`, con las mismas reglas del router
para mayúsculas y barra final; evita que URLs de login ya aceptadas conserven el
contenedor anterior. Consultada la [documentación oficial de React Router 8.5.1](https://reactrouter.com/api/utils/matchPath)
el 2026-11-04. Se contrastaron también [React 19.3](https://react.dev/learn/preserving-and-resetting-state),
[Vite 8](https://vite.dev/guide/assets.html) y [Tailwind 4.3](https://tailwindcss.com/docs/functions-and-directives)
para identidad, recursos locales e imports/referencias CSS. Estas decisiones
locales concretan el plan aprobado sin cambiar alcance ni dependencias.
