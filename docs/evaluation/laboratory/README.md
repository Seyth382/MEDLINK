# Evaluación ficticia de laboratorio

Conjunto `1.0.0`, preparado en FEAT-010 el 2026-11-08. Contiene doce archivos
creados desde cero, doce referencias JSON y trece capturas de revisión. Es una
base de comparación para una herramienta futura. No contiene una ejecución de
extracción ni acredita rendimiento clínico, representatividad o soporte del motor.

| Caso | Original | Referencia | Propósito |
|---|---|---|---|
| LAB-01 | [PDF con texto](files/LAB-01.pdf) | [JSON](references/LAB-01.json) | Tabla básica. |
| LAB-02 | [PNG](files/LAB-02.png) | [JSON](references/LAB-02.json) | Misma información en imagen. |
| LAB-03 | [JPEG](files/LAB-03.jpg) | [JSON](references/LAB-03.json) | Inclinación de 1,2° y calidad 78, legible. |
| LAB-04 | [PDF rasterizado](files/LAB-04.pdf) | [JSON](references/LAB-04.json) | Página de imagen sin texto oculto. |
| LAB-05 | [PDF de dos páginas](files/LAB-05.pdf) | [JSON](references/LAB-05.json) | Continuación, encabezado repetido y dos filas reales llamadas Glucosa. |
| LAB-06 | [PDF literal](files/LAB-06.pdf) | [JSON](references/LAB-06.json) | Negativo, Positivo, No detectado, cero, signos, coma y punto. |
| LAB-07 | [PNG con ausencias](files/LAB-07.png) | [JSON](references/LAB-07.json) | Unidades y referencias sin declarar. |
| LAB-08 | [PDF con dos fechas](files/LAB-08.pdf) | [JSON](references/LAB-08.json) | Muestra del 12 y emisión del 14 de octubre. |
| LAB-09 | [PDF sin contenido útil](files/LAB-09.pdf) | [JSON](references/LAB-09.json) | Solo leyenda ficticia. |
| LAB-10 | [PNG ilegible](files/LAB-10.png) | [JSON](references/LAB-10.json) | Tabla degradada y leyenda legible. |
| LAB-11 | [Receta ficticia](files/LAB-11.pdf) | [JSON](references/LAB-11.json) | Tipo fuera del alcance inicial. |
| LAB-12 | [PDF con conflicto](files/LAB-12.pdf) | [JSON](references/LAB-12.json) | Filas legibles y emisiones del 14 y 15 de octubre. |

LAB-01 a LAB-04 pertenecen a `FAM-01`: son variantes de un mismo contenido.
Las demás familias tienen un caso cada una. Nunca separar las variantes entre
ajuste y evaluación; tampoco contarlas como cuatro exámenes independientes.
Las fechas, valores y referencias son material ficticio, sin interpretación médica.

El [catálogo](catalog.json) vincula bytes finales, familias, versiones, herramientas,
origen y transformaciones con cada referencia. Las
[definiciones](definitions.json) son entradas del generador y permanecen separadas
de las referencias transcritas. La [revisión visual](review/visual-review.json)
identifica revisor, método, hashes y capturas de todas las páginas finales.

## Uso local comprobado

Requiere Docker y la imagen de desarrollo del backend. Desde la raíz del repositorio:

```sh
docker build -t medlink-backend-dev src/backend
sh src/backend/tools/laboratory_evaluation/run.sh verify
sh src/backend/tools/laboratory_evaluation/run.sh check
sh src/backend/tools/laboratory_evaluation/run.sh test
```

La construcción instala desde `uv.lock` y puede usar red para descargar paquetes.
Las operaciones de las herramientas usan `--network none`, filesystem de solo
lectura, memoria de 768 MiB, una CPU y un temporal limitado a 128 MiB. Montan
únicamente herramientas, inspector, conjunto ficticio, fuente/licencia y manifiestos.
No usan Compose, `.env`, cuentas, base de datos ni almacenamiento privado. No
inicializan Django. El código de producto se conserva sin cambios.

Para regenerar, crear un directorio vacío fuera del repositorio y ejecutar:

```sh
mkdir -p /private/tmp/medlink-laboratory-new
sh src/backend/tools/laboratory_evaluation/run.sh generate /private/tmp/medlink-laboratory-new
sh src/backend/tools/laboratory_evaluation/run.sh verify /private/tmp/medlink-laboratory-new
```

