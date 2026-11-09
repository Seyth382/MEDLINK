# Evaluación local de motores de laboratorio

FEAT-011 compara dos recorridos completos, separados del producto: PDFium y
estructuración compartida, con Tesseract o RapidOCR para páginas sin texto.
Los umbrales permanecen en la [especificación aprobada](../../../spec/features/FEAT-011-evaluacion-motores-extraccion/spec.md).
Los [doce originales y referencias](../laboratory/README.md) son ficticios e
inmutables. Esta herramienta no procesa documentos de cuentas.

## Evidencia archivada

La [evidencia completa de FEAT-011](evidence/README.md) está compactada en un ZIP
con hashes SHA-256 y restauración verificada. Los informes, manifiestos y
aprobaciones principales siguen accesibles como JSON sin descomprimir.
`runs/` contiene copias locales ignoradas por Git; en una copia nueva del
repositorio, restaurar desde el ZIP en un directorio vacío para consultar
salidas crudas, capturas o correspondencias. El índice explica los comandos.
Los árboles restaurados conservan los nombres y bytes usados en la evaluación;
la compactación no cambia configuración, reglas, métricas ni aprobación.

## Preparación

Desde la raíz del repositorio, con Docker y Python **3.13.18** en el host.
La imagen usa Python 3.13.18, uv 0.13.6 y el lockfile autónomo. Las descargas de
preparación contienen únicamente paquetes, fuentes y modelos públicos:

```sh
docker build --target python-tools -t medlink-extraction-python tools/laboratory_extraction
docker run --rm --mount type=bind,src="$PWD/tools/laboratory_extraction",dst=/work -w /work --entrypoint python medlink-extraction-python prepare_assets.py
docker build -t medlink-extraction:local-v2 tools/laboratory_extraction
```

`assets.lock.json` conserva revisiones, URL, SHA-256, tamaños, diccionario y
licencias. La repetición verifica esos hashes; no resuelve nuevas revisiones ni
actualiza el manifiesto. `--initialize` pertenece a la preparación inicial,
no al recorrido habitual. Los modelos y el tarball están excluidos de Git.
Tesseract 5.5.4 se compila con CMake, Leptonica y OpenMP; Debian bookworm,
bookworm-updates y bookworm-security usan el snapshot `20261108T000000Z`.
La imagen conserva `dpkg-query -W` de construcción y ejecución.

RapidOCR 3.10.0 usa ONNX Runtime CPU 1.31.1 y los modelos PP-OCRv5 móvil de
detección y reconocimiento latino. El diccionario se extrae de los metadatos
del modelo ONNX; su hash también se fija. Se desactiva la orientación y la
telemetría de ONNX Runtime. La configuración completa está en
[`config.json`](../../../tools/laboratory_extraction/config.json).

En esta máquina se prepararon uv 0.13.6 y Python 3.13.18 en `/private/tmp/`, sin
modificar las instalaciones globales. El coordinador usa solo la biblioteca
estándar; extracción, pruebas y comparación utilizan el entorno Python aprobado.

## Controles y ejecución

```sh
docker run --rm --network none --read-only --tmpfs /tmp --mount type=bind,src="$PWD/tools/laboratory_extraction",dst=/work,readonly -w /work --entrypoint sh medlink-extraction-python -c 'ruff check --no-cache . && ruff format --check --no-cache . && python -m unittest discover -s tests -v'
python3 tools/laboratory_extraction/check_runtime.py
python3 tools/laboratory_extraction/coordinator.py
```

Comprobar primero `python3 --version`; debe informar 3.13.18. Los controles de
ejecución conservan un directorio `runs/preflight-<id>/`, separado de las
mediciones. Comprueban límites, usuario, montajes, imagen, fallo controlado y
tiempo agotado con un descendiente y salida parcial. No son evidencia de calidad.

El coordinador crea un identificador nuevo bajo `runs/`, sin sobrescritura.
Verifica catálogo, versión, hashes, doce casos y FAM-01; fija código, imagen y
configuración, y contrasta el código y los modelos efectivos de la imagen.
Ejecuta Tesseract y luego RapidOCR, tres pasadas completas secuenciales por motor.
Cada documento recibe un contenedor y un proceso nuevos. Solo se monta el
original como `/input/document.<extensión>` y su salida exclusiva; referencias,
catálogo, capturas, comparador y recursos de MEDLINK quedan fuera de la imagen
y los montajes del extractor.

Cada contenedor tiene red `none`, raíz de solo lectura, usuario 65532, capacidades
retiradas y `no-new-privileges`, 2 CPU, 4 GiB sin swap adicional, 128 procesos y
512 MiB de temporal. La inspección efectiva queda en `execution.json`.
La prueba de red registra la ausencia de ruta hacia una dirección pública sin
enviar contenido. El kernel puede mostrar dispositivos de túnel inactivos;
su mera presencia no implica conectividad.

El contenedor se prepara antes de medir. Dentro de él, un supervisor inicia el
reloj monótono antes de lanzar Python para extraer, incluyendo inicialización,
lectura, OCR, estructuración, validación y escritura del JSON. El coordinador
aplica además un límite externo conservador de 30 segundos desde `docker exec`;
al vencer mata todo el contenedor, espera y lo retira. Guarda salida parcial y
error. Preparación, supervisión y comparación se distinguen del tiempo interno.
Una caída del coordinador interrumpe la corrida: no se reanuda ni reutiliza como
72 intentos completos. Sus contenedores llevan prefijo `medlink-extraction-`;
comprobarlos y recogerlos antes de iniciar otra ejecución si se interrumpe el host.

