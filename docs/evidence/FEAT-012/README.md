# Evidencia de FEAT-012

Material exclusivamente ficticio, ejecución del 2026-11-09 (America/Santiago).
El SDD y los criterios son la fuente de alcance; el registro de comandos,
hallazgos y pendientes está en las
[tareas](../../../spec/features/FEAT-012-extraccion-revision-laboratorio/tasks.md).

- `integration.json` y doce `LAB-XX-prediction.json`: primera integración HTTP
  de producto, sin heredar métricas de FEAT-011; doce coincidencias automáticas.
- `final/integration.json` y sus doce predicciones: repetición con imagen final
  y supervisor refactorizado/verificado; otras doce coincidencias automáticas.
  Conservan identidad interna, tiempo, documento/intento y manifiestos de
  artefactos. Las salidas crudas permanecen en el volumen privado del ensayo.
- `persistence-before.json` / `persistence-after.json`: datos guardados y hashes
  antes/después de `down`/recreación conservando volúmenes. Incluyen tratamiento
  del abandono y consulta de confirmado con fuente temporalmente inaccesible.
- `fault-*.json`: trabajador ficticio del overlay de ensayo; plazo real de
  30 segundos, exceso de temporal/salida y presión de memoria, sin artefactos
  revisables. No son resultados de calidad de RapidOCR.
- `runtime.json`: imagen, límites y montajes efectivos, UID, socket, temporales,
  interfaces inactivas y logs vacíos del extractor real restaurado.
- Capturas PNG: interfaz real con originales/cuentas ficticias a 360/1280 px.
  `browser.json` registra navegador, medidas y acciones completadas.

La comparación automática usa correspondencia por página y posición de fila,
texto literal con únicamente colapso de espacios, ausencias, fecha calendario,
negativos y candidatos en conflicto. El contrato valida las regiones de cada
campo. Esta evidencia no acredita generalización, corrección clínica ni una
nueva revisión humana de todo el conjunto. Conserva referencias, archivos y
métricas de FEAT-010/011 sin modificarlos.

La base de ensayo vive en el proyecto Compose `medlink-feat012`, con volúmenes
propios conservados. No se introdujeron documentos personales ni secretos.

Pulido visual del 2026-11-10: `polish-review-*.png`, `polish-confirmed-*.png`,
`polish-row-360.png` y `polish-negative-360.png` conservan la nueva presentación;
`polish-browser.json` registra navegador, medidas y ausencia de errores. La
verificación de estas capturas es de solo lectura y conserva el cierre funcional
anterior; la iteración de diseño fue aprobada por el usuario el 2026-11-10.
`documents-add-*.png` y `documents-add-browser.json` recogen el acceso circular
de carga añadido al pie del listado, a 360/1280 px y operable con teclado.
