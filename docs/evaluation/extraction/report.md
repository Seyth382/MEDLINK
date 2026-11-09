# FEAT-011 — Informe comparativo final

Fecha: 2026-11-09. Configuración: `local-v2`.
Estado: revisión humana de correspondencias y revisión final aprobadas por el
usuario el 2026-11-09 con «ok, aprobado y revision completa». Confirmación
registrada por declaración explícita del usuario en el chat, sin correcciones
de correspondencia solicitadas. Se conserva separadamente la inspección previa
del agente IA; no se atribuye a la IA la revisión humana.

## Resultado y recomendación final de la evaluación

**RapidOCR es la candidata recomendada para una futura integración:** obtuvo
coincidencia estricta en los doce casos durante las tres pasadas y todos los
intentos quedaron dentro de 30 segundos. Tesseract incumple coincidencia estricta
en cuatro casos en cada pasada. La aprobación completa esta evaluación; la
integración y el procesamiento de documentos de cuentas requieren otra feature.

[Evaluación final identificada](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/evaluation-final.json),
[confirmación humana y aprobación](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/human-approval.json) y
[validación del recálculo](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/final-validation.json).
Se recalcularon los seis informes en la copia derivada, conservando íntegros
los [resultados provisionales](report-provisional.md). Los pares, predicciones,
lecturas crudas y tiempos de extracción no cambiaron; se registró la confirmación
humana y las métricas y la recomendación permanecieron idénticas.

| Resultado, tres pasadas | Tesseract | RapidOCR |
|---|---:|---:|
| Intentos reales | 36/36 | 36/36 |
| Casos con coincidencia estricta | 24/36 | 36/36 |
| Campos esperados E | 372 | 372 |
| Valores producidos P | 360 | 372 |
| Correctos C | 348 | 372 |
| Incorrectos I | 12 | 0 |
| Omitidos O | 12 | 0 |
| Adicionales A | 0 | 0 |
| Precisión C/P | 96.6667% | 100.0000% |
| Recuperación C/E | 93.5484% | 100.0000% |
| Mediana por documento, segundos | 0.232 | 0.198 |
| Peor tiempo observado, segundos | 1.462 | 7.033 |

Son doce casos repetidos tres veces por alternativa, no 36 documentos
independientes. Se suman conteos y recalculan cocientes. Cada pasada tiene 124
campos esperados y 31 filas; los tres negativos no aportan valores esperados.
No hubo errores técnicos, tiempos agotados, formatos no soportados, valores
adicionales ni filas duplicadas en esta corrida. El contenido fue idéntico entre
pasadas para cada alternativa. Ausencias y conflicto se conservan separados de
valores; en negativos precisión y recuperación son «No aplica», con conteos cero.

## Resultados por caso

| Caso | Formato / familia | Tesseract, estrictos | RapidOCR, estrictos | Observación |
|---|---|---:|---:|---|
| LAB-01 | PDF / FAM-01 | 3/3 | 3/3 | Tabla base, lectura directa compartida. |
| LAB-02 | PNG / FAM-01 | 0/3 | 3/3 | Tesseract conserva `70-100` donde se espera `70 - 100`. |
| LAB-03 | JPEG / FAM-01 | 0/3 | 3/3 | Tesseract pierde la fila de Sodio al agrupar líneas inclinadas y conserva `70-100`. |
| LAB-04 | PDF / FAM-01 | 0/3 | 3/3 | PDF rasterizado: diferencia `70-100` en Tesseract. |
| LAB-05 | PDF / FAM-05 | 3/3 | 3/3 | Dos páginas y dos Glucosa distintas conservadas. |
| LAB-06 | PDF / FAM-06 | 3/3 | 3/3 | Signos, ceros, decimales y resultados cualitativos conservados. |
| LAB-07 | PNG / FAM-07 | 0/3 | 3/3 | Ausencias conservadas; diferencia `70-100` en Tesseract. |
| LAB-08 | PDF / FAM-08 | 3/3 | 3/3 | Se conserva emisión del 14; la muestra del 12 no la sustituye. |
| LAB-09 | PDF / FAM-09 | 3/3 | 3/3 | Sin contenido útil; cero datos inventados. |
| LAB-10 | PNG / FAM-10 | 3/3 | 3/3 | Ilegible; cero datos inventados. |
| LAB-11 | PDF / FAM-11 | 3/3 | 3/3 | Receta fuera de alcance; cero datos inventados. |
| LAB-12 | PDF / FAM-12 | 3/3 | 3/3 | Dos candidatos de emisión y tres filas; no se elige una fecha. |