## Contrato y correspondencias

El contrato versionado se valida en
[`contract.py`](../../../tools/laboratory_extraction/contract.py). Separa
ejecución (`execution.json`) de contenido (`prediction.json`). Conserva páginas,
dimensiones originales, escala, transformación, ruta real, regiones con texto y
cajas, filas, campos, ausencias y candidatos de emisión. Cada campo con valor
enlaza regiones cuya concatenación debe respaldar su texto. Se conservan TSV,
cajas/textos OCR y caracteres PDFium originales; un error no se repara desde
las referencias. La ruta PDF usa coordenadas en puntos desde la esquina superior
izquierda; las imágenes, píxeles. El renderizado OCR de PDF usa 300 dpi.

Las reglas compartidas agrupan líneas por posición y columnas a partir de sus
encabezados. No convierten unidades, decimales ni signos, completan celdas o
colapsan analitos repetidos. Detectan fechas explícitas de emisión, conservan
conflictos y distinguen estados de contenido mediante reglas generales. Son
reglas acotadas, cuya calidad se evalúa; no se promete interpretar toda tabla.

Después de extraer se prepara una revisión en otro proceso con acceso a
referencias. Sustituir `ID` por el directorio real e instalar las dependencias
del proyecto con su lockfile para ejecutar los comandos siguientes en Python
3.13.18, o usar `medlink-extraction-python` montando únicamente herramientas,
conjunto de evaluación de solo lectura y corrida:

```sh
python3 tools/laboratory_extraction/review.py prepare docs/evaluation/extraction/runs/ID
python3 tools/laboratory_extraction/review.py apply docs/evaluation/extraction/runs/ID
python3 tools/laboratory_extraction/compare.py docs/evaluation/extraction/runs/ID
```

`prepare` produce superposiciones y borradores posicionales. El revisor visual
debe contrastar cada salida única con original final y lectura cruda, revisar
filas, columnas, fecha y candidatos, y guardar un archivo `.reviewed.json` con
revisor, fecha y estado `reviewed`. Debe corregir correspondencias equivocadas,
marcar columnas con asociación incorrecta y describir duplicados o ambigüedades;
no modifica predicciones. `apply` vincula esa revisión a cada salida idéntica
por hash y guarda la identidad de su ejecución. El comparador rechaza borradores,
referencias/salidas alteradas y emparejamientos reutilizados. La identidad por
hash permite revisar una vez salidas idénticas entre pasadas y alternativas.

Los informes copian la plantilla conservando el original en `not_run`; calculan
conteos, precisión, recuperación y coincidencia estricta conforme a FEAT-010,
con denominadores cero como `null`/«No aplica». Conservan resultados por caso,
formato, familia, pasada y ruta; los PDF con texto son una ruta compartida y
no una ventaja del OCR. Un formato no soportado o fallo mantiene los valores
esperados como omitidos y no acredita un negativo. Ningún porcentaje global
sustituye el cumplimiento por caso en las tres pasadas.

La [revisión humana derivada](human-review.md) fue confirmada por el usuario el
2026-11-09 y sus seis informes se recalcularon en destinos nuevos, conservando
íntegra la evaluación provisional. [Informe final](report.md): RapidOCR 36/36
estrictos y Tesseract 24/36. FEAT-011 tiene revisión final y cierre aprobados;
la integración del motor corresponde a otra feature.

## Licencias, límites y decisiones posteriores

Tesseract, sus modelos `tessdata_best`, RapidOCR y los modelos PaddleOCR PP-OCRv5
declaran Apache-2.0; revisar también los avisos distribuidos en
`models/MODEL_LICENSES.md`. ONNX Runtime declara MIT; Pillow, PDFium y pypdfium2 incluyen sus propias
licencias y avisos de terceros.
Las dependencias transitivas quedan en `uv.lock`; el entorno efectivo y las
dependencias nativas quedan en el probe de cada corrida. La recomendación conserva esas condiciones y no aprueba la adopción de una
alternativa para el producto.

Fuentes oficiales: [Tesseract 5.5.4](https://github.com/tesseract-ocr/tesseract/releases/tag/5.5.4),
[TSV y LSTM](https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage.html),
[RapidOCR 3.10.0](https://pypi.org/project/rapidocr/3.10.0/),
[configuración y modelos](https://github.com/RapidAI/RapidOCR/tree/v3.10.0/python/rapidocr),
[ONNX Runtime](https://pypi.org/project/onnxruntime/1.31.1/),
[pypdfium2](https://pypdfium2.readthedocs.io/en/stable/python_api.html) y
[Pillow 13.0.0](https://pypi.org/project/pillow/13.0.0/).

Solo se verifica Linux ARM64 nativo en Docker sobre macOS. El conjunto conocido
tiene doce casos, cuatro variantes relacionadas en FAM-01; no constituye prueba
ciega ni evidencia de generalización, diagnóstico, validez clínica o rendimiento
de producción. Una conclusión «ninguna cumple» es un resultado de evaluación;
cualquier mejora de configuración exige nuevas identidades y repetir el conjunto
completo. La integración y el cierre requieren decisiones posteriores del usuario.
