# Extracción y revisión de laboratorio

FEAT-012 implementa extracción manual local desde documentos propios guardados,
de cualquier categoría. Original, intento y revisión tienen estados separados.
El titular abre el detalle y pulsa «Extraer datos»; la carga y la consulta no
procesan automáticamente. Una ejecución no acredita validez clínica.

El motor RapidOCR 3.10.0 y la lectura directa de PDF proceden de FEAT-011.
El reconocimiento se limita a las tablas equivalentes al conjunto ficticio:
fecha explícita de emisión y filas con determinación, resultado, unidad y
referencia. No interpreta resultados, convierte unidades ni completa ausencias.
Una ejecución puede terminar sin contenido, ilegible o fuera de alcance. El
conflicto de fecha conserva candidatos y filas legibles.

## Revisión y conservación

`/documentos/:documentId/revision` permite contrastar con la descarga privada,
corregir textos literales, declarar ausencias, excluir filas y añadir omitidas
con página/ubicación. Las regiones originales y los valores del motor permanecen
inmutables; las diferencias y las filas manuales identifican la intervención
del titular. Guardar correcciones persiste el borrador sin confirmarlo.

Confirmar exige al menos una fila incluida y revisión explícita del conjunto.
Una fecha puede quedar ausente o conflictiva sin resolver. La confirmación
crea en una transacción un registro privado de `health`, con documento, intento,
borrador, contenido, actor e instante. Se consulta sin edición, descarte ni
reprocesamiento. No alimenta perfil, resumen ni historial cronológico.

Reemplazar un borrador requiere confirmación. Mientras se procesa, el anterior
sigue consultable y sus escrituras reciben conflicto. Solo una salida revisable
válida lo sustituye; fallos y negativos lo conservan. Los borradores anteriores
permanecen como antecedentes de solo lectura. Un descarte conserva original,
intento y salidas, y permite iniciar otro intento explícito.

## Presentación de la revisión

La cabecera mantiene a mano el documento de origen y la descarga protegida;
los metadatos secundarios se despliegan bajo «Información del documento».
La fecha y los resultados ocupan secciones diferenciadas. Cada fila muestra
su analito, página, inclusión y campos revisados, con indicador textual de
intervención cuando difiere de lo extraído.

«Ver datos del original» permite consultar valores y ubicaciones sin repetir
coordenadas junto a cada campo editable. Las ubicaciones de fecha también se
despliegan; los candidatos de un conflicto permanecen visibles. Una fecha
corregida conserva la página y ubicación declaradas por el titular.

Los confirmados y antecedentes de solo consulta muestran sus valores como
texto completo adaptable, evitando recortes de un campo deshabilitado. Mantienen
procedencia desplegable y no ofrecen operaciones de edición o confirmación.
El pulido visual del 2026-11-10 conserva el contrato y las reglas anteriores;
la aprobación de esa iteración visual se registra aparte del cierre funcional.

## Consistencia y permisos

`processing` coordina intentos, estado versionado, borradores y operaciones UUID.
Todas las operaciones filtran titular y documento, y comprueban pertenencia de
intento, borrador y filas. El personal y el superusuario no obtienen acceso ajeno.
Las escrituras usan sesión y CSRF; las respuestas son `no-store`. Las proyecciones
ordinarias contienen campos admitidos y regiones relevantes, sin texto crudo.

Un cupo singleton y la restricción de intento activo impiden concurrencia de
extracción. Los bloqueos de PostgreSQL son cortos: nunca abarcan OCR, socket o
almacenamiento. Versiones y digest de comando permiten reconocer repeticiones
sin volver a escribir. Reutilizar una operación con otro cuerpo es conflicto.
Un UUID de fila manual tiene alcance dentro de su borrador; los identificadores
de filas del motor se validan contra la propuesta del mismo intento.

Las reservas vencen a los 120 segundos. Consultar/iniciar o reconciliar resuelve
abandonados bajo bloqueo, sin ejecutar extracción. Publicaciones tardías no
pueden afectar un intento posterior ni un confirmado. Ante pérdida de respuesta,
la interfaz consulta lo persistido antes de ofrecer una nueva acción y no reenvía
escrituras. Sesión incierta, cambio de cuenta/ubicación o abandono retiran datos
y descartan respuestas antiguas; no se usa almacenamiento web para estos datos.

## Contrato HTTP

Base: `/api/documents/{document_id}/processing/`.

| Operación | Método y destino | Cuerpo |
|---|---|---|
| Estado | GET base | Sin cuerpo; `draft_id` opcional consulta un antecedente propio. |
| Extraer | POST `start/` | `version`, `operation_id`, `replace_draft`. |
| Guardar | POST `save/` | Versiones/identidades y `data`. |
| Descartar | POST `discard/` | Versiones/identidades, sin `data`. |
| Confirmar | POST `confirm/` | Versiones/identidades y conjunto revisado `data`. |

Las identidades de revisión son `draft_id`, `attempt_id` y UUID `operation_id`;
las versiones son `version` de procesamiento y `draft_version`. Se rechazan
campos no admitidos. Cada comando devuelve la proyección vigente, que también
se recupera por GET. Incluye estado/disponibilidad de fuente, último intento,
borrador con propuesta acotada, confirmado e índice de antecedentes.

El contenido revisado usa `schema_version: 1`, `rows` y `emission_date`.
Cada fila incluye identidad local, `source_id` o null, inclusión, página,
ubicación y los cuatro textos; unidad/referencia ausentes usan null.
La fecha distingue `extracted`, `absent`, `unresolved` y `corrected`; una fecha
corregida exige fecha ISO y procedencia declarada. No modifica los metadatos
del documento ni la propuesta del motor.

Los fallos esperados usan códigos tipados: conflictos/ocupación/confirmados
409; forma inválida 400; recurso ajeno 404; sesión/CSRF 403; infraestructura
503. Un intento finalizado con fallo se consulta como recurso HTTP 200 con
`attempt.state: failed` y `error_code`; ese 200 no declara extracción exitosa.

## Archivos y entorno

Los artefactos originales se guardan privadamente bajo claves internas únicas
`processing/{document}/{attempt}/`, con manifiesto de tamaños y SHA-256. Se
comprueba el contenido persistido antes de publicar. Un fallo entre archivo y
base deja residuos diagnosticables, sin borrar ni sobrescribir antecedentes.
Originales y confirmados son independientes: si la fuente se vuelve inaccesible,
el confirmado sigue consultable con aviso; confirmar/reprocesar exige verificarla.

El extractor solo recibe bytes del original autorizado mediante IPC versionado.
No recibe rutas, comandos, referencias esperadas, credenciales ni el almacén
documental. La imagen contiene código/modelos verificados y no tiene red.
Límites: una extracción, 2 CPU, 4 GiB sin swap adicional, 128 procesos,
300 dpi/40 megapíxeles por página rasterizada, tmpfs de 512 MiB y salidas de
64 MiB. El plazo de extracción es 30 segundos; el intercambio total, 60.

El supervisor inicia un proceso nuevo, recoge/mata su grupo y termina después
de responder. Docker reinicia el contenedor y retira los procesos restantes y
el temporal. Antes de anunciar el socket espera 10,2 segundos para satisfacer
la política de reinicio. Durante esa preparación un intento puede informar
indisponibilidad; no se encola ni se repite automáticamente.

La [guía operativa](../development/processing.md) contiene comandos reproducibles.
La evidencia y límites están en las [tareas de FEAT-012](../../spec/features/FEAT-012-extraccion-revision-laboratorio/tasks.md).