Se conservan literalmente espacios, signos y separadores. El comparador admite
recorte y colapso de espacios, no eliminar espacios significativos alrededor de
un guion; las diferencias anteriores no se corrigen ni reinterpretan. Las
12 discrepancias de campos de Tesseract son cuatro por pasada; la fila omitida
aporta cuatro campos omitidos en cada una. Las filas quedan: 78 correctas,
12 incorrectas y 3 omitidas sobre 93 esperadas. RapidOCR conserva las 93.
FAM-01 agrupa LAB-01–04 y sus cuatro variantes relacionadas, siempre visibles.

## Ruta real y tiempos

Ambas alternativas comparten PDFium y estructuración para los PDF con texto.
Ese resultado no demuestra una ventaja entre motores OCR. En cada alternativa
hay 21 intentos directos y 15 OCR, incluidos negativos.

| Alternativa / ruta | Intentos | Mediana, segundos | Máximo, segundos |
|---|---:|---:|---:|
| tesseract / direct | 21 | 0.179 | 0.248 |
| tesseract / ocr | 15 | 0.918 | 1.462 |
| rapidocr / direct | 21 | 0.167 | 0.245 |
| rapidocr / ocr | 15 | 5.216 | 7.033 |

La medición incluye un proceso nuevo: inicialización Python, importación de
motores, modelos cuando corresponden, lectura, OCR, estructuración y escritura.
Se conserva cada duración individual en los seis informes. Preparar contenedor,
instalar/descargar y comparar quedan separados. El recálculo final de comparación tardó
0.771 segundos, con instantes UTC propios en su JSON. La comparación
provisional previa de 0,550 segundos se conserva en su corrida original.
Tesseract es más rápido en estos OCR, pero el desempate temporal no se aplica
porque solo RapidOCR supera los umbrales de contenido calculados. No se
seleccionó el mejor intento, redujeron requisitos ni excluyeron formatos.

## Entorno, identidad y conservación

Host macOS 14.6.1 ARM64, Apple M1, 8 GiB de memoria física. Docker Desktop
4.91.0/Engine 29.8.0, Linux 7.0.12-linuxkit aarch64, 8 CPU visibles y
4.106.604.544 bytes de memoria total de la VM. Cada contenedor tuvo cuota de
2 CPU, límite de 4 GiB sin swap adicional, 128 procesos y temporal de 512 MiB.
La memoria disponible de la VM y los límites configurados son conceptos
separados; el presupuesto no garantiza memoria libre exclusiva. Las alternativas
se ejecutaron secuencialmente en la misma imagen; no se controlaron otras cargas
del equipo ni se infiere rendimiento de producción.

Python 3.13.18, uv 0.13.6, pypdfium2 5.15.1/PDFium 159.0.8149.0,
Pillow 13.0.0, Tesseract 5.5.4/Leptonica 1.82.0, RapidOCR 3.10.0 y
ONNX Runtime CPU 1.31.1. Modelos españoles/ingleses tessdata_best y PP-OCRv5
móvil latino, locales y con hashes fijados. Imagen:
`sha256:1256b077f3e826dbde3271582978a22ae287e0ed83ebb7d96f2d8d633c34ff5b`.

[Manifiesto final](evidence/summaries/20261109T124007Z-4bb07fab/completed.json),
[probe del entorno](evidence/summaries/20261109T124007Z-4bb07fab/probe/probe.json),
[auditoría posterior](evidence/summaries/20261109T124007Z-4bb07fab/integrity-audit.json) y
[configuración y artefactos](../../../tools/laboratory_extraction/assets.lock.json).
El catálogo, los doce originales, referencias, capturas, revisión visual,
definiciones, guía de FEAT-010 y plantilla mantuvieron sus hashes antes/después;
la plantilla permanece en `not_run`. Se contrastaron 78 páginas procesadas y
3.003 regiones con texto y coordenadas de las lecturas crudas. El extractor no
recibió referencias, catálogo, capturas, comparador, credenciales o volúmenes de
la aplicación y funcionó sin red ni privilegios.