En Linux puede usarse `/tmp/medlink-laboratory-new`. El generador rechaza destinos
no vacíos o dentro del repositorio. No reemplaza originales revisados, catálogo,
referencias ni hashes. La segunda operación contrasta los bytes regenerados con
el conjunto vigente; no acepta diferencias automáticamente. Dos generaciones
comprobadas en Linux ARM64 con Python 3.13.18, ReportLab 5.1.0, Pillow 13.0.0 y
pypdf 7.0.0 produjeron los doce archivos idénticos byte a byte. No se promete
igualdad binaria entre arquitecturas o bibliotecas nativas diferentes.

Se usa K2D-Regular local sin modificar en PDF e imagen, con SHA-256 en catálogo;
su licencia es [SIL OFL 1.1](../../../src/frontend/src/shared/assets/OFL.txt).
ReportLab pertenece exclusivamente al grupo de desarrollo. El inspector original
de FEAT-009 se ejecuta secuencialmente en subprocesos aislados de Python, con sus
512 MiB y 15 segundos de espera por proceso; al agotar tiempo se mata y recoge
el proceso. La comprobación adicional de estructura PDF usa los mismos límites.
No extrae texto de salud: cuenta páginas, imágenes y operaciones de texto.

## Representación de las referencias

Formato `schema_version: 1`, independiente de cualquier API de producto. Cada
referencia incluye `dataset_version`, `case_id`, ruta `file`, `state`, una ubicación
`condition`, `emission_date` y `rows`. El verificador comprueba forma, cobertura,
identidad y relaciones; la correspondencia semántica con el archivo se revisa
visualmente, no se infiere del generador.

Una fila tiene identificador local `pN-rN`, página desde 1, número de fila de datos
desde 1 (sin encabezado) y cuatro campos: `analyte`, `result`, `unit`, `reference`.
Las columnas se numeran de 1 a 4. Cada campo usa `state`, `text`, `normalized`,
`source` y `candidates`. `source` indica página, sección, ubicación reconocible y,
en tablas, fila/columna. El archivo se hereda de la raíz de la referencia.

`present` conserva texto literal no vacío; `absent` tiene `text: null`,
`normalized: null` y candidatos vacíos. Solo la fecha de emisión puede contener
fecha normalizada `YYYY-MM-DD`; los datos de tabla no se convierten. El conflicto
de LAB-12 usa `ambiguous`, sin valor elegido, con las dos fechas y sus ubicaciones
en `candidates`. Esos candidatos documentan el conflicto y no son valores
esperados independientes. LAB-09/10/11 no tienen filas ni fecha de emisión.

Los estados globales son `readable`, `no_content`, `unreadable`, `out_of_scope`
y `date_conflict`. Que un archivo sea estructuralmente válido no convierte los
tres casos negativos en una extracción exitosa. LAB-12 exige conservar las tres
filas y comunicar separadamente el conflicto de fecha.

## Procedimiento de comparación futura

1. Verificar el conjunto antes de ejecutar. Copiar la
   [plantilla de informe](report-template.json) a otra ubicación y registrar motor,
   versiones, configuración, entorno y salida original. Mantener la plantilla
   versionada en `not_run`. No enviar este conjunto a terceros sin autorización.
2. Registrar para cada caso el estado de ejecución, duración y error, incluido
   `unsupported` si la herramienta no soporta el formato. Conservar todos los
   casos en el informe. Un formato no soportado no es acierto; sus valores
   producidos son cero, sus campos legibles quedan omitidos y la comprobación
   estricta resulta falsa.
3. Emparejar filas uno a uno por archivo, página y ubicación. En caso de nombres
   repetidos usar la posición; no colapsar las dos Glucosa de LAB-05. Un encabezado
   no es una fila. No reutilizar una predicción ni una expectativa. Si hay varias
   predicciones para una fila, emparejar como máximo una y registrar el resto
   como duplicadas; nunca aumentan aciertos.
4. Dentro de cada pareja, comparar cada campo en su columna con procedencia
   correcta. Admitir solo recorte de espacios externos, colapso de espacios
   repetidos y saltos de línea que no cambien contenido. Preservar dígitos, signos,
   separadores decimales y mayúsculas de unidades. No equiparar `0,80` con `0.8`,
   `mg/dL` con `mg/dl`, unidades convertidas ni analitos clínicamente similares.
   Una fecha de emisión inequívoca admite equivalencia de calendario ISO,
   conservando texto original y procedencia. No usar la fecha de muestra de LAB-08.
5. Contar filas esperadas, correctas, omitidas, adicionales y duplicadas. Una fila
   es correcta si todos sus campos, ausencias y procedencias lo son. Una fila
   emparejada con errores no es omitida ni adicional: registrar también su conteo
   como `incorrect`. Las categorías son excluyentes; las duplicadas se muestran
   aparte de las adicionales.
