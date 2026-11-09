# FEAT-011 — Tareas de evaluación local de extracción

Estado del documento: Aprobado por el usuario el 2026-11-09.
Estado de la feature: Completada y cerrada el 2026-11-09; 49/49 tareas.
Revisión humana y aprobación final: Usuario, 2026-11-09.
Fecha de preparación: 2026-11-08.
Base: [spec.md](spec.md) y [plan.md](plan.md), aprobados por el usuario el 2026-11-08.
Autorización vigente: Implementar el SDD completo, autorizado por el usuario el 2026-11-09.

## 1. Alcance y orden

Las 49 tareas derivan exclusivamente de la especificación y el plan aprobados.
No se identificaron decisiones adicionales necesarias para preparar el desglose.
Versiones, modelos, rutas, recursos y reglas conservan esas fuentes; concretar
los parámetros y hashes previstos por el plan no autoriza cambiarlas.

La lista registra el avance de implementación autorizado el 2026-11-09. Cada
tarea indica dependencias y un resultado observable. La evidencia y la revisión
independiente se registran al final de este documento. Si aparece una decisión
necesaria fuera de las fuentes aprobadas,
se detiene el trabajo afectado y se consulta al usuario.

Un intento fallido o formato no soportado se conserva en la evaluación; completar
una tarea de ejecución no significa que el motor cumpla los umbrales. La entrega
puede concluir que ninguna alternativa es elegible. El cierre requiere aprobación
final del usuario y no habilita integración en el producto.

## 2. Entorno y configuración reproducibles

Fuentes: plan §1, §2 etapa 1 y §3; spec §3, §6 y §8. CA-01, CA-08 y CA-09.

- [x] **T01 — Crear el proyecto autónomo de evaluación.**
  Dependencias: ninguna.
  Resultado observable: `tools/laboratory_extraction/` declara Python 3.13.18,
  uv 0.13.6, configuración Ruff 0.17.3 y pruebas `unittest`, sin importar ni
  instalar Django ni modificar los manifiestos del backend.

- [x] **T02 — Resolver y fijar las dependencias Python aprobadas.**
  Dependencias: T01.
  Resultado observable: `pyproject.toml` y `uv.lock` propios fijan pypdfium2
  5.15.1, Pillow 13.0.0, RapidOCR 3.10.0, ONNX Runtime CPU 1.31.1 y las
  transitivas resueltas. Una incompatibilidad queda comunicada antes de sustituir
  versiones o herramientas.

- [x] **T03 — Preparar la construcción nativa de Tesseract.**
  Dependencias: T01.
  Resultado observable: la construcción multietapa utiliza la base Python/Debian
  con digest del plan, Tesseract 5.5.4 y paquetes nativos fijados mediante snapshot
  Debian; conserva revisión, hashes de fuentes y versiones de sus dependencias.

- [x] **T04 — Obtener e identificar los modelos y sus licencias.**
  Dependencias: T02, T03.
  Resultado observable: quedan disponibles localmente `tessdata_best` español
  e inglés y los modelos PP-OCRv5 móvil de detección y reconocimiento latino,
  con revisión, SHA-256, diccionarios, origen y licencias registrados. Los modelos
  descargados quedan fuera de Git y no necesitan red durante la extracción.

- [x] **T05 — Fijar la configuración de ambas alternativas.**
  Dependencias: T02, T04.
  Resultado observable: una configuración identificable registra idiomas,
  segmentación, límites de hilos, motor LSTM/TSV, rutas locales de modelos,
  orientación automática desactivada y parámetros aprobados, antes de medir.

- [x] **T06 — Construir la imagen común con las restricciones aprobadas.**
  Dependencias: T02, T03, T04.
  Resultado observable: la imagen de evaluación tiene identidad registrada,
  incluido PDFium, y puede ejecutarse sin privilegios ni capacidades, sin red,
  raíz de solo lectura, 2 CPU, 4 GiB, 128 procesos y temporal de 512 MiB.

- [x] **T07 — Comprobar instalación limpia y disponibilidad sin red.**
  Dependencias: T05, T06.
  Resultado observable: una construcción limpia instala desde el lockfile;
  registra versiones efectivas y confirma que bibliotecas, ejecutables y modelos
  locales están disponibles en el entorno Linux ARM64 previsto, sin acreditar
  todavía calidad ni tiempos de extracción.

## 3. Contrato de evaluación, aislamiento y coordinación

Fuentes: plan §1, §2 etapas 2, 3 y 5; spec §4–§6 y §8. CA-02–CA-04, CA-06 y CA-09.

- [x] **T08 — Definir y validar el JSON de intercambio.**
  Dependencias: T01.
  Resultado observable: el esquema versionado representa por separado estados
  de ejecución y contenido, páginas, filas, campos, regiones y vínculos a salidas
  crudas; rechaza una salida inválida sin repararla desde las referencias.

- [x] **T09 — Verificar e identificar el conjunto de entrada.**
  Dependencias: T08.
  Resultado observable: el coordinador comprueba versión 1.0.0, catálogo, hashes,
  doce casos y familias de FEAT-010 antes de ejecutar, y conserva una identidad
  con la que contrastar después originales, referencias y plantilla.

- [x] **T10 — Preparar directorios de resultados sin sobrescritura.**
  Dependencias: T08.
  Resultado observable: cada ejecución y salida tienen ubicación nueva y exclusiva
  bajo `docs/evaluation/extraction/runs/<identificador>/`, vinculada a alternativa,
  configuración y repetición; ejecuciones anteriores y plantilla se conservan.

