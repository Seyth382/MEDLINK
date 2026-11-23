# FEAT-019 — Búsqueda de usuarios desde el header

Estado: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-16.
Aprobación del documento completo: Usuario, 2026-11-16; sección 8.
Revisión final y cierre aprobados por el usuario el 2026-11-23; tasks.md §22.

## 1. Problema y objetivo

En el dashboard, «Buscar perfiles» tiene apariencia de buscador, pero es un
enlace a `/perfiles`. El usuario solicita escribir desde ese mismo control y
ver los perfiles en un desplegable sin abandonar el inicio para buscar.

Es el primer ajuste del pulido de las capacidades existentes, priorizado por
el usuario antes de comenzar Soporte y Administración. No reabre los cierres
de las features anteriores ni inicia la fase 6.

## 2. Fuentes y base inspeccionada

- [Misión](../../constitution/mission.md), [arquitectura](../../constitution/architecture.md),
  [stack](../../constitution/tech-stack.md) y [convenciones](../../constitution/conventions.md).
- [Dashboard de FEAT-006](../FEAT-006-dashboard-inicio/spec.md) y
  [búsqueda de FEAT-016](../FEAT-016-busqueda-perfiles/spec.md), con sus planes
  y tareas aprobados y cerrados. Sus documentos conservan su contexto histórico.
- [Funcionamiento de perfiles](../../../docs/modules/profiles.md) y
  [revisión técnica](../../../docs/development/technical-review.md).
- Captura aportada por el usuario el 2026-11-16: referencia visual del header
  actual. No se incorpora la imagen ni sus datos personales al repositorio.

Inspección por lectura, sin nueva ejecución de la aplicación:

| Fuente | Base comprobada |
|---|---|
| [DashboardPage.tsx](../../../src/frontend/src/features/dashboard/DashboardPage.tsx) y [dashboard.css](../../../src/frontend/src/features/dashboard/dashboard.css) | Campo visual con enlace a `/perfiles`; cabecera adaptable con marca, cuenta y controles existentes. |
| [DiscoveryPage.tsx](../../../src/frontend/src/features/profile/DiscoveryPage.tsx) | Pantalla separada con selector de modo, envío explícito, candidatos y paginación; detalle visible por usuario. |
| [useDiscovery.ts](../../../src/frontend/src/features/profile/useDiscovery.ts) y [discoveryApi.ts](../../../src/frontend/src/features/profile/discoveryApi.ts) | Consulta por usuario exacto o nombre parcial; resultados con usuario, nombre y profesión; coordinación de sesión y descarte de respuestas anteriores. |

La coincidencia parcial por **usuario** no existe en el contrato actual. Es una
ampliación explícita de búsqueda, además del cambio de presentación. La búsqueda
exacta y la búsqueda por nombre de los recorridos existentes conservan sus reglas.

## 3. Decisiones confirmadas por el usuario

Confirmaciones del 2026-11-16, sin aprobación inferida del documento completo:

1. Buscar desde el control de la lupa del header del dashboard, mostrando los
   perfiles en un desplegable en esa misma pantalla.
2. Utilizar un único campo para escribir el nombre de usuario, sin selector
   entre nombre y usuario.
3. Mostrar coincidencias parciales al escribir: por ejemplo, `nico` puede
   devolver `@nico_82` y `@nicolas`, si son cuentas elegibles.

## 4. Alcance y reglas propuestas para aprobación

### Entrada y coincidencias

- Convertir el enlace del header en un campo editable con la lupa como control
  de búsqueda. La ayuda identifica que se busca por nombre de usuario.
- Consultar automáticamente tras una pausa breve al escribir; Enter o la lupa
  permiten solicitar la consulta actual sin navegar a otra pantalla.
- Propuesta de umbral: comenzar con dos caracteres de usuario. Vacío o un solo
  carácter muestran ayuda, sin consultar ni listar cuentas. Un `@` inicial es
  opcional y no cuenta para ese umbral.
- Buscar subcadenas literales del usuario vigente sin distinguir mayúsculas;
  no buscar nombre para mostrar, profesión ni reservas anteriores. No interpretar
  símbolos como comodines. Validar el criterio conforme al alfabeto de usuario
  existente y explicar entradas inválidas sin representarlas como cero resultados.
- Conservar elegibilidad por cuenta activa y usuario vigente, filtrado y conteo
  en backend, orden estable por usuario y resultados paginados. Este recorrido
  no descarga un directorio completo para filtrar en el navegador.

### Desplegable y selección

- Abrir los resultados debajo del campo, con apariencia coherente con el header.
  Cada candidato presenta `@usuario`, nombre para mostrar y profesión declarada
  cuando estén disponibles, sin inventar datos ni mostrar información médica.
- Distinguir ayuda inicial, consulta en curso, resultados, ausencia de
  coincidencias, criterio inválido y error con reintento explícito. La carga o
  el error no conservan candidatos atribuibles a un criterio anterior.
- Permitir recorrer resultados y cambiar de página dentro del desplegable;
  editar el criterio vuelve a la primera página. Una lista larga tiene
  desplazamiento propio y no sale del área visible de la pantalla.
