# Confirmación humana y evaluación derivada

Estado: revisión humana y aprobación final confirmadas por el usuario el
2026-11-09 mediante «ok, aprobado y revision completa». La declaración responde
al siguiente paso explicado en el chat: confirmar las correspondencias y
completar T41/T42/T44/T49. Se registra como declaración del usuario, sin atribuir
al agente una inspección humana ni una hora de revisión no informada.

[Declaración y alcance](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/human-approval.json),
[resultado final](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/evaluation-final.json) y
[comprobaciones de conservación](evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/final-validation.json).
Los 17 mapas están confirmados sin cambios de pares; los seis informes se
recalcularon y mantienen RapidOCR 36/36 y Tesseract 24/36. No se ejecutó OCR de
nuevo. La evidencia provisional original sigue íntegra.

La [evidencia archivada](evidence/README.md) conserva las corridas completas,
mapas y superposiciones; los enlaces JSON anteriores abren copias idénticas de
los documentos principales. Para consultar el árbol completo en otro equipo,
restaurar el ZIP en un directorio vacío según ese índice. Los comandos siguientes
son el registro de operaciones ya completadas, no una instrucción para repetir
escrituras sobre los informes cerrados.

## Procedimiento utilizado y conservación

El plan de FEAT-011 §2.4 exigía confirmación humana de las correspondencias.
La inspección visual del agente IA aportaba evidencia preparatoria.

Está preparada una [copia para la persona revisora](evidence/README.md#20261109t124007z-4bb07fab-human-review-01).
Contiene los mismos 72 intentos de extracción, con hashes verificados, y las
18 superposiciones de las 17 salidas únicas. No representa 72 extracciones
nuevas: `completed.json` identifica `derived_from_run`, el SHA-256 del manifiesto
original y `derivation_kind: review_only_no_new_extraction`.

Al prepararse, los mapas de esa copia quedaron en `draft`, sin revisor ni fecha;
las observaciones previas se conservaron bajo `previous_agent_review`. Tras la
confirmación del usuario se registraron revisor/fecha reales de confirmación y
se aplicaron los mapas, generando 72 correspondencias y seis informes nuevos.
La corrida provisional original permanece íntegra, incluidos todos sus mapas e
informes. Los destinos exclusivos de esta copia ya están ocupados: no repetir
`apply`/`compare` sobre ella; para otra revisión utilizar una nueva copia derivada.

1. Revisar originales, superposiciones y predicciones del índice enlazado;
   confirmar páginas, filas, columnas, ausencias, emisión y candidatos. Registrar
   las correcciones de correspondencia necesarias, sin editar predicciones.
2. Confirmar explícitamente la revisión visual, con identidad y fecha. Después
   se registra en cada `*.reviewed.json`: `review_status: reviewed`, revisor y
   fecha reales, `review_origin: human_visual` y `human_review_pending: false`.
   Si se comunica la confirmación en el chat, el agente puede registrar esa
   declaración; no la infiere de una aprobación general del código.
3. Comandos ejecutados tras registrar la confirmación (recorrido ya completado):

```sh
python3 tools/laboratory_extraction/review.py apply docs/evaluation/extraction/runs/20261109T124007Z-4bb07fab-human-review-01
python3 tools/laboratory_extraction/compare.py docs/evaluation/extraction/runs/20261109T124007Z-4bb07fab-human-review-01
```

También puede usarse `medlink-extraction-python`, con los montajes de herramientas
y conjunto de solo lectura y la copia derivada como destino, conforme a la
[guía](README.md). No es necesario ejecutar OCR otra vez: solo se confirman o
corrigen correspondencias de salidas ya fijadas; código, configuración y
originales permanecen iguales.

`apply` rechazará los mapas mientras sigan en `draft`. `compare` validará los
hashes de código, conjunto, salidas y correspondencias antes de calcular. Los
informes nuevos quedan junto al manifiesto derivado. Al completarlos, conservar
el estado humano y su evidencia, revisar la conclusión y actualizar tareas,
informe y estado del proyecto antes de solicitar aprobación final.

Si se necesita otra revisión posterior, preparar otra copia derivada nueva
con la misma separación de artefactos y hashes. No borrar ni sobrescribir
informes anteriores para reutilizar sus rutas. Un cambio de extractor,
configuración o reglas de comparación exige su nueva identidad y repetir
el conjunto completo, según la spec.