- [x] **T11 — Separar físicamente las entradas del extractor.**
  Dependencias: T06, T09, T10.
  Resultado observable: contenido de imagen y montajes permiten al extractor
  acceder solo al original con nombre neutro, configuración, modelos y destino
  propio; quedan fuera referencias, catálogo, capturas, comparador, credenciales
  y directorios de la aplicación.

- [x] **T12 — Medir el tiempo del proceso extractor.**
  Dependencias: T08, T11.
  Resultado observable: el registro utiliza reloj monótono desde el lanzamiento
  del proceso dentro del contenedor preparado, antes de importar motores;
  incluye inicialización, lectura y estructuración y separa creación de contenedor,
  preparación y comparación. Registra entorno y recursos efectivos.

- [x] **T13 — Registrar fallos y recoger ejecuciones vencidas.**
  Dependencias: T12.
  Resultado observable: a los 30 segundos se detiene todo el contenedor y se
  recoge su terminación; salidas parciales, errores de memoria e infraestructura
  permanecen identificados como fallos, sin reintentos silenciosos ni éxito falso.

- [x] **T14 — Coordinar las pasadas secuenciales.**
  Dependencias: T05, T09, T10, T13.
  Resultado observable: el coordinador prepara dos alternativas, tres pasadas
  y doce casos por pasada, con proceso y contenedor nuevos por documento y
  configuración fija; conserva los 72 resultados previstos, incluidos errores
  y formatos no soportados, sin reutilizar extracciones.

## 4. Lectura y estructuración trazables

Fuentes: plan §1 y §2 etapa 3; spec §3–§5 y §8. CA-01, CA-03, CA-04 y CA-09.

- [x] **T15 — Leer directamente las páginas PDF con texto.**
  Dependencias: T02, T08.
  Resultado observable: PDFium entrega texto y regiones por página desde la capa
  textual del original; ambas alternativas comparten esta ruta y conservan su
  identificación para el informe.

- [x] **T16 — Preparar imágenes y páginas PDF rasterizadas.**
  Dependencias: T02, T08.
  Resultado observable: las páginas sin capa textual se renderizan a 300 dpi;
  Pillow prepara las imágenes conservando dimensiones, escala y transformación
  hacia el original, sin modificar el conjunto de FEAT-010.

- [x] **T17 — Incorporar la lectura OCR de Tesseract.**
  Dependencias: T03, T04, T05, T08.
  Resultado observable: el adaptador usa Tesseract y los modelos fijados, conserva
  el TSV original y expone texto y posiciones de su lectura, sin acceso a las
  referencias ni valores precargados.

- [x] **T18 — Incorporar la lectura OCR de RapidOCR.**
  Dependencias: T02, T04, T05, T08.
  Resultado observable: el adaptador utiliza RapidOCR/ONNX CPU y los modelos
  fijados, conserva sus cajas, textos y salida original y expone regiones
  identificables sin descargas durante la ejecución.

- [x] **T19 — Unificar texto, regiones y coordenadas.**
  Dependencias: T15, T16, T17, T18.
  Resultado observable: las lecturas comparten una representación de texto y
  regiones por página, con dimensiones, escala, origen y transformación al
  documento original conservados; cada dato puede contrastarse con la salida cruda.

- [x] **T20 — Agrupar las tablas con reglas compartidas.**
  Dependencias: T19.
  Resultado observable: ambas alternativas aplican el mismo agrupamiento espacial
  de líneas y columnas, reconocimiento de encabezados y asociación de resultados;
  conservan filas reales repetidas y continuidad entre páginas, sin reglas por LAB.

- [x] **T21 — Conservar los campos de tabla y sus ausencias.**
  Dependencias: T20.
  Resultado observable: analito, resultado, unidad y referencia mantienen sus
  textos, signos, ceros, decimales y asociación; los campos no declarados quedan
  ausentes, sin conversiones, valores completados o interpretaciones clínicas.

- [x] **T22 — Obtener fechas y conflictos desde la lectura.**
  Dependencias: T20.
  Resultado observable: la fecha explícita de emisión se distingue de la muestra;
  se conservan texto y procedencia y, ante conflicto, sus candidatos sin elegir
  arbitrariamente uno ni modificar la fecha guardada por el usuario.

- [x] **T23 — Derivar los estados de contenido.**
  Dependencias: T20, T21, T22.
  Resultado observable: reglas generales de contenido y legibilidad distinguen
  legible, sin contenido útil, ilegible, fuera de alcance y conflicto de fecha,
  sin deducirlos del identificador de caso ni confundirlos con fallos técnicos.

- [x] **T24 — Integrar y guardar las salidas del extractor.**
  Dependencias: T14, T19, T21, T22, T23.
  Resultado observable: cada ruta produce JSON validado con campos, estados y
  procedencia, enlazado con sus salidas crudas; la integración conserva evidencia
  de cada transformación y registra salidas inválidas como error.

## 5. Correspondencias, métricas e informes reproducibles

Fuentes: plan §2 etapas 4–5 y §3; spec §4–§7. CA-02–CA-08.

- [x] **T25 — Preparar el proceso de comparación separado.**
  Dependencias: T08, T09, T24.
  Resultado observable: después de la extracción, otro proceso lee referencias
  y salidas identificadas, valida su vínculo con conjunto y configuración y
  conserva la separación de acceso prevista para el extractor.

- [x] **T26 — Preparar la revisión visual de correspondencias.**
  Dependencias: T19, T25.
  Resultado observable: las regiones se superponen al original final para que
  la revisión humana documente correspondencias con las filas/columnas descritas
  por FEAT-010; cada vínculo queda guardado e inspeccionable, sin corregir textos
  ni agregar valores a las predicciones.

- [x] **T27 — Aplicar el emparejamiento uno a uno.**
  Dependencias: T25, T26.
  Resultado observable: filas y campos se emparejan conforme a procedencia y
  correspondencias revisadas; ninguna predicción o expectativa se reutiliza y
  quedan visibles casos ambiguos, faltantes, adicionales y duplicados.

