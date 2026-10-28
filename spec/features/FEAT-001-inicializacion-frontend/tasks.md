# FEAT-001 — Tareas de inicialización del frontend

Estado del documento: Aprobado como tareas de la feature.
Fecha de preparación: 2026-10-26.
Aprobación del documento completo: Usuario, 2026-10-26.
Última actualización: 2026-10-28.
Ajuste derivado de la reducción de alcance aprobada por el usuario, 2026-10-27.

## 1. Fuentes y uso

Tareas derivadas exclusivamente de [spec.md](spec.md) y [plan.md](plan.md),
ambos aprobados el 2026-10-26. El usuario aprobó la primera feature y solicitó
marcarla e implementarla el 2026-10-26. Esta instrucción aprueba las tareas
y autoriza la implementación de su alcance; no constituye revisión final
de los resultados ni cierre de la feature.

El 2026-10-27 el usuario aprobó reducir el alcance de cierre. Esta revisión
actualiza las tareas conforme a la especificación y al plan ajustados. T16–T20
se conservan como diferidas, sin marcarlas como realizadas. La evidencia del
2026-10-26 se conserva en la sección 7; su correspondencia con los criterios
vigentes y la revisión documental están en la sección 8.

Seguir el orden y las dependencias indicados. Marcar una tarea solo cuando su
resultado esté comprobado y tenga evidencia registrada según la sección 6.
Una verificación fallida o inaccesible queda pendiente. Si aparece una decisión
necesaria no resuelta en las fuentes, detener el trabajo afectado y consultarla.

## 2. Entorno y dependencias

