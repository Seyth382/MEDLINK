# FEAT-008 — Plan técnico del diseño de creación de cuenta

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-04.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-04.
Aprobación del plan: Usuario, 2026-11-04.
Autorización vigente: Tareas e implementación aprobadas por el usuario el 2026-11-04.

## 1. Enfoque

Extender la presentación implementada en FEAT-007 dentro de `features/auth/`,
conforme a la [arquitectura](../../constitution/architecture.md), el
[stack](../../constitution/tech-stack.md) y las
[convenciones](../../constitution/conventions.md). Mantener versiones, recursos
locales y dependencias existentes.

La inspección de contenedor, rutas, formulario y pruebas no identificó decisiones
técnicas relevantes pendientes de consulta. Compartir la presentación dentro de
la misma feature y ajustar su composición son decisiones locales y reversibles.
El alcance visual y las reglas del recorrido permanecen en la especificación.

## 2. Hoja de ruta técnica

### 1. Compartir el contenedor de acceso

Generalizar `LoginLayout` como `AccessLayout` dentro de `features/auth/`, junto
con su hoja de estilos y selectores, para que ingreso y registro consuman una
única composición. Actualizar imports e identificadores semánticos manteniendo
los valores efectivos del login. Reutilizar `shared/visual.css` y sus recursos
sin duplicarlos ni crear una biblioteca general de componentes.

### 2. Integrar ambas rutas con sus estados

Seleccionar el mismo contenedor desde `App` para ingreso y registro mediante
`matchPath`, respetando las variantes de URL que ya reconoce el router. Usarlo
también durante comprobación y error de sesión, estable entre estados de cada
ruta. Los demás destinos conservan sus contenedores.

Mantener `useAccess` y `useProfile` fuera de la selección visual y conservar
`location.key` en `AccessForm`: compartir el contenedor no debe conservar
contraseñas ni errores al navegar. Reutilizar `Checking`, `SessionError` y el
flujo de `AccessForm`, sin duplicar lógica ni modificar operaciones de acceso.

### 3. Adaptar el contenido del registro

Aplicar los estilos del contenedor compartido a controles, ayuda y mensajes.
Ajustar Grid/Flex y Tailwind con anchos flexibles y alturas por contenido;
evitar alturas fijas o recortes para acomodar el formulario más largo.
Añadir ajustes exclusivos del registro solo si el contenido los requiere,
sin alterar los estilos globales ni la composición del login.

Conservar el marcado y los mecanismos de foco y aviso existentes; revisar la
jerarquía del conjunto y las asociaciones de ayuda y error tras la integración.
La modificación se limita a presentación, imports y composición de rutas.

### 4. Verificar y documentar

Reutilizar las regresiones de `App` y acceso. Adaptar las expectativas de
presentación que cambien intencionalmente y añadir únicamente cobertura de
integración faltante para registro, sus estados y limpieza entre formularios.
Ejecutar lint, formato, tipos, pruebas y build mediante los scripts del README.

En desarrollo y preview, revisar a 360 y 1280 px recursos, geometría, teclado,
ayuda, mensajes y recuperación. Recorrer registro e ingreso con API real y
cuentas ficticias; distinguir de esa evidencia los fallos y demoras controlados.
Comparar login y demás pantallas con referencias previas, guardar capturas y
relacionar los resultados con los criterios de la spec en las futuras tareas.

Actualizar guía de navegación, referencias al contenedor renombrado, roadmap
y changelog. Tras los controles, obtener revisión técnica independiente de
implementación y entregar el resultado para revisión final del usuario.

## 3. Fundamento y revisión

Consultados el 2026-11-04: [React 19.3, identidad y claves](https://react.dev/learn/preserving-and-resetting-state),
[React Router 8.5.1, matchPath](https://reactrouter.com/api/utils/matchPath) y
[Tailwind 4.3, referencias y directivas CSS](https://tailwindcss.com/docs/functions-and-directives).
Respaldan la conservación de coordinadores, el reinicio por ubicación y la
integración de estilos con las herramientas fijadas.

Revisión del principal: hoja de ruta de estructura, integración y verificación;
sin duplicar textos, colores, reglas de negocio ni criterios de la spec.
No se ejecutaron controles de aplicación ni navegador en esta etapa.
El usuario aprobó el plan el 2026-11-04 y autorizó preparar [tasks.md](tasks.md)
exclusivamente desde spec y plan, sin decisiones nuevas ni código. La revisión
independiente del SDD completo precederá a la autorización humana para implementar,
según AGENTS.md. Esta aprobación no aprueba por anticipación las tareas.

Revisión preliminar independiente del 2026-11-04: agente configurado
`technical-reviewer`, seleccionado con `agent_type="technical-reviewer"` y
contexto nuevo. Contrastó spec, plan, constitución, código y pruebas pertinentes:
sin hallazgos, redundancia sustancial ni decisiones relevantes pendientes.
Solo inspeccionó; no modificó archivos ni ejecutó controles de aplicación.
Recibió del principal la verificación de cuatro documentos, 64 enlaces/anclas,
fuentes sin cambios y `git diff --check` correcto. Restricción de lectura de
comportamiento sobre sandbox heredado; no sustituye la revisión del SDD completo
ni aprueba el plan o la implementación.

## 4. Revisión del diseño SDD completo — 2026-11-04

Nueva revisión por el agente configurado `technical-reviewer`, seleccionado
con `agent_type="technical-reviewer"` y contexto independiente. Inspeccionó
spec, plan, las 32 tareas, constitución, guía y dependencias pertinentes de
código y pruebas. Informe: **sin hallazgos demostrables, bloqueos técnicos ni
decisiones faltantes**. Confirmó derivación, granularidad, orden, dependencias
y cobertura de CA-01–CA-08; no detectó decisiones nuevas en el desglose.
No hubo hallazgos que corregir ni riesgos que aceptar.

Solo inspeccionó: no modificó archivos ni ejecutó suites, builds, instalaciones,
servicios o navegador. Recibió los controles documentales del principal:
cinco documentos UTF-8/LF con salto final, 86 enlaces/anclas válidos, 32 tareas
pendientes y consecutivas con resultados observables, dependencias sin ciclos,
fuentes `src` sin cambios y `git diff --check` correcto. La evidencia de
implementación permanece pendiente. Restricción de lectura de comportamiento
sobre sandbox heredado, sin aislamiento independiente acreditado.

La revisión permite entregar las tareas para revisión humana; no las aprueba,
no autoriza implementar y no cierra FEAT-008 ni FEAT-007.
