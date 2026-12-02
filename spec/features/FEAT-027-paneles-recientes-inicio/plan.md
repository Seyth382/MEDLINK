# FEAT-027 — Plan técnico de los cuadros de Inicio

Estado: Plan técnico aprobado por el usuario.
Fecha de preparación: 2026-12-02.
Base: [Especificación aprobada](spec.md#7-aprobación-de-la-especificación--2026-12-02).
Aprobación: Usuario, 2026-12-02. Véase la sección 5.

## 1. Consultas en Salud

Las dos lecturas derivan sus resultados de los modelos persistidos de Documentos,
Salud e Informes. La entrega puede usar el esquema y las dependencias actuales.

- **Exámenes recientes.** Compartir con `own_exams` la selección de documentos
  propios guardados con categoría `examen` y el orden `-uploaded_at, -id`.
  La consulta de Inicio proyecta `id`, `title` y `uploaded_at` y pide las
  primeras tres filas. Exámenes continúa enriqueciendo su consulta con los
  estados y tratamientos que necesita su lista paginada.
- **Actividad reciente.** Proyectar tres fuentes a las mismas cuatro columnas
  y tipos. Usar los documentos propios guardados para `document_saved`, las
  confirmaciones de laboratorio de documentos propios guardados para
  `results_confirmed` y `own_accepted_reports` para `report_accepted`.
  `occurred_at` procede respectivamente de `uploaded_at`, `confirmed_at` y
  `decided_at`. El título procede del documento o, para un informe, del informe.
  Las dos primeras acciones usan el UUID del documento y la tercera el del
  informe. Filtrar por sesión y estado en cada consulta fuente.
- Combinar las tres proyecciones de actividad mediante `UNION ALL` en una
  sola sentencia y aplicar al conjunto el orden `-occurred_at, kind, -id` y
  el límite de cinco. La clave `kind` e `id` identifica cada acción y admite
  que un documento guardado y su confirmación aparezcan como dos filas. Esta
  lectura no necesita recorrer los valores clínicos de un laboratorio ni el
  cuerpo de un informe. El instante que se ordena es el de la acción, aunque
  la fecha del examen o del informe sea distinta o falte.

La unión sigue el patrón de la cronología con una proyección propia para
Inicio. PostgreSQL devuelve un subconjunto estable al combinar el límite con
un orden único. [Consulta de Historial](../../../src/backend/apps/health/history.py) ·
[Django 5.2, unión de consultas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#union) ·
[PostgreSQL 17, límite y orden](https://www.postgresql.org/docs/17/queries-limit.html).

## 2. API y acceso

Agregar dos lecturas independientes en las rutas vigentes de Salud. Seguir
el patrón de los resúmenes de Consultas y Medicamentos con `AccessView`,
autenticación de sesión activa, serializadores DRF y `Cache-Control: no-store`.
La titularidad se toma de `request.user`. Los parámetros de la solicitud no
cambian el titular, el alcance ni el límite.

| Ruta GET | Campos de cada elemento en `results` | Máximo |
| --- | --- | --- |
| `/api/history/exams/summary/` | `id`, `title`, `uploaded_at` | 3 |
| `/api/history/activity/summary/` | `kind`, `id`, `title`, `occurred_at` | 5 |

Las fechas se serializan como instantes ISO 8601 con zona UTC. Las lecturas
exitosas sin resultados devuelven `200` con `{"results": []}`. La sesión
inválida y las fallas de lectura usan los errores de `AccessView`, de modo
que el cliente distingue ambos de la lista vacía. Las respuestas incluyen
solo los campos del contrato. El frontend resuelve los enlaces y cada destino
mantiene su autorización por recurso.

## 3. Integración en Inicio

- Reemplazar los dos cuadros de «Próximamente» en sus ubicaciones actuales.
  Mantener su jerarquía en móvil y escritorio. Usar secciones con encabezado,
  listas, enlaces nativos, foco visible y ajuste de títulos largos. Mostrar la
  fecha de carga o de la acción en español y en la zona del navegador, con el
  instante original en `<time datetime>`. Conservar el orden del servidor.
- Ejecutar dos lecturas independientes con `http` y `useDashboardSummary`.
  Validar la estructura de la respuesta y su límite, UUID, título, fecha
  interpretable con zona, tipos de actividad admitidos y claves únicas antes
  de renderizar enlaces. Una respuesta mal formada se trata como error del
  cuadro correspondiente.
- Mostrar el título del examen como enlace a `/documentos/{id}` y «Ver todos
  los exámenes» a `/examenes`. Si la lista está vacía, el cuadro ofrece ir
  a `/documentos` para cargar un examen.
  En Actividad reciente los destinos para `document_saved`, `results_confirmed`
  y `report_accepted` son respectivamente `/documentos/{id}`,
  `/documentos/{id}/revision` e `/informes/recibidos/{id}`. Usar el título junto
  a la acción para que el enlace se pueda distinguir aunque se repita el título.
- Dar a cada cuadro sus propios estados de carga, vacío y error. Al reintentar,
  enfocar el encabezado del cuadro si desaparece el botón. Anunciar carga y
  error sin mover el foco cuando termina la consulta. Aplicar a enlaces y
  botones el bloqueo de navegación que ya usa Inicio durante operaciones de
  cuenta o perfil, manteniendo disponible el texto del cuadro.
- Reutilizar el montaje de Inicio por ruta y cuenta, el retiro de vistas
  privadas por `useAccess`, el aborto en `useDashboardSummary` y la
  revalidación ante `session_required`. Verificar que el estado anterior se
  retira al invalidar la sesión, incluso al restaurar la página con Atrás.
  Las respuestas pendientes de una vista retirada se descartan.

## 4. Verificación prevista

| Criterios | Evidencia esperada |
| --- | --- |
| CA-01 | Prueba de API contra PostgreSQL compara identificadores con la primera página de Exámenes, incluidos empates, estados de procesamiento y exclusiones. Prueba de Inicio comprueba los destinos. |
| CA-02 y CA-03 | Pruebas de API con fechas clínicas distintas de los instantes, empates entre fuentes, más de cinco registros de una fuente, dos acciones sobre un documento y transición de informe pendiente a aceptado. Incluir informes rechazados o retirados. Comprobar destinos y etiquetas en Inicio. |
| CA-04 | Pruebas de frontend con vacíos reales, error de red, respuesta inválida, reintento y lectura paralela completa del otro cuadro. |
| CA-05 | Pruebas de API sin sesión, con dos titulares, compartición y visibilidad habilitadas, y parámetros ajenos. Comprobar campos exactos y `no-store`. En frontend, invalidar la sesión con una respuesta pendiente y alternar cuentas. Verificar vuelta a Inicio desde otra ruta y restauración de la página en navegador. |
| CA-06 | Recorrido en Chromium de escritorio y móvil con datos ficticios, perfil incompleto, teclado y títulos largos. Registrar estados y rutas comprobadas en la evidencia de la feature. |

Ejecutar las pruebas temáticas y los controles de backend y frontend con
PostgreSQL y almacenamiento de pruebas aislados. [Controles integrados del README](../../../README.md#controles-integrados).

Actualizar la documentación de Inicio, el roadmap y el registro de cambios
al entregar la implementación.

## 5. Aprobación del plan y autorización de tareas — 2026-12-02

El usuario respondió «si» a «¿Apruebas el plan para que prepare las tareas y
las pase a revisión técnica?». Quedó aprobado el plan y se autorizó preparar
las [tareas](tasks.md) y revisar el diseño con `technical-reviewer`.

## 6. Revisión técnica independiente del diseño — 2026-12-02

`technical-reviewer` contrastó la especificación, el plan y las tareas con la
constitución y el código de Exámenes, Historial, Informes y sesión en la base
`e468aa0`. Revisó la procedencia, el orden, la privacidad, la recuperación
ante errores y la cobertura de los criterios de aceptación.

| Hallazgo | Severidad | Tratamiento |
| --- | --- | --- |
| SDD-027-01. CA-03 cubría en forma explícita la transición de un informe en la API. Faltaba verificar el regreso a Inicio tras aceptarlo. | Media | T08 exige comprobar en Chromium la ausencia del informe pendiente, aceptarlo en Informes recibidos y verificar su posición en Inicio por fecha de aceptación. La matriz vincula T03 y T08 con CA-03. El revisor confirmó la corrección. |

La revisión concluyó sin hallazgos pendientes. Se incorporó a T04 la sugerencia
de usar registros de las tres fuentes de actividad para ambas cuentas en la
prueba de aislamiento. La revisión se hizo por lectura de documentos y código.
Las pruebas de aplicación y el recorrido en Chromium quedan para la etapa de
implementación. [Tareas revisadas](tasks.md).