- [x] **T28 — Calcular conteos y métricas de campos y filas.**
  Dependencias: T27.
  Resultado observable: se aplican las normalizaciones y categorías de la guía
  vigente, con precisión y recuperación recalculables desde conteos, sin doble
  descuento y con «No aplica» cuando corresponda; los no soportados se conservan.

- [x] **T29 — Evaluar fidelidad y coincidencia estricta.**
  Dependencias: T23, T27, T28.
  Resultado observable: cada caso informa ausencias, ambigüedades, estado y
  procedencia, además de coincidencia estricta; los negativos, conflicto de fecha
  y abstenciones en campos legibles conservan el tratamiento aprobado.

- [x] **T30 — Agrupar sin ocultar variantes ni fallos.**
  Dependencias: T28, T29.
  Resultado observable: los resultados por caso, formato, familia, repetición y
  ruta real suman conteos y recalculan cocientes; FAM-01 permanece identificada
  y la lectura directa compartida no se presenta como ventaja de un motor OCR.

- [x] **T31 — Aplicar elegibilidad y desempates.**
  Dependencias: T14, T29, T30.
  Resultado observable: el evaluador aplica los umbrales de todas las pasadas,
  mediana y peor tiempo observados y los desempates de la spec, pudiendo devolver
  candidata elegible, empate o ninguna, sin rebajar requisitos tras medir.

- [x] **T32 — Generar informes identificados y conservables.**
  Dependencias: T10, T25, T30, T31.
  Resultado observable: copias de la plantilla registran conjunto, referencias,
  configuración, repetición, hashes de salidas, errores y métricas, con vínculos
  a correspondencias; mantienen la plantilla en `not_run` y ejecuciones anteriores.

## 6. Verificación del evaluador y ejecución real

Fuentes: plan §3 y §2 etapas 2–5; spec §5–§8. CA-02–CA-06, CA-08–CA-10.

- [x] **T33 — Probar salidas inválidas y correspondencias límite.**
  Dependencias: T24, T26, T27.
  Resultado observable: pruebas `unittest` verifican rechazo de salidas inválidas,
  procedencia y correspondencias ambiguas y filas duplicadas, sin reparaciones
  desde referencias ni aciertos múltiples para una misma expectativa.

- [x] **T34 — Probar conteos y decisiones del comparador.**
  Dependencias: T28, T29, T30, T31.
  Resultado observable: pruebas controladas comprueban campos incorrectos,
  ausentes o adicionales, denominadores cero, formatos no soportados, negativos,
  conflictos y abstenciones, así como umbrales y desempates. No se presentan
  estas simulaciones como rendimiento de un motor.

- [x] **T35 — Verificar el aislamiento efectivo del extractor.**
  Dependencias: T11, T24, T25.
  Resultado observable: evidencia de contenido de imagen, montajes y ejecución
  demuestra ausencia de referencias/comparador y recursos de aplicación en el
  extractor y funcionamiento con las restricciones aprobadas, incluida red ausente.

- [x] **T36 — Probar la supervisión temporal y los fallos.**
  Dependencias: T13, T14.
  Resultado observable: se comprueban tiempo agotado con descendientes y recogida
  del contenedor, conservación de salida parcial y registro veraz de fallos de
  ejecución, sin reintento silencioso ni proceso pendiente presentado como éxito.

- [x] **T37 — Ejecutar los controles completos de la herramienta.**
  Dependencias: T33, T34, T35, T36.
  Resultado observable: pasan Ruff 0.17.3 y las pruebas propias `unittest` en el
  proyecto autónomo; se registran comandos, fallos tratados, repeticiones y límites,
  sin atribuir resultados de suites no ejecutadas.

- [x] **T38 — Fijar la identidad final antes de medir.**
  Dependencias: T05, T07, T09, T24, T32, T37.
  Resultado observable: quedan fijados código, imagen, configuración, modelos,
  parámetros y hashes del conjunto con controles correctos; cualquier ajuste
  posterior se identifica como configuración nueva y exige repetir los doce casos.

- [x] **T39 — Ejecutar las tres pasadas de Tesseract.**
  Dependencias: T38.
  Resultado observable: se conservan los 36 intentos reales previstos, con
  originales ficticios, entorno común, resultados crudos/estructurados, tiempos
  completos, estados y errores; no se descartan formatos o intentos fallidos.

- [x] **T40 — Ejecutar las tres pasadas de RapidOCR.**
  Dependencias: T39.
  Resultado observable: se conservan los otros 36 intentos reales previstos con
  iguales recursos y protocolo, secuenciales y sin cambios de configuración;
  las 72 ejecuciones quedan identificadas sin seleccionar el mejor intento.

- [x] **T41 — Revisar visualmente resultados y correspondencias reales.**
  Dependencias: T26, T39, T40.
  Resultado observable: los vínculos de cada salida real se contrastan con el
  original final y la lectura cruda; la evidencia conserva revisor y correspondencias,
  incluidos ausencias, ilegibilidad, fuera de alcance y conflicto, sin editar
  predicciones ni ocultar discrepancias.

## 7. Informe, evidencia y entrega

Fuentes: plan §2 etapas 4–5 y §3; spec §3, §5–§9. CA-02, CA-05–CA-10.

- [x] **T42 — Calcular los informes de las ejecuciones reales.**
  Dependencias: T32, T41.
  Resultado observable: se generan informes verificables de todas las pasadas
  con conteos, métricas, fidelidad, coincidencia estricta y duraciones individuales,
  mediana y máximo, vinculados a las salidas y correspondencias revisadas.

