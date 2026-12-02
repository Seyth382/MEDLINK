# FEAT-027 — Tareas de los cuadros de Inicio

Estado: Nueve de diez tareas completadas. Pendiente de revisión final del usuario.
Fecha de preparación: 2026-12-02.
Fuentes: [especificación](spec.md) y [plan técnico](plan.md) aprobados el 2026-12-02.
Autorización de preparación: [aprobación del plan](plan.md#5-aprobación-del-plan-y-autorización-de-tareas--2026-12-02).
Aprobación de tareas: Usuario, 2026-12-02. Véase la sección 5.

[Revisión técnica independiente de diseño](plan.md#6-revisión-técnica-independiente-del-diseño--2026-12-02).

## 1. Consultas privadas

- [x] **T01 — Exponer el resumen de exámenes.**

  Compartir con el listado de Exámenes el filtro de documentos propios
  guardados, la categoría `examen` y el orden por carga y UUID. Proyectar
  el título, el identificador y el instante de carga de las tres primeras
  filas. Exponer el resultado en `GET /api/history/exams/summary/` según el
  contrato del plan.

- [x] **T02 — Exponer el resumen de actividad.**

  Proyectar los documentos propios guardados, sus confirmaciones de laboratorio
  y los informes aceptados por el titular. Unir las proyecciones con
  `UNION ALL`, ordenar por instante descendente, tipo y UUID según el plan,
  y tomar hasta cinco filas. Exponer el resultado en
  `GET /api/history/activity/summary/`. Aplicar titularidad, serialización y
  manejo de errores con `AccessView` en ambas lecturas.

- [x] **T03 — Verificar selección, orden y destinos en PostgreSQL.**

  Comparar Exámenes recientes con la primera página de Exámenes para cuatro o
  más exámenes elegibles, incluidos empates, cargas fallidas y categorías
  distintas. Comprobar la mezcla de las tres fuentes de actividad, el límite
  global con más de cinco filas de una fuente, el desempate dentro y entre
  fuentes, y las dos acciones de un documento cargado y confirmado. Fijar
  fechas clínicas distintas de los instantes y verificar la transición de
  un informe pendiente a aceptado junto con las exclusiones de informes
  rechazados o retirados. Comprobar que los UUID identifican los recursos
  esperados. Depende de T01 y T02.

- [x] **T04 — Verificar acceso, contrato y fallos de lectura.**

  Probar ambas rutas con sesión real de dos titulares, sin sesión y con una
  cuenta desactivada. Usar registros de las tres fuentes de actividad para
  ambas cuentas e incluir perfil visible y compartición de documentos.
  Comprobar que parámetros de titular, tamaño y filtros
  enviados por el cliente carecen de efecto, que la API limita los campos y
  devuelve `Cache-Control: no-store`. Diferenciar una lista vacía de un error
  de consulta. Depende de T01 y T02.

## 2. Inicio

- [x] **T05 — Añadir las lecturas de frontend.**

  Implementar los dos adaptadores sobre `http` con validación del JSON, UUID,
  título, instantes con zona, límite, tipos y claves únicas. Mantener el orden
  del servidor. Invocar cada adaptador con su propio `useDashboardSummary`,
  con revalidación de sesión, aborto y descarte de respuestas obsoletas.
  Depende del contrato de T01 y T02.

- [x] **T06 — Implementar los dos cuadros.**

  Mostrar títulos enlazados, fechas con `<time>` y etiquetas de actividad.
  En Exámenes recientes, enlazar al detalle y a Exámenes, con acceso a
  Documentos si está vacío. En Actividad reciente, enlazar cada tipo a su
  destino privado. Ofrecer carga, vacío y error con reintento independiente,
  conservar el foco dentro del cuadro al reintentar y respetar el bloqueo
  de navegación de Inicio. Adaptar los cuadros a móvil y a títulos largos.
  Depende de T05.

- [x] **T07 — Verificar estados, enlaces y ciclo de sesión en el frontend.**

  Probar límites y respuestas mal formadas, textos y destinos de los tres
  tipos, estado vacío con su acceso, y error de un cuadro con el otro disponible.
  Comprobar que reintentar solo vuelve a consultar el cuadro afectado. Cubrir
  entrada con perfil incompleto, invalidación de sesión y cambio de cuenta
  mientras hay una respuesta pendiente. Verificar que volver a Inicio lee los
  datos vigentes. Depende de T05 y T06.

## 3. Verificación y entrega

- [x] **T08 — Ejecutar los controles y verificar el recorrido en Chromium.**

  Ejecutar las pruebas y los [controles integrados](../../../README.md#controles-integrados)
  con PostgreSQL y almacenamiento aislados. Recorrer a 360 y 1280 px con
  datos ficticios, incluidos perfil incompleto, títulos largos, teclado,
  reintento y los destinos de cada cuadro. Confirmar que un informe pendiente
  está ausente en Actividad reciente, aceptarlo en Informes recibidos y volver
  a Inicio para comprobar que aparece en la posición correspondiente a su
  fecha de aceptación. Verificar que Atrás o una restauración de página no
  vuelvan a mostrar datos de una sesión anterior.
  Registrar comandos, resultados y cualquier limitación. Depende de T03, T04 y T07.

- [x] **T09 — Documentar y solicitar la revisión de implementación.**

  Actualizar el funcionamiento de Inicio, el roadmap y el changelog. Vincular
  la evidencia de los criterios y solicitar a `technical-reviewer` la revisión
  de código, pruebas y resultados. Registrar y resolver los hallazgos según
  la [guía de revisión](../../../docs/development/technical-review.md).
  Depende de T08.

- [ ] **T10 — Entregar para revisión final del usuario.**

  Presentar el recorrido disponible y su evidencia. Registrar el cierre y
  actualizar el estado al recibir la aprobación final del usuario. Depende de T09.

## 4. Cobertura de aceptación

| Criterio | Tareas que lo verifican |
| --- | --- |
| CA-01 — Exámenes recientes y navegación | T03, T07, T08 |
| CA-02 — Orden, límite y destinos de actividad | T03, T07, T08 |
| CA-03 — Transición a informe aceptado y exclusiones | T03, T08 |
| CA-04 — Estados vacíos, fallos y reintento independiente | T04, T07, T08 |
| CA-05 — Aislamiento, cambio de cuenta y respuestas obsoletas | T04, T07, T08 |
| CA-06 — Perfil incompleto, teclado y móvil | T07, T08 |

## 5. Aprobación e implementación — 2026-12-02

El usuario respondió «apruebo, implementa» a la solicitud de aprobar las
tareas y autorizar la implementación y verificación de ambos cuadros.

## 6. Implementación y verificación — 2026-12-02

Los dos cuadros están implementados en `/inicio`. Pasaron las cinco pruebas
focalizadas de la API, 686 pruebas de backend, 424 de frontend, los controles
de ambos componentes y la compilación. Chromium recorrió los cuadros con
datos ficticios en 360 y 1280 px, incluida la aceptación de un informe y la
recuperación independiente de una lectura. [Evidencia](../../../docs/evidence/FEAT-027/README.md).

## 7. Revisión técnica independiente de implementación — 2026-12-02

`technical-reviewer` revisó el código, las pruebas y la evidencia frente a
`e468aa0` y al SDD aprobado. Contrastó titularidad, contrato mínimo, orden,
destinos privados, carga, recuperación y ciclo de sesión.

| Hallazgo | Severidad | Tratamiento |
| --- | --- | --- |
| C-027-01. WebKit puede omitir la semántica de las listas sin marcadores de los dos cuadros. | Baja | Se añadió `role="list"` al componente compartido y una aserción explícita para cada cuadro. El revisor confirmó la corrección por inspección. Pasaron 424 pruebas de frontend, lint, formato, tipos y compilación tras el ajuste. |

La revisión concluyó sin hallazgos pendientes. La verificación en navegador
se realizó en Chromium. Safari y VoiceOver quedan en la matriz de
compatibilidad diferida. [Heurística de listas de WebKit](https://github.com/WebKit/WebKit/pull/19616/files).

Queda pendiente la revisión final del usuario para cerrar la feature.