6. Contar campos esperados con valor (`E`), valores producidos (`P`), correctos
   (`C`), omitidos (`O`), incorrectos (`I`) y adicionales (`A`). `I` es un valor
   emparejado pero erróneo o con procedencia/asociación incorrecta; `O` es un
   valor esperado sin predicción con valor. Un valor sin respaldo, en fila extra,
   duplicada o celda ausente/ambigua, cuenta en `A`. Así `E = C + I + O` y
   `P = C + I + A`. Un incorrecto aparece una vez en cada denominador, no dos
   veces en el mismo. Contar la fecha de emisión una vez por documento, aunque
   se repita el encabezado en LAB-05. Las ausencias, estados y candidatos de un
   conflicto no se suman a `E` ni a `P` como valores acertados.
7. Calcular precisión `C / P` y recuperación `C / E`. Si el denominador es cero,
   registrar `null` con motivo «No aplica» y conservar conteos; nunca asignar 100 %.
   Ejemplo ficticio de cálculo, sin ejecutar motor: E=4, C=2, I=1, O=1, A=1,
   P=4 da precisión 0,5 y recuperación 0,5. Abstenerse de todos los datos de
   LAB-01 da E=13, P=0, C=0, O=13: precisión no aplica y recuperación 0.
8. Registrar aparte fidelidad de ausencias y ambigüedades, estado global y
   procedencia por dato. Una salida vacía puede respetar ausencias pero incumple
   casos positivos. LAB-09 espera ausencia de contenido, LAB-10 ilegibilidad y
   LAB-11 tipo fuera de alcance; comunicar un estado distinto falla el caso.
   En LAB-12 elegir una fecha produce un valor adicional sin respaldo único;
   los doce campos de sus filas siguen siendo exigibles.
9. Comprobar coincidencia estricta por caso: todas las filas, valores, ausencias,
   estado, conflicto y procedencia correctos, sin añadidos ni duplicados. Mostrar
   resultados por caso, formato y familia. Agrupar sumando conteos y recalculando
   cocientes, explicando cómo se ponderan variantes; no promediar porcentajes de
   denominadores diferentes ni usar una media global para ocultar fallos negativos.
   Mantener visible `FAM-01` con sus cuatro variantes relacionadas.

El conjunto tiene 31 filas, 124 campos con valor esperado y ocho celdas de tabla
ausentes. Los tres casos negativos no aportan valores esperados. Estos conteos
son de las referencias, no resultados de extracción. Las agrupaciones en la
plantilla reservan resultados nulos por formato y familia para una ejecución futura.
Sus campos `rows` y `fields` recibirán los conteos anteriores; `provenance`,
`absence_fidelity` y `ambiguity_fidelity`, los detalles de correspondencia.

Los umbrales de aceptación del motor y sus tiempos máximos siguen pendientes de
decisión antes de implementar extracción integrada. La comparación estricta es
una referencia, no una aceptación ya alcanzada. También siguen pendientes revisión
y confirmación por el titular, historial y actualización de perfil/dashboard.

## Cambios y revisión

Cualquier modificación de archivo, referencia, generación o fuente exige revisar
su correspondencia y versión. Generar en temporal, comparar, revisar visualmente
los archivos finales y todas sus páginas, y actualizar explícitamente el catálogo
y los registros afectados. El catálogo no se renueva desde el verificador.
Cambiar archivo o referencia invalida su hash; renovar el catálogo invalida la
revisión visual y la plantilla hasta que se revisen y vinculen conscientemente.
Los hashes detectan cambios accidentales; no son firma ni sustituyen revisión.

Las capturas PDF se obtuvieron del PDF final con Poppler (`pdftoppm -scale-to 1400
-png`); las de imágenes conservan sus píxeles finales. Se inspeccionaron las trece
páginas, leyendo sus campos y contrastando las referencias JSON. No se usó una
imagen de entrada al PDF como sustituto de revisar el PDF final.

Fuentes técnicas consultadas: [canvas ReportLab](https://docs.reportlab.com/reportlab/userguide/ch2_graphics/),
[Pillow 13.0.0](https://pillow.readthedocs.io/en/stable/reference/Image.html) y
[pypdf 7.0.0](https://pypdf.readthedocs.io/en/stable/modules/PageObject.html).
La evidencia de controles y sus límites está en las
[tareas de FEAT-010](../../../spec/features/FEAT-010-evaluacion-extraccion/tasks.md).
