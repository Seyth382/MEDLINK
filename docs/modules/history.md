# Historial cronológico propio

FEAT-013 reúne los laboratorios confirmados de FEAT-012, incluidos los previos,
desde «Historial médico» del dashboard de escritorio y móvil o `/historial`.
No exige completar el perfil. El alcance y criterios aprobados están en la
[spec](../../spec/features/FEAT-013-historial-cronologico/spec.md); las
[tareas](../../spec/features/FEAT-013-historial-cronologico/tasks.md) registran
verificación, revisión técnica y cierre aprobado por el usuario el 2026-11-11.
La feature y la fase 3 están completadas en el alcance vigente; posibles ajustes
posteriores se definirán cuando el usuario los solicite.

## Consulta y contrato

`GET /api/history/?page=N` requiere sesión. Devuelve `count`, `next`, `previous`
y `results`, con veinte entradas por página. Cada entrada contiene:

| Campo | Significado |
|---|---|
| `document_id`, `title` | Identidad y título del documento de origen. |
| `emission_date` | Fecha calendario revisada, o `null` para ausencia/conflicto. |
| `date_mode` | `extracted`, `corrected`, `absent` o `unresolved`. |
| `result_count` | Número de filas incluidas; no cuenta las excluidas. |
| `confirmed_at` | Instante técnico de confirmación, distinto de emisión. |

La interfaz identifica el tipo Laboratorio. Ordena por emisión descendente con
nulos al final, confirmación descendente e identificador documental descendente.
Las fechas corregidas se atribuyen al titular; ausencias y conflictos se agrupan
como «Sin fecha de emisión definida», también en páginas posteriores. No se
sustituyen fechas desconocidas con carga o metadatos del documento.

La página es un entero positivo; su ausencia abre la primera. Un parámetro
inválido, repetido o una página inexistente recibe 404 `invalid_page`. La primera
vacía devuelve 200 con `count: 0` y `results: []`; una caída de base devuelve
503 `unavailable`. Conserva los errores de sesión y `Cache-Control: no-store`.
No permite métodos de escritura ni elegir otro titular. Parámetros adicionales
no amplían el conjunto propio ni cambian el tamaño de página.

## Implementación y privacidad

[`apps.health.history`](../../src/backend/apps/health/history.py) filtra por
`document.owner` de la sesión. Deriva fecha nullable con `Case`, `KT` y `Cast`,
y resume filas mediante `jsonb_path_query_array` / `jsonb_array_length` en
PostgreSQL. La proyección `values` solo devuelve los seis campos del contrato.
Orden, recuento y límites se ejecutan en base; no se carga contenido completo
para tarjetas ni se consulta por entrada. No hay cambios de esquema ni datos.

La lista no abre originales ni llama a `processing.snapshot` o reconciliación.
Por eso un fallo de archivo no oculta confirmados persistidos. «Ver resultados»
abre `/documentos/:id/revision` y el vínculo documental abre `/documentos/:id`:
reutilizan las consultas y descarga protegidas de
[procesamiento](processing.md) y [documentos](documents.md). La disponibilidad
se comprueba allí, conservando procedencia y contenido ante un fallo temporal.

[`HistoryPage`](../../src/frontend/src/features/history/HistoryPage.tsx) vive
dentro del control de sesión de `App`, con clave de ubicación y cuenta. Usa
`location.search` como fuente, reemplaza cada página, cancela lecturas al
desmontarse y descarta respuestas obsoletas aunque el transporte no las aborte.
La sesión incierta retira la pantalla. Reintentar o volver a una ruta hace una
lectura nueva; no hay caché médica persistente ni acumulación de páginas.
El cliente valida proyección, recuento y enlaces y construye destinos locales.
La URL conserva la página al recargar y usar Atrás/Adelante.

## Fuentes técnicas y comprobaciones

Consultadas el 2026-11-11: [expresiones Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/expressions/),
[funciones JSONB PostgreSQL 17](https://www.postgresql.org/docs/17/functions-json.html)
y [paginación DRF](https://www.django-rest-framework.org/api-guide/pagination/).
La evidencia de producto y los límites se registran en
[FEAT-013](../evidence/FEAT-013/README.md). No se ejecuta OCR nuevo para esta
consulta ni se atribuyen al historial métricas de calidad del extractor.