- Seleccionar un candidato abre su perfil visible existente. Buscar, paginar,
  enviar con Enter o pulsar la lupa mantienen al usuario en el dashboard.
- Escape o clic fuera cierran el desplegable. El campo permite reabrirlo y
  limpiar el criterio. Cerrar invalida las consultas pendientes: una respuesta
  tardía no lo reabre ni reemplaza resultados de otra consulta.
- Al volver desde un perfil abierto desde el header, ofrecer regreso al inicio
  y a esa búsqueda mediante memoria temporal de la misma sesión, reconsultando
  los resultados. Tras recargar no se exige recuperar el criterio.
- Mantener `/perfiles` y los enlaces directos de detalle disponibles, con sus
  reglas previas; los recorridos directos conservan su navegación habitual.

### Accesibilidad, sesión y privacidad

- Campo y lupa con nombres accesibles, foco visible y uso completo con teclado;
  Tab permite llegar a candidatos y paginación, Enter activa el control con
  foco y Escape cierra devolviendo el foco al campo. Anunciar carga y resultados
  sin mover el foco al llegar cada respuesta.
- Adaptar campo y desplegable a 360 y 1280 px, con textos largos legibles, sin
  desbordamiento horizontal ni impedir usar los demás controles del header.
- Aplicar sesión, autorización y elegibilidad en backend. El resultado no
  concede permisos sobre documentos o informes; el detalle revalida el perfil.
- Retirar criterio y candidatos ante cambio de cuenta, cierre de sesión o
  abandono de la página del navegador; ocultarlos durante sesión incierta.
  Respuestas antiguas no restauran información tras estos eventos, cambiar el
  criterio, cambiar de página de resultados o abandonar el dashboard.
- Conservar respuestas privadas sin caché. No incluir criterios, candidatos o
  salud en almacenamiento persistente del navegador, URL o logs. La memoria
  temporal para volver desde el detalle pertenece exclusivamente a esa cuenta.

## 5. Fuera de alcance

Rediseño general del dashboard, búsqueda parcial en otros selectores o pantallas,
consulta por datos médicos, cambios de permisos o visibilidad, gestión de usuarios,
Soporte y Administración, despliegue y ampliación de la compatibilidad diferida.
No se eligen nuevas dependencias ni contratos técnicos en esta etapa.

## 6. Criterios de aceptación propuestos

| ID | Resultado verificable |
|---|---|
| CA-01 | En `/inicio`, el control del header permite escribir un usuario y consultar sin navegar a `/perfiles`. |
| CA-02 | Un criterio parcial como `nico` muestra los usuarios vigentes elegibles que lo contienen; admite `@` inicial y mayúsculas. No busca por nombre ni reservas. |
| CA-03 | Vacío, un carácter e introducción inválida ofrecen ayuda o validación y no muestran un directorio ni resultados anteriores. |
| CA-04 | Tras escribir y pausar aparecen carga y resultados; Enter y lupa consultan en el dashboard. Respuestas fuera de orden no sustituyen el criterio actual. |
| CA-05 | Cada fila contiene solo identidad permitida; la paginación mantiene el criterio y ocurre dentro del desplegable. Editar vuelve a página uno. |
| CA-06 | Se distinguen cero coincidencias y fallos recuperables; el reintento consulta el criterio vigente. |
| CA-07 | Escape, clic fuera y limpieza cierran o retiran los resultados según corresponda; respuestas pendientes no los reabren. El teclado permite operar todos los controles. |
| CA-08 | Elegir un candidato abre el detalle visible existente con permisos actuales. Volver desde ese recorrido recupera la búsqueda temporal y reconsulta; enlaces directos mantienen su comportamiento. |
| CA-09 | Cambio de cuenta, sesión incierta, salida del dashboard y abandono del navegador retiran la información correspondiente y descartan respuestas tardías. No se persiste ni registra la búsqueda. |
| CA-10 | Backend limita resultados y conteos a cuentas elegibles; búsquedas existentes por usuario exacto o nombre y recursos privados conservan sus reglas. |
| CA-11 | A 360 y 1280 px el desplegable, textos largos y foco permanecen utilizables sin desbordamiento horizontal ni bloquear el header. |

## 7. Estado y siguiente etapa

La especificación, el [plan técnico](plan.md) y las [18 tareas](tasks.md) están
aprobados, con revisión del SDD y seguimiento de la compactación sin hallazgos.
Implementación y verificaciones completadas; evidencia y revisión técnica en
tasks.md. Revisión final y cierre aprobados por el usuario el 2026-11-23,
con 18/18 tareas completadas; registro en tasks.md §22.

## 8. Aprobación y autorización del plan — 2026-11-16

El usuario indica «apruebo, continua con el plan», después de recibir la
especificación completa y su resumen. Se registra la aprobación de este documento,
incluidos el umbral de dos caracteres y los once criterios de aceptación, y la
autorización exclusiva para preparar `plan.md`. Las referencias a propuestas en
las secciones 4 y 6 describen el texto sometido a esa aprobación. No se aprueban
por inferencia el plan posterior, las tareas ni la implementación.