- [x] **T43 — Confirmar la conservación del conjunto original.**
  Dependencias: T09, T42.
  Resultado observable: la verificación posterior confirma los hashes y versiones
  previos de archivos, referencias, catálogo, revisión visual y plantilla; cualquier
  defecto de referencia se documenta y detiene la comparación afectada para consulta.

- [x] **T44 — Redactar el informe comparativo y la recomendación.**
  Dependencias: T31, T42, T43.
  Resultado observable: el informe en español aplica los umbrales y desempates,
  enlaza evidencia y documenta candidata elegible, empate o ninguna; describe
  licencia, dependencias, complejidad y limitaciones sin aprobar adopción ni
  afirmar generalización o rendimiento clínico.

- [x] **T45 — Registrar evidencia y límites por criterio.**
  Dependencias: T37, T41, T43, T44.
  Resultado observable: estas tareas conservan comandos y resultados reales,
  fallos, tratamiento, verificaciones no ejecutadas y alcance por CA-01–CA-10,
  distinguiendo controles del evaluador de calidad y tiempos de los motores.

- [x] **T46 — Documentar el uso y actualizar el estado del proyecto.**
  Dependencias: T44, T45.
  Resultado observable: guía de evaluación, README, índice, roadmap y changelog
  explican preparación, comandos reales, entorno y lectura de resultados, sin
  anunciar extracción integrada ni dar por cerrada la feature.

- [x] **T47 — Completar la revisión técnica independiente de implementación.**
  Dependencias: T46.
  Resultado observable: `technical-reviewer` revisa herramientas, pruebas,
  resultados y evidencia; informe, tratamiento y revisiones de hallazgos afectados
  quedan registrados, sin hallazgos críticos o altos pendientes para la entrega.

- [x] **T48 — Entregar los resultados para revisión final del usuario.**
  Dependencias: T47.
  Resultado observable: el usuario recibe acceso a informe comparativo, salidas,
  correspondencias, tiempos, guía y evidencia con sus límites. La entrega distingue
  evaluación completada de una eventual integración y no sustituye la aprobación.

- [x] **T49 — Registrar la aprobación final y el cierre cuando ocurran.**
  Dependencias: T48.
  Resultado observable: aprobación final real del usuario registrada con fecha
  y documentación actualizada; sin esa aprobación, tarea y cierre permanecen
  pendientes aunque la evaluación esté disponible o ninguna alternativa cumpla.

## 8. Cobertura de criterios de aceptación

La matriz relaciona tareas con los criterios aprobados. La evidencia real y
sus límites están en las secciones 12–15; no sustituye la revisión humana.