Fuente: [plan, etapa 1](plan.md#1-establecer-el-entorno-reproducible) y
[versiones seleccionadas](plan.md#2-versiones-de-partida).

- [x] **T01 — Comprobar un entorno con las versiones acordadas.**
  Resultado: Node.js y pnpm se utilizaron en las versiones del plan, en un
  entorno temporal oficial identificado en la sección 7. No exige instalación
  global ni ejecución de instaladores específicos. El recorrido desde copia
  limpia se comprueba en T15; Windows queda diferido en T16.

- [x] **T02 — Crear el paquete y fijar las dependencias.**
  Resultado: `src/frontend/` contiene un manifiesto privado con ESM, requisitos
  de Node.js, pnpm fijado en `packageManager`, dependencias separadas por uso
  y el lockfile de pnpm. La instalación resuelve las versiones del plan y fija
  los auxiliares compatibles previstos en él, sin conflictos pendientes.
  Depende de T01.

- [x] **T03 — Excluir archivos generados y locales.**
  Resultado: las reglas de exclusión cubren dependencias descargadas, salidas
  y archivos locales o secretos; el manifiesto y el lockfile quedan incluidos
  entre los archivos entregables. Depende de T02.

## 3. Base ejecutable

Fuente: [plan, etapa 2](plan.md#2-montar-la-entrada-y-la-configuración-compartida).

- [x] **T04 — Configurar TypeScript y el alias.**
  Resultado: las configuraciones de aplicación y herramientas están separadas,
  usan modo estricto y comprobación sin emisión; `@/` apunta al `src/` del
  frontend. Su funcionamiento se comprueba con T11, T12 y T13. Depende de T02.

- [x] **T05 — Configurar Vite y sus plugins.**
  Resultado: Vite integra los plugins oficiales de React y Tailwind y resuelve
  el mismo alias mediante una ruta absoluta portable. La configuración queda
  disponible para que Vitest la reutilice; arranque y generación se comprueban
  en T07 y T13. Depende de T04.

- [x] **T06 — Crear la entrada y la página mínima.**
  Resultado: `index.html`, `src/main.tsx`, `src/app/App.tsx` y el CSS global
  montan la página de MEDLINK en español con HTML semántico y utilidades
  Tailwind adaptables. La entrada utiliza `@/`; no requiere backend ni base
  de datos ni incorpora pantallas de negocio. Depende de T05.

- [x] **T07 — Comprobar el desarrollo y la actualización de cambios.**
  Resultado: el script de desarrollo inicia la página con estilos y sin errores
  de aplicación en consola. Un cambio local de contenido y otro de estilos se
  reflejan sin reconstrucción manual; se restablece el contenido de entrega.
  Depende de T06.

## 4. Calidad, pruebas y distribución

Fuente: [plan, etapa 3](plan.md#3-conectar-calidad-y-pruebas).

- [x] **T08 — Configurar el análisis estático.**
  Resultado: ESLint aplica las reglas recomendadas de TypeScript y React
  previstas en el plan; su script revisa los archivos pertinentes sin errores.
  Depende de T06.

- [x] **T09 — Configurar el formato.**
  Resultado: Prettier dispone de scripts de formato y comprobación;
  `eslint-config-prettier` evita las reglas incompatibles. Pasan la comprobación
  de formato y el análisis estático sobre los mismos archivos de entrega.
  Depende de T08.

- [x] **T10 — Preparar el entorno de pruebas.**
  Resultado: Vitest reutiliza la configuración y el alias de Vite, utiliza
  jsdom y dispone de soporte para limpieza del DOM y aserciones. Su script
  ejecuta las pruebas sin modo observación; la integración se verifica en T11.
  Depende de T06.

- [x] **T11 — Verificar el renderizado inicial.**
  Resultado: `App.test.tsx`, junto al componente, lo importa mediante `@/`
  y comprueba su contenido inicial con consultas por rol y nombre accesible.
  La prueba pasa con el entorno de T10. Depende de T10.

- [x] **T12 — Comprobar los tipos de todos los archivos pertinentes.**
  Resultado: el script de tipos comprueba aplicación, pruebas y configuración
  sin emitir JavaScript. Rechaza un error de tipos temporal y vuelve a pasar
  al retirarlo; se registran ambos resultados. Depende de T04 y T11.

- [x] **T13 — Generar y previsualizar la distribución.**
  Resultado: los scripts de build y previsualización generan `dist/` y sirven
  correctamente la página y sus estilos. La generación resuelve los imports
  con `@/`. Depende de T07, T09 y T12.

## 5. Reproducibilidad, navegadores y entrega

Fuente: [plan, etapa 4](plan.md#4-verificar-y-documentar-la-base) y
[dependencias de verificación](plan.md#4-dependencias-de-verificación-y-revisión).

- [x] **T14 — Documentar el recorrido ejecutable.**
  Resultado: el `README.md` de la raíz recoge requisitos, versiones y comandos
  comprobados de instalación, desarrollo, controles, generación y previsualización.
  El recorrido está disponible para repetirlo en T15 y T16. Depende de T13.

- [x] **T15 — Repetir el recorrido desde una copia limpia en macOS.**
  Resultado: siguiendo el README, se instalan las dependencias sin modificar
  el lockfile; pasan arranque, actualización de contenido y estilos, controles
  de calidad, pruebas, build y previsualización. Se registra el entorno y el
  resultado de cada comprobación. Depende de T14.

### Verificaciones diferidas fuera del cierre de FEAT-001

Por aprobación del 2026-10-27, T16–T20 se retomarán con las primeras pantallas
y recorridos funcionales, según el roadmap. Se conservan los procedimientos
previstos; al retomarlos se actualizará su alcance para las pantallas existentes.

- [ ] **T16 — Diferida: repetir el recorrido desde una copia limpia en Windows.**
  Resultado: el mismo recorrido de T15 pasa en Windows siguiendo el README;
  los scripts funcionan en PowerShell y las diferencias necesarias quedan
  documentadas, sin modificar el lockfile. Depende de T14.

- [ ] **T17 — Diferida: comprobar los navegadores de escritorio en macOS.**
  Resultado: cada navegador de macOS de la [matriz aprobada](spec.md#d-01--cobertura-de-navegadores)
  presenta correctamente contenido y estilos en desarrollo y previsualización,
  sin errores de aplicación en consola ni desbordamiento, a 360 y 1280 píxeles
  CSS. Se registran fecha y versiones estables actuales utilizadas. Depende de T15.

- [ ] **T18 — Diferida: comprobar los navegadores de escritorio en Windows.**
  Resultado: se obtienen y registran las mismas comprobaciones de T17 para
  cada navegador de Windows de la matriz aprobada. Depende de T16.

- [ ] **T19 — Diferida: comprobar Chrome en Android.**
  Resultado: en un dispositivo Android disponible se revisan desarrollo y
  previsualización al ancho nativo, con contenido y estilos legibles, sin
  desbordamiento ni errores de aplicación en consola. Se habilita la escucha
  en red local solo para la comprobación y se conserva localhost para el uso
  habitual. Se registran fecha, dispositivo, sistema y versión estable de Chrome.
  Depende de T14.

- [ ] **T20 — Diferida: comprobar Safari en iPhone.**
  Resultado: se obtienen y registran las mismas comprobaciones de T19 en el
  iPhone disponible con Safari, indicando su dispositivo, sistema y versión.
  Depende de T14.

### Entrega del alcance vigente

- [x] **T21 — Revisar los archivos y dependencias de entrega.**
  Resultado: la entrega respeta el alcance de la [especificación](spec.md#5-fuera-de-alcance)
  y las restricciones de su sección 6; conserva las exclusiones de T03 y las
  versiones fijadas del plan, sin secretos, datos médicos ni dependencias
  importantes ajenas al alcance. Depende de T13.

- [x] **T22 — Consolidar documentación y evidencia.**
  Resultado: el README describe el entorno comprobado y sus limitaciones y
  queda enlazado desde `docs/README.md`. Cada criterio de la sección 6 tiene
  evidencia trazable; roadmap y changelog reflejan el resultado real y las
  limitaciones, incluidas las verificaciones diferidas. Depende de T15 y T21.

## 6. Cobertura y registro de evidencia

La tabla relaciona los [criterios vigentes](spec.md#7-criterios-de-aceptación)
con las tareas que los preparan y verifican; no acredita su cumplimiento.

| Criterio | Tareas relacionadas |
|---|---|
| CA-01 | T01, T02, T14, T15. |
| CA-02 | T05, T06, T07, T15. |
| CA-03 | T07, T15. |
| CA-04 | T04, T05, T11, T12, T13, T15, T16. |
| CA-05 | T08, T09, T10, T11, T12, T14, T15. |
| CA-06 | T13, T15. |
| CA-07 | T06, T13, T15; revisión adaptable de la sección 7. |
| CA-08 | T14, T15, T22. |
| CA-09 | T02, T03, T06, T21. |
| CA-10 | T14, T15, T22. |

Registrar junto a cada tarea ejecutada: fecha, criterio relacionado, comando o
procedimiento real, versiones, sistema y dispositivo cuando corresponda,
resultado y soporte de la comprobación o limitación encontrada. Para cada
navegador, distinguir desarrollo y distribución generada. Las tareas de
configuración pueden documentar primero la revisión de sus archivos; las
comprobaciones de integración indicadas en las tareas referenciadas deben tener su
propia evidencia.

Los checkboxes reflejan el alcance vigente del 2026-10-27. T01 y T22 están
cubiertas para ese alcance; T16–T20 permanecen sin marcar por estar diferidas.

## 7. Evidencia de implementación

Registro de ejecución del 2026-10-26 bajo el alcance original, conservado como
antecedente. Las menciones a pendientes y resultados parciales describen esa
entrega; la sección 8 registra su situación bajo el alcance reducido.

Fecha de ejecución: **2026-10-26**. Entorno: equipo local **macOS 14.6.1
(23G93), Darwin 23.6.0, ARM64**. Versiones comprobadas con `node --version`
y `pnpm --version`: **Node.js 24.22.1 y pnpm 12.15.0**. Las dependencias
directas corresponden a las versiones exactas del plan y los auxiliares de
[`package.json`](../../../src/frontend/package.json); el lockfile fija también
las transitivas. Las consultas al registro oficial comprobaron la disponibilidad
y los requisitos de los paquetes antes de instalarlos con peers estrictos.

Se utilizó la distribución binaria oficial de Node.js en
`/private/tmp/node-v24.22.1-darwin-arm64/` y pnpm instalado con el npm de esa
distribución en `/private/tmp/medlink-tools/`. Se antepusieron sus binarios a
`PATH` por comando, sin modificar el entorno global del usuario, que conservaba
Node.js 22.23.2 y pnpm 11.25.0. No se añadió un gestor de versiones.
La ejecución de los instaladores oficiales en los equipos queda sin verificar.

Los comandos de la tabla se ejecutaron desde `src/frontend/` con ese entorno,
salvo indicación contraria. El navegador usado fue el **navegador integrado de
Codex**, sobre el equipo macOS indicado; su versión de motor no se pudo obtener
mediante la interfaz disponible. Esta evidencia complementaria no acredita
ninguno de los navegadores estables actuales de la matriz aprobada.

| Tarea | Resultado y evidencia |
| --- | --- |
| T01 | **Parcial.** Entorno temporal con las dos versiones exactas disponible y utilizado. Descarga oficial de Node.js y `npm install --prefix /private/tmp/medlink-tools --no-package-lock --no-audit --no-fund pnpm@12.15.0` correctos. No se ejecutaron los instaladores oficiales del procedimiento de preparación de equipos ni la instalación global de pnpm. |
| T02 | **Verificada.** `pnpm install`: 246 paquetes instalados sin conflicto de peers. Manifiesto privado ESM, requisitos exactos, dependencias de ejecución separadas y lockfile generado. `pnpm install --frozen-lockfile` posterior también pasó sin modificarlo. |
| T03 | **Verificada por revisión de archivos.** `.gitignore` excluye `node_modules/`, `.pnpm-store/`, `dist/`, cobertura, caches de tipos, archivos locales y secretos; conserva manifiesto, lockfile y ejemplos de entorno. `.gitattributes` establece LF. La carpeta no es repositorio Git: `git status --short --branch` lo confirmó; no se inicializó ni se crearon rama o commits. |
| T04 | **Verificada.** Configuraciones separadas y estrictas, sin emisión. Alias `@/*` en aplicación y pruebas; entrada y prueba lo usan. Comprobaciones T11, T12 y T13 correctas. |
| T05 | **Verificada.** Plugins oficiales de React y Tailwind en `vite.config.ts`, alias con `fileURLToPath(new URL(...))` y configuración compartida con Vitest. Arranque y build correctos. |
| T06 | **Verificada.** Entrada, CSS global y página semántica en español revisados en el navegador integrado. Renderizado independiente de backend/base de datos; estilos aplicados. Sin módulos ni controles de negocio. |
| T07 | **Verificada en navegador integrado.** `pnpm dev --host 127.0.0.1 --port 5175 --strictPort` arrancó en 365 ms. Se cambió temporalmente el h1 a «MEDLINK · verificación temporal» y `text-teal-800` a `text-blue-800`; el DOM y el color calculado cambiaron sin recarga ni build manual. Se restauró el contenido y el color teal y se observó la restauración. Consola sin errores ni advertencias de aplicación. |
| T08 | **Verificada.** `pnpm lint` terminó con código 0, tanto en el proyecto como en la copia limpia. Configuración plana con reglas recomendadas de TypeScript, Hooks y React Refresh. |
| T09 | **Verificada.** `pnpm format` y `pnpm format:check` pasaron; ESLint siguió pasando sobre la entrega. `eslint-config-prettier` desactiva reglas incompatibles. |
| T10 | **Verificada.** Vitest 5.0.5 reutiliza la configuración de Vite, ejecuta en jsdom 30.1.3 y carga limpieza y aserciones desde `src/test/setup.ts`. `pnpm test` no queda en observación. |
| T11 | **Verificada.** `pnpm test`: 1 archivo y 1 prueba aprobados. La prueba importa `App` mediante `@/` y comprueba el elemento principal, el encabezado accesible y el alcance comunicado. No acredita disposición visual. |
| T12 | **Verificada.** `pnpm typecheck` pasó para aplicación, pruebas y configuración. Un archivo temporal `src/test/typecheckProbe.ts` con `export const typecheckProbe: string = 123` produjo TS2322 y salida 2. Tras retirarlo, el comando volvió a pasar con salida 0. No quedan el archivo ni supresiones. |
| T13 | **Verificada en navegador integrado.** `pnpm build` generó `dist/` en 399 ms: HTML 0,50 kB, CSS 7,81 kB y JS 220,39 kB. `pnpm preview --host 127.0.0.1 --strictPort` sirvió la distribución en 4173; contenido, estilos y consola correctos. Ver revisión adaptable más abajo. |
| T14 | **Verificada.** README de raíz con versiones, requisitos, comandos, funcionamiento, procedimiento para repetir y limitaciones; enlazado desde `docs/README.md`. Distingue los comandos ejecutados de la preparación global y la prueba de red móvil no ejecutadas. |
| T15 | **Verificada en macOS con navegador integrado.** Copia en `/private/tmp/medlink-clean-jx5eornv/MEDLINK/`, sin `node_modules/` ni `dist/`. `pnpm install --frozen-lockfile --offline`: 246 paquetes reutilizados, sin descargas ni cambios en el lockfile. Pasaron lint, formato, tipos, 1 prueba y build. Desarrollo en 5176 y previsualización en 4176 con `--host 127.0.0.1 --strictPort`. Se comprobó de nuevo HMR de contenido y color, restauración, renderizado del build y consola sin errores/advertencias de aplicación. Ambos servidores temporales se detuvieron. |
| T16 | **Pendiente.** No hay equipo o sesión Windows conectado para repetir instalación, PowerShell, controles y recorrido. La portabilidad prevista de los scripts no acredita esta prueba. |
| T17 | **Pendiente.** No se verificaron las versiones estables actuales de Chrome, Edge, Firefox y Safari de macOS. La revisión adaptable en el navegador integrado es complementaria. |
| T18 | **Pendiente.** Sin acceso a Chrome, Edge y Firefox en Windows para la matriz. |
| T19 | **Pendiente.** Sin dispositivo Android conectado: no se verificaron Chrome, ancho nativo, consola ni acceso por red local. |
| T20 | **Pendiente.** Sin iPhone conectado: no se verificaron Safari, ancho nativo, consola ni acceso por red local. |
| T21 | **Verificada por revisión de entrega.** Solo frontend y documentación, versiones directas exactas, resolución fijada, sin lockfiles npm/Yarn, dependencias de negocio, API, secretos ni datos médicos. Los cambios y archivos temporales de las pruebas se retiraron de la aplicación. Dependencias y distribuciones locales están excluidas. |
| T22 | **Parcial.** README e índice, roadmap, changelog y este registro actualizados. Faltan la preparación de equipos mediante instaladores, las verificaciones T16–T20 y cualquier diferencia que revelen, además de la revisión final del usuario. |

### Integridad del lockfile

El SHA-256 fue idéntico antes y después de las instalaciones congeladas,
tanto en el proyecto como en la copia limpia:

```text
6c9c61b08eee22e0813f3c23ac97c5434f3bdbb34d573be46001592513b48a3e
```

### Revisión adaptable complementaria

Se observaron desarrollo en 5175 y previsualización en 4173 mediante el
navegador integrado, sobre macOS 14.6.1 ARM64. Se inspeccionaron DOM, estilos
calculados, capturas y registros de consola:

| Modo | Ancho CSS | Ancho del documento | Tamaño del h1 | Resultado |
| --- | --- | --- | --- | --- |
| Desarrollo | 360 px | 360 px | 36 px | Legible, sin desbordamiento horizontal. |
| Desarrollo | 1280 px | 1280 px | 48 px | Legible, sin desbordamiento horizontal. |
| Previsualización | 360 px | 360 px | 36 px | Legible, sin desbordamiento horizontal. |
| Previsualización | 1280 px | 1280 px | 48 px | Legible, sin desbordamiento horizontal. |

Los registros consultados no contenían errores ni advertencias de aplicación.
Se restauró el tamaño de ventana al terminar. No se simularon teléfonos reales
ni se atribuyó una versión de Chrome o Safari al navegador integrado.

### Cobertura del alcance original al entregar el 2026-10-26

| Criterio | Situación al entregar |
| --- | --- |
| CA-01 | Instalación congelada correcta en copia limpia macOS; falta Windows y verificar la preparación con instaladores. |
| CA-02 | Correcto en macOS con navegador integrado; pendientes los demás entornos acordados. |
| CA-03 | HMR de contenido y estilos correcto en proyecto y copia limpia macOS; falta Windows. |
| CA-04 | Verificado: modo estricto y alias en tipos, pruebas, desarrollo y build. |
| CA-05 | Verificado en macOS: lint, formato, tipos y prueba correctos, con comandos separados. Falta repetir en Windows. |
| CA-06 | Build y previsualización correctos en macOS con navegador integrado; falta matriz de navegadores y Windows. |
| CA-07 | Revisión complementaria a 360/1280 px correcta; toda la matriz de navegadores y teléfonos queda pendiente. |
| CA-08 | Guía y evidencia disponibles, con limitaciones explícitas; falta repetir en Windows y consolidar diferencias. |
| CA-09 | Verificado por revisión de archivos y dependencias de entrega. |
| CA-10 | Recorrido correcto desde copia limpia macOS con navegador integrado; falta Windows. |

### Incidencias del entorno

- El aislamiento bloqueó inicialmente DNS para npm y la escucha de localhost
  (EPERM). Las operaciones necesarias se repitieron con permiso fuera del
  aislamiento y pasaron. Una instalación congelada dentro del aislamiento
  seleccionó un almacén local alternativo y falló por DNS; se interrumpió,
  se repitió fuera del aislamiento y terminó correctamente sin cambiar el lockfile.
- El puerto 5173 estaba ocupado por otra aplicación. No se modificó ese proceso;
  MEDLINK se comprobó en 5175 y la copia limpia en 5176.
- Las limitaciones de los equipos y navegadores no se consideran errores de la
  aplicación ni comprobaciones aprobadas. En esa entrega la feature permaneció
  en progreso; la revisión de alcance posterior se registra a continuación.

## 8. Revisión del alcance y evidencia vigente — 2026-10-27

El usuario aceptó diferir la matriz completa de compatibilidad y limitar el
cierre a la inicialización técnica. Se conserva la evidencia real del 2026-10-26:
no se han vuelto a ejecutar controles de aplicación por este cambio documental.

| Criterios vigentes | Evidencia de cumplimiento |
| --- | --- |
| CA-01 y CA-10 | T01, T02 y T15: versiones fijadas en entorno temporal oficial; instalación congelada desde copia limpia macOS, lockfile intacto y recorrido de desarrollo, HMR, controles, build y previsualización. |
| CA-02 y CA-03 | T06, T07 y T15: página independiente en español, estilos y consola correctos; actualización de contenido y estilos. |
| CA-04 | T04, T11, T12 y T13: modo estricto y alias comprobados en tipos, prueba, desarrollo y build. |
| CA-05 | T08–T12 y T15: lint, formato, tipos y prueba de renderizado correctos; rechazo y retirada de un error de tipos temporal. |
| CA-06 | T13 y T15: generación y previsualización correctas en navegador integrado. |
| CA-07 | Revisión adaptable de la sección 7: desarrollo y previsualización a 360 y 1280 px, legibles y sin desbordamiento. |
| CA-08 | T14 y T22: README, índice, especificación, plan, tareas, roadmap y changelog coherentes con el alcance reducido y sus límites. |
| CA-09 | T21: revisión de archivos, dependencias, separación y ausencia de datos sensibles en la entrega. |

T01 se considera verificada conforme al alcance reducido por el uso registrado
de las versiones exactas; no se afirma que el entorno global esté preparado.
T22 queda completada con la actualización documental del 2026-10-27. T16–T20
no se ejecutaron y no condicionan el cierre de FEAT-001; se retoman según el
roadmap cuando existan pantallas y recorridos funcionales.

Verificación documental del 2026-10-27: comprobados los siete archivos
actualizados como UTF-8 con finales LF y salto final, la existencia de los
destinos de 53 enlaces locales y la coherencia de T01/T22 completadas y T16–T20
diferidas. Revisión de referencias y estados realizada; no se ejecutaron
pruebas de aplicación por este ajuste documental.

Al 2026-10-27, la aprobación recibida correspondía al cambio de alcance y la
revisión final del usuario permanecía pendiente. Ese ajuste no autorizó otra
feature. La aprobación final posterior se registra en la sección 9.

## 9. Aprobación final del usuario — 2026-10-28

El usuario aprobó expresamente el resultado y solicitó cerrar FEAT-001:
«esta aprobada, cierrala». La aprobación corresponde a la inicialización técnica
con el alcance reducido del 2026-10-27. T16–T20 conservan su estado diferido y
no se presentan como ejecutadas. No se autoriza preparar ni implementar otra
feature con este cierre.

## 10. Revisión técnica independiente y cierre — 2026-10-28

Revisor: agente configurado `technical-reviewer`, seleccionado mediante
`agent_type = "technical-reviewer"`. Revisión de código y evidencia realizada
antes de registrar el estado completado, con la aprobación final del usuario
ya recibida en la sección 9.

### Alcance e informe

- Base examinada: implementación existente en `main`, commit `f6f0514`, sin
  cambios nuevos de código en la rama documental `codex/cierre-feat-001`.
- Fuentes examinadas directamente: AGENTS, guía de revisión técnica,
  constitución, los tres documentos SDD, todos los archivos fuente, pruebas y
  configuración versionados de `src/frontend/`, manifiesto y dependencias
  directas del lockfile, README, exclusiones Git, `.gitattributes`, índice y
  changelog. El revisor observó los registros de aprobación añadidos por el
  principal durante la revisión.
- Resultado: **sin hallazgos demostrables ni bloqueos técnicos** en el alcance
  reducido. Implementación coherente con el diseño aprobado; prueba de contenido
  observable proporcional a la página estática. Sin decisiones necesarias
  pendientes ni mejoras opcionales propuestas para esta inicialización.
- Tratamiento: no hubo hallazgos que corregir ni riesgos que aceptar. El
  principal registra el informe y actualiza el estado y la documentación.

### Evidencia y límites

El revisor leyó la prueba, su soporte, las configuraciones y los resultados
aportados en las secciones 7 y 8; no reprodujo los controles ni examinó salidas
originales conservadas. Inspeccionó archivos y diferencias Git y calculó el
SHA-256 actual del lockfile, coincidente con el registrado:
`6c9c61b08eee22e0813f3c23ac97c5434f3bdbb34d573be46001592513b48a3e`.

No ejecutó suites, instalaciones, builds, servicios, navegadores ni revisiones
visuales; no se atribuyen resultados nuevos de aplicación a esta revisión.
Windows/PowerShell, navegadores objetivo y teléfonos siguen sin acreditarse,
con el aplazamiento aprobado. Permisos por recurso, persistencia, concurrencia,
recuperación, procesamiento y aceptación de aportes no aplican a esta página.
No se realizó auditoría de vulnerabilidades transitivas ni una revisión de
diseño previa a implementar de forma retrospectiva. La prueba de integración
del revisor no se utilizó como revisión de FEAT-001.

El revisor no modificó archivos ni pidió ampliar permisos. La restricción de
solo lectura fue de comportamiento; el sandbox heredado no implica aislamiento
independiente. La ausencia de hallazgos no garantiza ausencia de defectos ni
sustituye la aprobación humana.

### Cierre

FEAT-001 queda **completada el 2026-10-28**: criterios vigentes cubiertos por la
evidencia registrada, revisión técnica sin hallazgos, documentación actualizada
y aprobación final expresa del usuario. T16–T20 permanecen diferidas; su
seguimiento continúa en el roadmap para las primeras pantallas y recorridos
funcionales. No se modifica código ni se vuelven a ejecutar pruebas de aplicación
por este cierre documental.

Verificación documental del cierre: `git diff --check` sin incidencias; seis
documentos modificados comprobados como UTF-8, LF y con salto final; 49 enlaces
locales y sus anclas válidos. Comprobada la coherencia del estado completado,
la aprobación final y T16–T20 diferidas. Solo hay cambios en archivos Markdown.