La corrida inicial `local-v1` también se conserva íntegra. Tras cuatro hallazgos
medios del evaluador se corrigieron infraestructura, recogida, validación de
candidatos y tiempo de comparación, con regresiones; `local-v2` repitió los
72 intentos. No se cambiaron las reglas de lectura para mejorar resultados.
Los informes de este documento utilizan exclusivamente la corrida final.

## Evidencia para revisar y repetir

| Alternativa | Pasada 1 | Pasada 2 | Pasada 3 |
|---|---|---|---|
| tesseract | [JSON 1](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/tesseract/report-1.json) | [JSON 2](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/tesseract/report-2.json) | [JSON 3](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/tesseract/report-3.json) |
| rapidocr | [JSON 1](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/rapidocr/report-1.json) | [JSON 2](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/rapidocr/report-2.json) | [JSON 3](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/rapidocr/report-3.json) |

[Índice de correspondencias confirmadas](evidence/README.md#20261109t124007z-4bb07fab-human-review-01):
17 salidas únicas por hash y 18 superposiciones. Cada `*.reviewed.json` conserva
la inspección anterior en `previous_agent_review` y registra al usuario como
revisor, fecha de confirmación, `review_origin: human_visual`,
`human_review_status: confirmed` y `human_review_pending: false`, con vínculo a
la declaración de aprobación. Las 72 correspondencias aplicadas enlazan estos
mapas por hash. Las repeticiones y rutas directas idénticas conservan el mismo
respaldo; no representan extracciones ni inspecciones nuevas.

La copia derivada identifica su manifiesto fuente y declara
`review_only_no_new_extraction`. Se verificaron los hashes de las 72 ejecuciones
y de sus artefactos, las 18 superposiciones, el código y el conjunto, y se
contrastaron campos/filas/agrupaciones de los seis informes con los anteriores.
No se editaron predicciones, pares ni valores. El recálculo solo incorpora
la confirmación humana y produce informes finales en destinos nuevos.

[Guía y comandos](README.md), [34 pruebas y Ruff](verification.txt) y
[controles reales](evidence/summaries/preflight-c3beb266/checks.json). La revisión técnica
independiente del código y su tratamiento está en las
[tareas, sección 13](../../../spec/features/FEAT-011-evaluacion-motores-extraccion/tasks.md#13-revisión-técnica-independiente-y-tratamiento--2026-11-09).

[Registro de revisión humana y procedimiento conservado](human-review.md).

## Licencias, complejidad y próximos pasos

Tesseract y sus modelos, RapidOCR y los modelos PP-OCRv5 usados declaran
Apache-2.0; ONNX Runtime declara MIT. Los avisos exactos, diccionario y hashes
se descargan con `prepare_assets.py`; también se conservan los avisos incluidos
en el wheel oficial de RapidOCR. PDFium, Pillow y las transitivas conservan sus
licencias y dependencias específicas, descritas en la guía y lockfile.
Tesseract exige compilación nativa, Leptonica y dos modelos lingüísticos;
RapidOCR exige ONNX Runtime, detección/reconocimiento, NumPy/OpenCV y diccionario.
Ambas alternativas necesitan además el lector PDF y la estructuración común.

Revisión humana, conclusiones definitivas y aprobación final completadas:
49/49 tareas de FEAT-011. El siguiente paso propuesto es preparar el SDD de una
feature para integrar la alternativa elegida con extracción pendiente de revisión
del titular. Esa integración no se inicia ni se aprueba por el cierre de esta
evaluación. Mejorar el agrupamiento inclinado de Tesseract exigiría una nueva
configuración y repetir el conjunto completo.

El conjunto conocido y ficticio no es prueba ciega, evidencia de generalización
ni validación clínica. Las cuatro variantes FAM-01 no son exámenes independientes.
Solo se verificó Linux ARM64; no se acredita Windows, x86, GPU ni producción.