| Criterio | Tareas relacionadas |
|---|---|
| CA-01 | T01–T07, T15–T18, T44–T46. |
| CA-02 | T09–T10, T32, T38, T43, T45. |
| CA-03 | T14, T24, T38–T42. |
| CA-04 | T08, T11, T15–T27, T33, T35, T41. |
| CA-05 | T21–T23, T26–T30, T33–T34, T41–T42. |
| CA-06 | T05–T07, T12–T14, T36, T38–T40, T42. |
| CA-07 | T31, T34, T42, T44–T45. |
| CA-08 | T01–T07, T32–T38, T44–T46. |
| CA-09 | T01, T06, T11, T15–T24, T35, T43, T46. |
| CA-10 | T33–T38, T41, T43, T45–T49 y [revisión del SDD](plan.md#7-revisión-técnica-del-diseño-sdd--2026-11-08). |

## 9. Registro de preparación — 2026-11-08

El usuario aprobó el plan y autorizó únicamente este desglose desde las dos
fuentes aprobadas, sin decisiones nuevas ni implementación. Las 49 tareas se
preparan para revisión humana; ninguna se ejecutó al redactar el documento.
Se conservan las decisiones de 2 CPU y 4 GiB del plan aprobado; la consulta
previa sobre impacto en el equipo no solicitó modificar esos recursos.

No se crean proyectos ejecutables, dependencias, modelos, imágenes Docker ni
resultados de motor como efecto de preparar estas tareas. Los cambios previos
del cierre de FEAT-010 y las aprobaciones reales se conservan.

## 10. Comprobaciones de preparación

Verificados diez documentos modificados o nuevos, incluidos los cambios previos
del cierre de FEAT-010: UTF-8, finales LF, salto final, espacios y 213 enlaces
locales/anclas correctos. Comprobada secuencia T01–T49, todas pendientes, cada una
con dependencias y resultado observable; 114 dependencias a tareas anteriores,
sin ciclos. La matriz cubre CA-01–CA-10 y esta carpeta contiene solo spec, plan
y tareas. `git diff --check` correcto. No se ejecutaron pruebas de aplicación,
instalaciones, builds ni motores por este cambio documental.

Revisión técnica independiente del SDD completo sin hallazgos, bloqueos ni
decisiones adicionales indispensables; informe en el plan, sección 7. Las
49 tareas permanecen pendientes de aprobación y ejecución. La revisión no
autoriza implementar ni sustituye la futura revisión final del usuario.

## 11. Aprobación e inicio de implementación — 2026-11-09

El usuario indica «feat11 aprobada, amrcala e implementala». Se registra la
aprobación de las tareas y la autorización para implementar spec, plan y tareas
aprobados, después de la revisión independiente del SDD sin hallazgos. No
equivale a revisión final, adopción de un motor ni cierre de la feature.

## 12. Evidencia de implementación — 2026-11-09

Proyecto autónomo en [tools/laboratory_extraction](../../../tools/laboratory_extraction/),
sin modificaciones de producto, dependencias de Django ni manifiestos del backend.
La [guía](../../../docs/evaluation/extraction/README.md) documenta preparación,
contrato, recursos, separación física, medición, revisión y comparación.

Python 3.13.18, uv 0.13.6, Ruff 0.17.3 y las cinco dependencias directas del plan
se instalaron juntas en Linux ARM64 desde un lockfile propio. Tesseract 5.5.4
se compiló desde revisión/SHA-256 fijados; modelos, diccionario y licencias
están identificados en assets.lock.json. Se conservaron versiones nativas de
construcción y ejecución mediante dpkg-query sobre snapshot Debian 20261108.
Los modelos y tarball quedan fuera de Git. El host usó Python 3.13.18 y uv
0.13.6 temporales; no se sustituyeron las instalaciones globales del usuario.

Controles finales del evaluador: Ruff check y format-check correctos (14 archivos
Python); 34 pruebas unittest correctas. [Salida real](../../../docs/evaluation/extraction/verification.txt).
Las pruebas incluyen conteos, signos/decimales/unidades, ausencias, filas
repetidas, duplicados, negativas, conflictos y normalizaciones de fecha,
procedencia, uno-a-uno, estados no soportados, umbrales, desempates y
fallos de infraestructura/recogida. Las simulaciones verifican el evaluador
y no constituyen calidad o tiempos de un motor.

Control real final: [preflight-c3beb266](../../../docs/evaluation/extraction/evidence/summaries/preflight-c3beb266/checks.json).
Se comprobaron recursos efectivos, ausencia de Django/comparador/referencias,
red aislada, dos montajes como máximo (original neutro y salida), usuario 65532,
raíz de solo lectura, capacidades retiradas, 2 CPU, 4 GiB, 128 procesos y temporal
de 512 MiB. El ensayo de 2 segundos conservó salida parcial de un proceso con
descendiente y confirmó espera/retirada del contenedor. También se verificaron
un fallo controlado y lectura real PDF/PNG por ambos motores.

Fallos de preparación conservados y tratados: repositorio de seguridad ausente
en la primera construcción del snapshot, enlace remoto de licencia inexistente
y límite de consultas GitHub, uv global anterior sin distribución Python
3.13.18, comprobación inicial demasiado restrictiva de interfaces del kernel y
parámetros RapidOCR que requerían enums. Se añadieron repositorios del mismo
snapshot, avisos del wheel oficial, revisiones exactas y herramientas temporales;
se comprobó ausencia de ruta de red en vez de exigir solo una interfaz y se
adaptaron los parámetros a la API instalada. Sin cambiar versiones aprobadas.

La corrida inicial local-v1 completó 72 intentos y permanece conservada en
[20261109T123400Z-09ed30ee](../../../docs/evaluation/extraction/evidence/summaries/20261109T123400Z-09ed30ee/superseded.json).
La revisión independiente posterior detectó cuatro defectos del evaluador.
Se corrigieron, añadieron regresiones y fijó local-v2 antes de repetir el
protocolo completo. No se ajustaron reglas de lectura para mejorar resultados.
La recomendación final utilizará únicamente local-v2; no se selecciona el
mejor intento ni se sustituyen salidas anteriores.

## 13. Revisión técnica independiente y tratamiento — 2026-11-09

Delegación real al agente configurado technical-reviewer, con contexto nuevo,
frente a HEAD c5c5d2d6f0832669803f29bbcd480192bc321c51. Inspeccionó reglas,
constitución, SDD aprobado, herramientas, pruebas, guía y preflight, distinguiendo
los cambios previos del cierre de FEAT-010. No ejecutó suites, instalaciones,
builds ni motores, ni editó archivos. La restricción de lectura es de
comportamiento sobre el sandbox heredado, sin aislamiento independiente acreditado.

Primera revisión parcial: sin hallazgos críticos o altos; cuatro hallazgos medios:

| Hallazgo | Evidencia y tratamiento |
|---|---|
| REV-011-01 | Formatear duración desconocida como número podía interrumpir el protocolo. Se informa duración ausente explícitamente; regresión de error previo al proceso y continuación hasta 72 intentos. |
| REV-011-02 | Fallos de inspect/kill/wait/rm podían impedir execution.json y el resto de la recogida. Se protegen operaciones, conservan errores y detiene el avance con aborted.json si no se confirma recogida. Regresiones de inspect, wait y rm. |
| REV-011-03 | Los candidatos ambiguos podían aceptar normalización contradictoria con su texto. Se verifica calendario de cada candidato; regresión de normalizaciones intercambiadas. |
| REV-011-04 | Faltaba registrar tiempo de comparación separado. Se conservan duración monótona y fechas UTC propias, sin alterar los tiempos de extracción. |

Segunda revisión por inspección: los cuatro hallazgos quedan atendidos, sin
nuevos defectos demostrables en las correcciones. El revisor leyó las
regresiones; el principal aportó los 34 resultados correctos y Ruff. La
revisión integral se completó posteriormente sobre la evidencia provisional
de local-v2; véase el registro final siguiente. No concede aprobación humana
ni cierre.

## 14. Resultados disponibles y condición humana — 2026-11-09

Corrida final [20261109T124007Z-4bb07fab](../../../docs/evaluation/extraction/evidence/summaries/20261109T124007Z-4bb07fab/completed.json),
configuración local-v2, imagen sha256:1256b077f3e826dbde3271582978a22ae287e0ed83ebb7d96f2d8d633c34ff5b.
Se completaron los 72 intentos reales sin errores técnicos, tiempos agotados ni
formatos no soportados; todos los contenedores recogidos. Identidad de código,
imagen y conjunto contrastada antes/después. Se conservan salidas crudas,
predicciones, tiempos internos, preparación, supervisión y montajes efectivos.

[Informe provisional conservado](../../../docs/evaluation/extraction/report-provisional.md): RapidOCR
36/36 casos estrictos y Tesseract 24/36; máximo observado 7,033 s y 1,462 s,
respectivamente, ambos inferiores a 30 s. Cada alternativa conserva contenido
idéntico entre sus tres pasadas. RapidOCR tiene E=P=C=372; Tesseract E=372,
P=360, C=348, I=12, O=12, A=0. Se suman conteos y recalculan cocientes por
caso, formato, familia, repetición y ruta. Las 21 lecturas directas por
alternativa son compartidas; no son evidencia de ventaja entre motores OCR.
Los 15 intentos OCR por alternativa tienen sus tiempos separados en el informe.
Comparación: 0,550 segundos, con fechas UTC propias, fuera del tiempo extractor.

El agente principal (IA) inspeccionó las 18 superposiciones correspondientes a
17 salidas únicas por hash y las vinculó con los 72 intentos. Contrastó filas,
columnas, fechas, negativos, Glucosa repetidas, ausencias y candidatos. Auditoría
posterior reconstruyó texto y coordenadas de 78 páginas/3.003 regiones desde
TSV, JSON OCR y tokens PDFium; coinciden con las predicciones. Verificados
conteos de agrupaciones y conservación de todos los archivos de FEAT-010,
incluida plantilla en not_run. [Auditoría](../../../docs/evaluation/extraction/evidence/summaries/20261109T124007Z-4bb07fab/integrity-audit.json).
No se corrigieron predicciones. Las discrepancias de Tesseract permanecen:
cuatro referencias sin espacios alrededor del guion por pasada y una fila
omitida en LAB-03 por agrupamiento de líneas inclinadas.

**Estado al entregar la comparación provisional (resuelto después en sección 17):**
la revisión humana de correspondencias estaba pendiente. El plan §2.4
exige esa revisión; una inspección de IA no la acredita. T26 completa la
preparación de superposiciones, mapas y procedimiento; T41 permanece pendiente.
T42 y T44 tienen cálculos e informe provisionales disponibles y conservarán su
marca pendiente hasta confirmar las correspondencias humanas. El registro
review_status=reviewed se refiere a inspección del agente, identificada como tal;
human_review_pending=true y el estado provisional acompañan los artefactos.
La revisión final general no sustituye automáticamente este control concreto.

[Material listo para la persona revisora](../../../docs/evaluation/extraction/evidence/README.md#20261109t124007z-4bb07fab)
y [cálculo con condición humana explícita](../../../docs/evaluation/extraction/evidence/summaries/20261109T124007Z-4bb07fab/evaluation-provisional.json).
La conclusión calculada favorece RapidOCR; sigue siendo provisional y no
aprueba adopción, integración ni cierre. Si se corrige alguna correspondencia,
recalcular en informes nuevos conservando los actuales. No hay defectos de
referencia identificados ni autorización para modificar el conjunto.

## 15. Cobertura real y límites de entrega

| Criterio | Evidencia y estado |
|---|---|
| CA-01 | Dos alternativas instaladas, versiones y modelos fijados, licencias/fuentes en plan, manifiesto, guía e informe. |
| CA-02 | Hashes del conjunto completo iguales antes/después; doce casos y FAM-01 conservados; plantilla not_run. |
| CA-03 | 36 intentos por alternativa, tres pasadas completas; originales, crudas, predicciones, duraciones y errores conservados. |
| CA-04 | Separación física y auditoría de texto/coordenadas verificadas; revisión humana confirmada explícitamente por el usuario y vinculada a 17 mapas/72 correspondencias. |
| CA-05 | Conteos y comparación probados; seis informes finales recalculados tras confirmación humana, idénticos en casos y agrupaciones a los provisionales. Tratamiento de LAB-05–12 visible. |
| CA-06 | Entorno/recursos comunes, 72 tiempos completos, supervisión y recogida real, sin reintentos ocultos. |
| CA-07 | Umbrales aplicados sin rebajarlos: RapidOCR elegible y recomendada para una futura integración; revisión humana y aprobación final registradas, sin autorizar la integración. |
| CA-08 | Guía/comandos, lockfile/artefactos y entorno efectivos; 34 pruebas y Ruff; límites y fallos tratados registrados. |
| CA-09 | Sin red/documentos reales, dependencias separadas; sin APIs, UI, persistencia médica, permisos o manifiestos de producto modificados. |
| CA-10 | SDD revisado antes de implementar, código y evidencia revisados independientemente; revisión humana, aprobación final y cierre confirmados por el usuario el 2026-11-09. |

No se ejecutaron suites frontend/backend ni recorridos de navegador: el código
de producto no cambió. No se acredita generalización, validez clínica,
rendimiento de producción ni compatibilidad fuera de Linux ARM64. La memoria
real de host/VM y las cuotas se documentan separadamente. No se realizaron
commits, publicación, integración de ramas ni despliegue.

## 16. Revisión técnica final de implementación y entrega — 2026-11-09

El mismo technical-reviewer completó la revisión integral de local-v2: sin
nuevos defectos demostrables y los cuatro hallazgos medios atendidos. Inspeccionó
los 72 execution.json: completed/collected, sin errores de limpieza, misma
imagen/restricciones y sin solapamiento temporal. Contrastó por lectura y
SHA-256 veinte archivos de código y 42 del conjunto contra el manifiesto, sin
diferencias. Leyó los seis informes y 17 correspondencias e inspeccionó seis
superposiciones: LAB-03 de ambos motores, LAB-05 p2, LAB-07, LAB-10 y LAB-12.
Confirmó coherencia de conteos, discrepancias, rutas, FAM-01 y provisionalidad.
Las 34 pruebas, Ruff y la auditoría completa de 78 páginas/3.003 regiones son
evidencia aportada por el principal; no se atribuye su ejecución al revisor.

Señaló una incertidumbre operativa sobre recalcular en rutas exclusivas ya
ocupadas. Se resolvió con un [procedimiento concreto](../../../docs/evaluation/extraction/human-review.md)
y una copia derivada preparada para la persona revisora: mismos 72 intentos,
hashes comprobados, procedencia/manifiesto fuente identificados, sin nuevas
extracciones. Los 17 mapas se reinician en draft, sin revisor ni fecha de
confirmación, conservando previous_agent_review; 18 superposiciones disponibles.
Los destinos de correspondencias e informes están libres. El rechazo esperado
por apply («Revisión visual incompleta») se comprobó antes de cualquier escritura.

Nueva revisión independiente de ese tratamiento: sin hallazgos ni incertidumbres
pendientes en el recorrido operativo; el revisor inspeccionó rutas/estados y
contrastó el hash del manifiesto fuente. La verificación completa de hashes de
copias y el rechazo de apply son evidencia del principal. **Resultado técnico:
sin defectos técnicos pendientes confirmados.** Se mantiene la condición humana
explícita; ni esta revisión de IA ni la inspección anterior sustituyen T41.

T47 registra revisión técnica completada. T48 entrega herramientas, guía,
informe provisional, salidas y material concreto para revisión humana, con sus
límites. En aquella entrega inicial había 45 tareas completadas y cuatro pendientes: T41 (correspondencias
humanas), T42/T44 (conclusiones definitivas dependientes) y T49 (aprobación final
y cierre reales). T45 documenta la evidencia y sus límites; no declara cumplida
la condición humana. El usuario recibió una implementación revisable; FEAT-011
permanecía abierta. La confirmación y el cierre posteriores están en sección 17.

Comprobaciones documentales: quince Markdown modificados/nuevos, UTF-8/LF,
salto final, espacios y enlaces/anclas locales verificados; git diff --check
correcto. Código y conjunto conservan las identidades de la corrida final.
No se repitieron suites de producto por estos cambios documentales.

## 17. Revisión humana, informes finales y cierre — 2026-11-09

Tras explicar que el siguiente paso era T41 (revisión humana de correspondencias),
T42/T44 (finalizar informes y recomendación) y T49 (aprobación final y cierre),
el usuario declara «ok, aprobado y revision completa». Se registra su
confirmación explícita de la revisión humana y la aprobación final de FEAT-011,
sin correcciones de correspondencia solicitadas. La base es esa declaración
en el chat; no se inventan observaciones de la persona ni una hora de inspección.
[Declaración, alcance y fecha de registro](../../../docs/evaluation/extraction/evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/human-approval.json).

Completada T41: los 17 mapas de la copia derivada registran al usuario como
revisor, confirmación humana, fecha de registro y human_review_pending=false;
se conserva previous_agent_review. Los pares, columnas, candidatos y predicciones
permanecen iguales. Se aplicaron realmente las 72 correspondencias con review.py
apply, después de la confirmación y en destinos nuevos.

Completada T42: compare.py recalculó seis informes finales en Docker con Python
3.13.18, sin red, raíz de solo lectura, código/conjunto montados readonly y
únicamente la copia derivada como salida. El comparador validó hashes y
correspondencias antes de calcular. Comparación final: 0,771 segundos, con
instantes propios; no se repitió OCR ni se alteraron tiempos de extracción.

Completada T44: el [informe final](../../../docs/evaluation/extraction/report.md)
recomienda RapidOCR para futura integración: 36/36 estrictos, frente a 24/36 de
Tesseract. Misma elegibilidad, campos, filas, ausencias, candidatos y agrupaciones
que antes de la confirmación; no se ajustaron umbrales ni salidas. La
[evaluación final identificada](../../../docs/evaluation/extraction/evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/evaluation-final.json) incorpora
el respaldo de revisión humana y su aprobación.

Comprobada nuevamente la conservación de las 72 ejecuciones y todos sus
artefactos por hashes, 18 superposiciones, código y conjunto; contrastados los
campos/categorías de los 72 casos y las agrupaciones de los seis informes con
los anteriores. Pares y métricas idénticos; solo cambian la identidad de
confirmación/correspondencias y la medición propia de comparación.
[Validación final](../../../docs/evaluation/extraction/evidence/summaries/20261109T124007Z-4bb07fab-human-review-01/final-validation.json).
El informe provisional se conserva como report-provisional.md y la corrida
original mantiene sus mapas y resultados sin modificación.

Completada T49 con esta aprobación real: **49 tareas de 49 completadas;
FEAT-011 cerrada el 2026-11-09**. Se actualizan spec, plan, roadmap, README,
índice, guía e informe y changelog. La autorización no comprende adoptar o
integrar el motor, iniciar otra feature, commits, publicación ni despliegue.
Se conserva la evidencia anterior de 34 pruebas, Ruff y aislamiento; no se
repiten suites al no cambiar código, dependencias ni reglas de comparación.
Nueva revalidación independiente del technical-reviewer: sin nuevos hallazgos
sobre confirmación, conservación y resultados finales. Contrastó 17 mapas,
72 correspondencias, los hashes de las 72 ejecuciones derivadas y los de
aprobación/comparación, y la igualdad de campos, categorías, agrupaciones y
tiempos de los seis informes. No ejecutó apply, compare, OCR ni pruebas, y
no modificó archivos; la auditoría completa y el recálculo son evidencia del
principal. Conserva la distinción entre declaración humana y antecedente IA.

Última lectura acotada de los estados de cierre: aprobación y documentación
coherentes con evidencia; señaló REV-011-05 (baja), un conteo global menor
del roadmap (diez en vez de once features completadas). Corregido a once y explicitado el estado
«en ese momento» del inicio como antecedente histórico. Sin bloqueos técnicos
ni dudas sobre la aprobación registrada. Nueva inspección exclusiva de las
líneas afectadas confirmó REV-011-05 atendido y la aclaración histórica correcta;
sin hallazgos pendientes en ese tratamiento.

Controles de cierre del principal: dieciséis Markdown modificados/nuevos con
UTF-8, LF, salto final y espacios correctos; 467 enlaces/anclas locales válidos,
49 tareas completadas y cero pendientes; git diff --check correcto. Código
y conjunto conservan las identidades de la corrida final. Se preservan los
cambios anteriores de FEAT-010 y toda evidencia provisional.

## 18. Compactación de evidencia autorizada — 2026-11-09

El usuario pregunta por los 2.044 cambios y autoriza «compactemos». Se compactan
2.008 archivos de ejecuciones y cinco textos previos a la compactación en
[evidence/FEAT-011-20261109.zip](../../../docs/evaluation/extraction/evidence/FEAT-011-20261109.zip),
con [manifiesto de integridad](../../../docs/evaluation/extraction/evidence/manifest.json)
y [índice/restauración](../../../docs/evaluation/extraction/evidence/README.md).
Las siete corridas/preflight y las cinco instantáneas se conservan byte a byte;
no se eliminan fallos ni resultados previos. ZIP de 4.910.340 bytes frente a
15.376.731 bytes de contenido original; 2.013 miembros, sin rutas absolutas,
traversal ni enlaces simbólicos.

Se dejan 35 resúmenes JSON idénticos a los miembros archivados para consultar
informes, manifiestos, controles y aprobación sin expandir el ZIP. Se redirigen
39 enlaces de documentos a resúmenes o índice de recuperación. Las carpetas
runs/ permanecen disponibles localmente y quedan ignoradas por Git; al clonar,
la evidencia completa se recupera del paquete en un destino nuevo. Se declara
ZIP como binario en .gitattributes. El layout lógico de las corridas y sus
rutas internas se conserva al restaurar.

Verificaciones reales del principal: CRC correcto, nombres de miembros seguros,
2.013 hashes SHA-256 y tamaños contrastados, segunda construcción determinista
con el mismo hash, extracción en temporal vacío y comprobación de todos los
archivos restaurados. Las 35 copias resumen coinciden con sus hashes originales.
ZIP SHA-256: f924e4fe5a86180d18a6426798a5f2f716c204343e46de284393b6f8d4a4dd33.
Verificadas las identidades previas de código y conjunto y todos los bytes de
runs/: sin cambios. Git pasa de 2.044 archivos pendientes a 75. No se ejecutaron
OCR, suites de producto ni modificaciones de reglas; 49/49 tareas y cierre
aprobado de FEAT-011 se mantienen. Sin commits ni publicación.

Comprobación adicional de entrega: python3 -m zipfile -t correcto; SHA del ZIP
y 35 resúmenes comprobados. Todos los enlaces locales de los Markdown entregados
apuntan a archivos versionables, sin depender de runs/ ignorado; comprobados con
git check-ignore para simular disponibilidad tras checkout. git check-attr
confirma ZIP binario (text/diff/merge unset) y git diff --check correcto.

Revisión independiente del mantenimiento por technical-reviewer: sin defectos,
incertidumbres ni bloqueos técnicos. Inspeccionó el ZIP en memoria, contrastó
SHA del paquete y hashes/tamaños de los 2.013 miembros, ausencia de duplicados,
rutas inseguras o symlinks, conservación de los 2.008 archivos locales, cinco
instantáneas y 35 resúmenes idénticos. Revisó índice, instrucciones, enlaces
pertinentes, reglas Git y registros de compactación. No extrajo, modificó ni
ejecutó pruebas, OCR, builds o instalaciones; restauración completa y segunda
construcción determinista son evidencia aportada por el principal. La revisión
no cambia la aprobación previa ni el alcance de FEAT-011.

## 19. Versionado y publicación autorizados — 2026-11-09

El usuario indica «ok vamos a hacer los cambios en git, haz los commit
correspondientes a github». Autoriza crear commits y publicar la rama de trabajo
codex/FEAT-011-evaluacion-motores-extraccion en origin (Seyth382/MEDLINK).
La autorización no incluye integrar en main ni desplegar. FEAT-011 conserva
su cierre aprobado; el versionado no inicia otra feature.

Se separan los cambios previos de FEAT-010 del código y la documentación de
FEAT-011. Commit 7631b9a registra los tres documentos del cierre aprobado de
FEAT-010. Commit 2249a1b incorpora la herramienta autónoma, pruebas, lockfile,
configuración y exclusiones locales de evaluación. El tercer commit reúne SDD,
aprobaciones, documentación de estado y evidencia compactada de FEAT-011.

Verificaciones previas a versionar: rama correcta, origin/main sin cambios
respecto de la base c5c5d2d, índice revisado por grupo, git diff --check,
formato/enlaces documentales, hashes del código/conjunto y ZIP con sus 2.013
miembros y 35 resúmenes correctos. Solo se incluyen los 75 archivos de entrega;
quedan fuera modelos descargados, tarball, corridas locales, caches, secretos
y documentos reales. No se repiten suites ni OCR, porque código, dependencias,
reglas y evidencia coinciden con la implementación ya verificada y revisada.
La publicación se verifica contra la referencia remota de la rama autorizada.

Al revisar el índice completo se detectó una línea vacía adicional al final de
verification.txt. Se normalizó únicamente la copia legible; el registro original
con sus bytes se conserva en snapshots-before-compaction/verification.txt del
ZIP, sin modificar el paquete ni su manifiesto. Sin cambios a resultados.
