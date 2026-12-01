# FEAT-022 — Tareas de la ventana de Exámenes

Estado: Completada. 18/18 tareas y revisión final aprobada por el usuario.
Fecha de preparación: 2026-11-23.
Fuentes: [especificación](spec.md) y [plan técnico](plan.md), aprobados el 2026-11-23.
Autorización de preparación: [plan, sección 7](plan.md#7-aprobación-del-plan-y-autorización-de-tareas--2026-11-23).

Las 18 tareas describen implementación, verificación y entrega del alcance
aprobado. Su ejecución fue autorizada por el usuario según la sección 6.
Las comprobaciones utilizarán cuentas, documentos y almacenamiento ficticios
en los entornos aislados existentes.

La revisión independiente del diseño SDD precede a la aprobación humana que
habilita implementar. T17 corresponde a una revisión independiente posterior,
sobre el código y su evidencia; T18 requiere la revisión final del usuario.

## 1. Consulta y API privada

- [x] **T01 — Consultar exámenes propios con su estado documental.**

  Dependencias: ninguna.

  Resultado verificable. La consulta en `apps.health.exams` parte de documentos
  propios guardados de categoría `examen` y reutiliza la proyección de estados
  de Historial. Incluye exámenes no procesados o con extracción fallida y
  excluye otras categorías, reservas, cargas fallidas y documentos recibidos.
  Ordena por carga e ID descendentes, sin modificar el orden de Historial.
  No lee originales ni inicia procesamiento.

- [x] **T02 — Proyectar tratamientos y paginación en una misma lectura.**

  Dependencias: T01.

  Resultado verificable. Cada examen incorpora todos sus tratamientos propios
  mediante la subconsulta ordenada del plan, con UUID y nombre vigente.
  Cero asociaciones produce un array vacío comprobado. La consulta principal
  conserva una fila por documento y utiliza la paginación existente de veinte
  con recuento por ventana. Filas, estados, nombres, asociaciones y recuento
  pertenecen a la misma instantánea SQL; no hay consultas adicionales por fila
  ni respuesta parcial si falla la consulta de asociaciones.

- [x] **T03 — Exponer la API de consulta de Exámenes.**

  Dependencias: T02.

  Resultado verificable. `/api/history/exams/` aplica sesión activa,
  `Cache-Control: no-store` y la proyección del plan, sin campos privados
  innecesarios. Solo admite GET, HEAD y OPTIONS. Página ausente abre la primera;
  página inválida, repetida o inexistente devuelve `invalid_page`; primera
  vacía devuelve 200 con lista vacía y enlaces nulos. Sesión no válida y caída
  de base conservan sus errores. Parámetros ajenos no permiten cambiar titular,
  categoría, orden ni tamaño de página.

- [x] **T04 — Verificar selección, estados y asociaciones en PostgreSQL.**

  Dependencias: T03.

  Resultado verificable. Pruebas en Salud cubren todas las categorías y estados
  de guardado, estados de extracción y confirmación, fechas ausentes y exámenes
  que no admiten extracción. Cubren cero, uno y varios tratamientos, cambios
  de nombre, asociación y retiro del último vínculo mediante los servicios
  existentes. Verifican que recargar la consulta conserva el estado guardado,
  mantiene únicos documentos y recuentos y no altera originales ni resultados.

- [x] **T05 — Verificar privacidad y contrato de solo consulta.**

  Dependencias: T03.

  Resultado verificable. Dos cuentas, sesiones reales y permisos compartidos
  demuestran que una cuenta no obtiene exámenes, cantidades o tratamientos de
  otra por parámetros o identificadores. Vínculos cruzados inválidos creados
  solo en fixtures aislados no exponen tratamientos ajenos. Sesión ausente,
  cuenta inactiva, métodos no admitidos, errores de servicio y cabeceras
  conservan el contrato. Consultar no produce cambios de negocio ni ejecuta
  carga, extracción, confirmación o aceptación. No se atribuye autenticación
  real a pruebas que utilicen identidad forzada.

- [x] **T06 — Verificar paginación, consistencia y dependencia del original.**

  Dependencias: T03.

  Resultado verificable. Más de veinte exámenes con fechas de carga iguales
  se recorren en el orden previsto, sin duplicados en un conjunto estable;
  asociaciones múltiples no alteran recuentos. Páginas y parámetros inválidos
  reciben sus errores. Pruebas con otra conexión de PostgreSQL y cambios de
  asociaciones o nombres verifican una respuesta coherente anterior o posterior
  al cambio. Se mide una consulta de colección, separada de las de sesión.
  El listado sigue disponible ante original inaccesible, sin abrirlo durante
  la consulta; la descarga privada existente informa su fallo al solicitarla.

## 2. Navegación y pantalla

- [x] **T07 — Implementar el adaptador de lectura de Exámenes.**

  Dependencias: T03.

  Resultado verificable. `features/exams/api.ts` valida HTTP, estructura,
  paginación, estados, fechas, UUID y categoría obligatoria `examen`.
  `treatments` debe ser un array presente con nombres válidos y UUID únicos;
  la página no puede repetir documentos. Se reutilizan los parsers y etiquetas
  necesarios mediante exportaciones acotadas de `treatmentsApi`, sin cambiar
  consumidores existentes. Una respuesta inválida genera error, sin tratamientos
  vacíos por defecto. Los enlaces de API se validan contra su endpoint y los
  destinos de interfaz se construyen localmente.

- [x] **T08 — Incorporar la ruta protegida de Exámenes.**

  Dependencias: ninguna.

  Resultado verificable. `/examenes` se integra en `App` y su composición
  privada; exige sesión comprobada, sin exigir perfil completo. La pantalla
  se monta con clave por cuenta y ubicación y admite enlace directo, recarga
  y Atrás/Adelante. Sesión incierta retira la vista y el visitante se dirige al
  ingreso mediante el control existente.

- [x] **T09 — Presentar exámenes, tratamientos y accesos a sus fuentes.**

  Dependencias: T07 y T08.

  Resultado verificable. `ExamsPage` usa el estilo vigente, cabecera, título
  «Exámenes» y navegación a Inicio, Documentos y Tratamientos. Cada tarjeta
  presenta título, fecha documental o ausencia explícita, estado y todos los
  tratamientos asociados como enlaces. Solo un array vacío válido muestra
  «Sin tratamiento». El detalle documental conserva el acceso al original;
  «Ver resultados» se ofrece únicamente cuando hay confirmación. No se añaden
  editores ni nuevos flujos de carga.

- [x] **T10 — Incorporar paginación, recuperación y foco accesible.**

  Dependencias: T09.

  Resultado verificable. La interfaz usa `?pagina=N` y la API `?page=N`,
  reutilizando la lectura de colecciones prevista en el plan. Distingue carga,
  vacío, error, página inválida y sesión no válida. Ofrece reintento y retorno
  explícito a la primera página, sin bucles automáticos. Retira los datos en
  carga o error, cancela consultas y descarta respuestas tardías ante cambios
  de ubicación/cuenta o sesión incierta, sin caché médica persistente.
  Encabezado, reintento, enlaces y paginación mantienen foco y uso con teclado;
  carga y errores se anuncian con los patrones accesibles existentes.

- [x] **T11 — Activar Exámenes desde Inicio y el menú.**

  Dependencias: T08 y T09.

  Resultado verificable. El menú lateral y la tarjeta de Exámenes enlazan a la
  nueva pantalla; la tarjeta presenta «Ver exámenes». Ambos respetan el bloqueo
  durante escrituras y dejan de indicar «Próximamente» para ese acceso.
  Los otros indicadores y el panel «Exámenes recientes» conservan su alcance.

- [x] **T12 — Verificar adaptador, pantalla y recuperación de la consulta.**

  Dependencias: T07, T09 y T10.

  Resultado verificable. Pruebas de frontend cubren los estados y datos del
  alcance, varias asociaciones, ausencia de fecha, enlaces correctos y acceso
  condicionado a resultados. Incluyen respuestas incompletas o mal formadas,
  tratamientos ausentes/no válidos, UUID/documentos duplicados, enlaces de
  paginación ajenos, lista vacía real, página fuera de rango y reintento.
  Un fallo nunca se muestra como vacío o «Sin tratamiento». Comprueban foco
  y navegación con teclado en los estados afectados.

- [x] **T13 — Verificar rutas, sesión y regresiones de integración.**

  Dependencias: T08, T10 y T11.

  Resultado verificable. Pruebas de rutas y dashboard cubren la entrada desde
  tarjeta/menú, perfil incompleto, visitante, sesión incierta, cierre, cambio
  de cuenta/ubicación y respuestas tardías incluso si no se cancela el
  transporte. Verifican clave por cuenta/ubicación, recarga de la consulta y
  retirada de datos. Documentos, Historial, sus parsers y los accesos no
  habilitados del dashboard conservan sus recorridos.

## 3. Verificación, evidencia y entrega

- [x] **T14 — Ejecutar los controles del backend y frontend afectados.**

  Dependencias: T04, T05, T06, T12 y T13.

  Resultado verificable. Se ejecutan los comandos documentados en el
  [README](../../../README.md#controles-integrados): Ruff, Django check,
  pytest con PostgreSQL aislado, y lint, formato, tipos, Vitest y build del
  frontend. `makemigrations --check --dry-run` confirma ausencia de cambios
  de modelos. Se registran comandos, resultados y limitaciones sin ocultar
  fallos ni afirmar comprobaciones no realizadas. Las correcciones relevantes
  vuelven a comprobarse en su alcance.

- [x] **T15 — Comprobar el recorrido real y la presentación adaptable.**

  Dependencias: T14.

  Resultado verificable. Con cuentas y documentos ficticios se verifica en
  desarrollo y preview, a 360/1280 px, entrada desde Inicio/menú y ruta directa,
  recarga, Atrás/Adelante, paginación, nombres largos, muchos tratamientos,
  teclado y foco, sin desbordamiento horizontal. Se comprueba el viaje al
  documento, resultados disponibles y tratamiento, con retorno y lectura
  actualizada tras cambiar asociaciones; una nueva sesión conserva la
  organización. Se registra evidencia y sus límites; no se confunde jsdom
  con comprobación visual ni con la matriz de dispositivos reales diferida.

- [x] **T16 — Actualizar documentación y evidencia del funcionamiento.**

  Dependencias: T14 y T15.

  Resultado verificable. Documentación modular de Exámenes y sus relaciones,
  navegación del dashboard, índices, roadmap y changelog reflejan lo disponible.
  Las tareas y `docs/evidence/FEAT-022/` relacionan criterios, pruebas,
  recorrido real y limitaciones. Solo se completan tareas con evidencia; la
  revisión final del usuario permanece pendiente.

- [x] **T17 — Obtener la revisión independiente del código y la evidencia.**

  Dependencias: T16.

  Resultado verificable. `technical-reviewer` contrasta el código y las pruebas
  con el SDD aprobado y los controles aportados, sin editar ni ejecutar suites.
  El principal registra su informe y el tratamiento de hallazgos en estas
  tareas, corrige dentro del alcance aprobado y obtiene nueva revisión de los
  hallazgos afectados cuando corresponda. No quedan hallazgos críticos o altos
  pendientes ni riesgos importantes aceptados sin decisión del usuario.

- [x] **T18 — Presentar el resultado para revisión final del usuario.**

  Dependencias: T17.

  Resultado verificable. Se entregan comportamiento disponible, verificaciones
  y pendientes; se registra la aprobación final con fecha solo cuando el
  usuario la conceda. El cierre requiere criterios cubiertos, documentación
  actualizada y revisión final; preparar o implementar no cierra la feature.
  Publicar o integrar ramas requiere su autorización correspondiente.

## 4. Cobertura de los criterios de aceptación

| Criterio | Tareas y evidencia prevista |
|---|---|
| CA-01 | T08, T11, T13 y T15: sesión, perfil incompleto, tarjeta, menú y ruta directa. |
| CA-02 | T01, T04 y T05: categorías/guardado, procesamiento independiente y exclusión de recibidos. |
| CA-03 | T01, T04, T07, T09 y T12: título, fecha ausente y estado real. |
| CA-04 | T02, T04, T07, T09 y T12: cero/uno/varios tratamientos, enlaces y unicidad. |
| CA-05 | T04 y T15: cambios mediante Historial, último vínculo, persistencia y nueva consulta. |
| CA-06 | T01, T06, T09, T12 y T15: detalle, original, resultados y fallo de almacenamiento. |
| CA-07 | T02, T03, T06, T07, T10, T12 y T15: páginas, orden, recuentos, URL y recuperación. |
| CA-08 | T01, T02, T03 y T05: dos titulares, acceso compartido y parámetros manipulados. |
| CA-09 | T08, T10, T13 y T15: sesión, cuenta/ubicación, respuestas tardías y ausencia de persistencia médica en el navegador. |
| CA-10 | T02, T03, T07, T10 y T12: carga, vacío real, error, sesión y asociaciones inválidas. |
| CA-11 | T08 a T15: navegación, foco, textos largos, adaptación visual y regresiones. |

## 5. Estado de la preparación

Este desglose deriva del plan aprobado y no añade capacidades de producto.
La [revisión independiente del SDD completo](plan.md#8-revisión-independiente-del-diseño-sdd--2026-11-23)
se completó el 2026-11-23 sin hallazgos confirmados ni bloqueos técnicos.
Al preparar el desglose quedaron pendientes de aprobación las 18 tareas.
La aprobación posterior para implementar y verificar se registra en la sección 6.

Verificación documental del 2026-11-23: `git diff --check` sin errores;
siete documentos UTF-8/LF sin espacios finales, 381 enlaces locales y anclas
nuevas comprobados. Las 18 tareas tienen identificadores consecutivos únicos,
dependencias válidas sin ciclos y cobertura de los once criterios. Estados
coherentes: spec y plan aprobados, tareas en borrador. Solo existen los tres
documentos SDD de FEAT-022; no se ejecutaron pruebas de producto ni servicios.

## 6. Aprobación de tareas e implementación — 2026-11-23

El usuario indicó «aprobado, marcalo e implementa». Se registra la aprobación
de las 18 tareas y la autorización para implementar y verificar FEAT-022.
La revisión final y el cierre permanecen pendientes.

## 7. Evidencia de implementación — 2026-11-23

Disponible `/examenes` y `GET /api/history/exams/`, con selección propia,
asociaciones completas, una fila por examen, estados y enlaces a las fuentes.
No se añadieron dependencias, modelos o migraciones. La [evidencia](../../../docs/evidence/FEAT-022/README.md)
registra los controles y las cuatro comprobaciones adaptables en desarrollo y
preview con datos ficticios, descarga, nueva sesión, cambio de asociaciones y
dos cuentas. Las capturas fueron inspeccionadas por el principal y dos por el
revisor independiente. La suite general inicial terminó con 637 pruebas correctas y un fallo por el
fixture incompleto de DocumentAccess, ya corregido y repetido con 6/6 pruebas
temáticas correctas. No se repitió la suite general completa sobre el estado
final. En frontend pasaron 346/347 en la ejecución serial y, tras actualizar
la expectativa antigua del menú y ampliar casos, 22/22 pruebas afectadas,
controles y build. La limitación general queda explícita en la evidencia.

## 8. Revisión técnica independiente de implementación — 2026-11-23

Delegada seleccionando `technical-reviewer`, con base `main` en `36703f1` y
archivos nuevos y modificados sin commit. El revisor inspeccionó SDD,
constitución, consultas, autorización y dependencias reutilizadas; adaptador,
pantalla, estilos, rutas, sesión, dashboard y pruebas, además de documentación,
mediciones y capturas. Informe: **sin hallazgos confirmados de severidad crítica,
alta, media o baja, ni bloqueos técnicos identificados en el código**.
No hubo hallazgos que corregir ni riesgos importantes aceptados por el agente.

Los resultados aportados fueron backend temático 6/6, Ruff y formato,
Django check y ausencia de nuevas migraciones; frontend lint, formato, tipos,
build y 22/22 pruebas afectadas. La regresión serial anterior tuvo 346/347
correctas, con una expectativa antigua del menú posteriormente corregida y
comprobada. El revisor leyó las ampliaciones de pruebas de cambio de cuenta,
respuestas tardías, asociaciones múltiples, página inválida y error de BD.
El resultado de la suite general backend estaba pendiente al emitir el informe
por un fixture inicial ya corregido y verificado temáticamente.

El revisor no ejecutó suites, builds o servicios ni modificó archivos. Los
resultados son evidencia aportada; la inspección no garantiza ausencia de
defectos ni prueba rendimiento bajo carga o la matriz de dispositivos diferida.
La restricción de solo lectura fue conductual, sin sandbox independiente.
La revisión no concede aprobación final ni cierra la feature.

### Seguimiento de evidencia general

El revisor recibió el resultado definitivo: 637 correctas y un fallo del
fixture inicial en la suite general, corregido y comprobado mediante la
repetición temática 6/6. Confirmó **sin hallazgos ni observaciones técnicas
accionables de código**. Conserva la limitación de que no se repitió toda la
suite backend sobre el estado final; no se afirma una ejecución general final
completamente satisfactoria. La revisión final del usuario permanece pendiente.

En ese corte se completaron 17/18 tareas. El cierre posterior consta en la
sección 10.

## 9. Tarjetas navegables de Inicio — 2026-11-28

El usuario solicitó seleccionar la tarjeta completa, retirar «Ver documentos»
y «Ver exámenes» y usar el color del icono al pasar el cursor. El ajuste aplica
también el color con foco de teclado. Medicamentos abre el editor existente de
medicamentos y otros tratamientos de Mi perfil. Próxima consulta indica
«Próximamente». Las tarjetas con destino respetan el bloqueo previo.

Pasaron 115 pruebas de Inicio, Exámenes, Documentos y Mi perfil, además de
lint, formato, tipos y build en Docker. En Chromium con datos ficticios se
comprobó que cada fondo coincide con el color de su icono, que el clic en el
margen de la tarjeta abre su destino y que Exámenes se abre con Tab y Enter.
En móvil se comprobó el toque sobre Medicamentos. Los tamaños de 360 y 1280 px
no presentan desbordamiento horizontal.

`technical-reviewer` revisó código, pruebas y evidencia sin hallazgos
accionables ni bloqueos. Señaló que la clase genérica `documents` coincidía
con la de la pantalla Documentos. Se acotaron los modificadores de color a
las tarjetas de Inicio para eliminar esa dependencia del orden del CSS. Pasaron
de nuevo los controles y el recorrido en Chromium. El revisor confirmó la
observación resuelta y no identificó hallazgos nuevos.

## 10. Revisión final y cierre — 2026-11-28

El usuario solicitó cerrar las features y publicar sus cambios en GitHub.
Se registra la aprobación final de FEAT-022 y se completa T18. El cierre
incluye la consulta de exámenes, los accesos de Inicio y la evidencia de
controles y revisión independiente. El usuario autorizó los commits y la
publicación en la rama de trabajo. [Evidencia](../../../docs/evidence/FEAT-022/README.md).
