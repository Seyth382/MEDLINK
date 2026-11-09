# FEAT-011 — Plan técnico de evaluación local de extracción

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-08.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-08.
Aprobación del plan completo: Usuario, 2026-11-08.
Ejecución y cierre: Completados, con aprobación final del usuario el 2026-11-09.
Autorización vigente: Implementar el SDD completo, autorizado por el usuario el 2026-11-09.

## 1. Enfoque y decisiones técnicas

Construir una herramienta de evaluación independiente de Django. Las dos rutas
compartirán lectura de PDF con texto y estructuración; cambiará el motor OCR
para imágenes y páginas rasterizadas. Las reglas, casos, métricas y condiciones
de recomendación permanecen en la spec y en la guía de FEAT-010.

El usuario confirmó previamente alternativas, entorno separado y recursos;
registro en [spec, sección 14](spec.md#14-decisiones-técnicas-confirmadas-para-el-plan--2026-11-08).

| Área | Elección técnica |
|---|---|
| Ubicación y entorno | Proyecto autónomo en `tools/laboratory_extraction/`, con `pyproject.toml`, `uv.lock`, configuración Ruff y Dockerfile propios. Python 3.13.18, uv 0.13.6 y la base Python/Debian con digest ya fijada en el backend; sin importar ni instalar Django. |
| PDF e imágenes | pypdfium2 5.15.1 para texto con coordenadas y rasterización; Pillow 13.0.0 para imágenes. Lectura directa por página con texto y renderizado a 300 dpi cuando carezca de capa textual. |
| Alternativa A | Tesseract 5.5.4 compilado en una etapa de construcción; modelos oficiales `tessdata_best` español e inglés, motor LSTM y salida TSV con posiciones. |
| Alternativa B | RapidOCR 3.10.0 con ONNX Runtime CPU 1.31.1; detección PP-OCRv5 móvil y reconocimiento latino PP-OCRv5 móvil, con orientación automática desactivada en ambas rutas. |
| Ejecución | Una imagen de evaluación común, sin red, raíz de solo lectura, 2 CPU, 4 GiB, máximo 128 procesos y temporal de 512 MiB; usuario sin privilegios y capacidades retiradas. Ejecución inicial de referencia en Linux ARM64 nativo mediante Docker en el equipo macOS disponible; otros entornos no se dan por verificados. |
| Resultados | JSON versionado para intercambio y registro de ejecución; salidas crudas y evidencia en `docs/evaluation/extraction/runs/<identificador>/`, fuera del conjunto inmutable de FEAT-010. Modelos, imágenes Docker y temporales quedan fuera de Git. |

Las versiones están seleccionadas documentalmente, sin instalación conjunta
comprobada. La construcción fijará transitivas con uv y paquetes nativos mediante
snapshot Debian; registrará revisión y SHA-256 de fuentes, modelos, diccionarios
y licencias, más identidad final de imagen y PDFium. Los modelos se obtienen en
preparación, con rutas locales explícitas durante la extracción. Una incompatibilidad
requiere tratar el bloqueo antes de sustituir versiones o herramientas.

## 2. Hoja de ruta técnica

### 1. Preparar el entorno y fijar la configuración

Crear el proyecto y la imagen separados, instalables desde el lockfile sin tocar
los manifiestos del backend. Incorporar Tesseract y sus dependencias nativas en
construcción multietapa; registrar los artefactos de ambas alternativas y sus
licencias. Fijar idiomas, segmentación, límites de hilos y parámetros antes de
la evaluación, conservando una identidad de configuración verificable.

### 2. Separar extracción, coordinación y comparación

El coordinador verifica el conjunto y prepara un contenedor efímero por documento.
El extractor recibe solo ese original con nombre neutro, configuración y modelos;
no se montan referencias, catálogo, capturas, código de comparación, credenciales
ni directorios de la aplicación. Escribe su salida en un directorio nuevo y
exclusivo. Tras finalizar, otro proceso lee referencias y salidas para comparar.
Esta separación se materializa en los archivos copiados a la imagen y en sus
montajes, no solo en una prohibición de importar un módulo.

### 3. Convertir las lecturas en resultados trazables

Producir una representación común de texto y regiones por página a partir de
PDFium, TSV de Tesseract o cajas y textos de RapidOCR. Mantener transformación
de coordenadas hacia el original y guardar dimensiones, escala y origen del
texto. Las dos rutas aplican el mismo agrupamiento espacial de líneas/columnas,
reconocimiento de encabezados y asociación de resultados, sin reglas por caso.

Derivar campos y estados con reglas generales de contenido y legibilidad,
conservando candidatos de fecha en conflicto. El JSON de salida incluye versión
de esquema, estados de ejecución/contenido, páginas, filas, campos, regiones y
vínculos a la salida cruda. Validarlo antes de compararlo: una salida inválida
se registra como error, sin repararla con las referencias.

### 4. Comparar con las referencias conservando evidencia

Implementar un comparador separado que vincule regiones predichas con las
ubicaciones visuales de las referencias y empareje filas/campos uno a uno.
Las referencias actuales describen filas y columnas, no cajas numéricas: el
emparejamiento espacial se documentará mediante revisión humana de regiones
superpuestas al original final, sin corregir textos ni añadir valores a la salida.
Cada emparejamiento quedará guardado y será inspeccionable; los conteos se
calculan automáticamente aplicando la guía de FEAT-010.

Identificar cada informe por conjunto, referencia, configuración, repetición y
hashes de salidas; completar una copia de la plantilla vigente y anexar la
evidencia de correspondencia. Conservar ejecuciones anteriores en directorios
distintos, sin sobrescribir la plantilla ni actualizar el catálogo.

### 5. Ejecutar el protocolo y producir la recomendación

El coordinador realiza las pasadas aprobadas secuencialmente en el entorno común.
Mide con reloj monótono desde el lanzamiento del proceso extractor dentro del
contenedor preparado, antes de importar motores; incluye lectura, inicialización
y estructuración. La creación del contenedor y la comparación quedan registradas
aparte. Al alcanzar el plazo, detiene todo el contenedor y recoge su terminación;
también registra salida parcial, errores de memoria y fallos de infraestructura.

Aplicar los umbrales y desempates de la spec a todas las pasadas. Presentar
resultados por ruta real —lectura directa u OCR—, además de las agrupaciones
exigidas: los casos con lectura directa son una base compartida, no evidencia de
ventaja entre motores OCR. El informe enlaza salidas, correspondencias y tiempos
y explica la recomendación o la ausencia de candidata elegible.

## 3. Verificación y entrega

Comprobar instalación limpia y funcionamiento sin red antes de medir. Usar Ruff
0.17.3 y pruebas `unittest` del proyecto autónomo para validar errores de salida,
aislamiento de referencias, límite temporal con descendientes, correspondencias
ambiguas, filas duplicadas y conteos ante datos incorrectos, ausentes o adicionales.
Los resultados simulados sirven para verificar el evaluador; la evidencia de
calidad se obtiene exclusivamente de las ejecuciones reales de los motores.

Contrastar manualmente procedencia y resultados con originales y salidas crudas,
verificar hashes antes/después y documentar comandos reales, entorno y límites
en la guía de evaluación. Mantener evidencia por criterio en las futuras tareas,
actualizar README, índice, roadmap y changelog, y solicitar revisión independiente
de herramientas y evidencia antes de la revisión final del usuario. No se
requieren recorridos de navegador ni suites de producto si su código no cambia.

## 4. Fundamento y estado de revisión

Fuentes oficiales consultadas el 2026-11-08:

- [Tesseract 5.5.4](https://github.com/tesseract-ocr/tesseract/releases/tag/5.5.4),
  [compilación](https://tesseract-ocr.github.io/tessdoc/Compiling.html),
  [modelos oficiales](https://tesseract-ocr.github.io/tessdoc/Data-Files.html)
  y [salida TSV](https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage).
- [RapidOCR 3.10.0](https://pypi.org/project/rapidocr/3.10.0/),
  [modelos disponibles](https://rapidai.github.io/RapidOCRDocs/main/en/model_list/)
  y [ONNX Runtime 1.31.1, incluidos paquetes CPython 3.13 ARM64](https://pypi.org/project/onnxruntime/1.31.1/).
- [pypdfium2 5.15.1](https://pypi.org/project/pypdfium2/5.15.1/)
  y [API de texto, coordenadas y renderizado](https://pypdfium2.readthedocs.io/en/stable/python_api.html).

La consulta acredita opciones y compatibilidad declarada, no instalación,
rendimiento ni cumplimiento de los umbrales. El plan conserva cinco etapas
técnicas y una estrategia de verificación; remite a la spec para campos, casos,
fórmulas y criterios, sin repetir sus tablas ni convertirlos en tareas.
No se ha implementado código ni creado `tasks.md`; el plan queda en borrador.

Comprobaciones del principal: nueve documentos UTF-8/LF, salto final y espacios
correctos; 207 enlaces/anclas locales válidos y `git diff --check` correcto.
La carpeta contiene únicamente spec aprobada y plan en borrador. No se ejecutaron
pruebas de aplicación, instalaciones o motores por esta preparación documental.

## 5. Revisión técnica preliminar — 2026-11-08

Delegación real al agente configurado `technical-reviewer`, con contexto nuevo,
frente a HEAD `c5c5d2d`. Contrastó plan, spec aprobada, constitución, base relevante
de FEAT-010, documentación oficial y referencias de estado, distinguiendo los
cambios previos de su cierre. **Sin hallazgos demostrables, bloqueos técnicos,
decisiones adicionales indispensables ni redundancia sustancial con la spec.**
Confirmó coherencia conceptual del aislamiento, procedencia y correspondencias
visuales, supervisión temporal y reproducibilidad al nivel de esta hoja de ruta.

Inspeccionó archivos, Git y fuentes oficiales sin editar ni ejecutar controles,
instalaciones o motores. Los resultados documentales del principal son evidencia
aportada; no se acredita compatibilidad conjunta ni rendimiento. La restricción
de lectura fue de comportamiento sobre el sandbox heredado, sin aislamiento
independiente acreditado. Esta revisión preliminar no sustituye la del SDD
completo ni aprueba el plan, que queda pendiente de aprobación humana.

## 6. Aprobación del plan — 2026-11-08

El usuario indica «Plan.md queda aprobado» y autoriza preparar únicamente
`tasks.md` desde spec y plan, con tareas pequeñas, ordenadas, verificables y con
resultado observable. La aprobación comprende las elecciones técnicas de esta
hoja de ruta, incluidos los recursos fijados. No autoriza decisiones nuevas,
instalaciones, ejecución de motores ni implementación. Las tareas requieren
su propia revisión y aprobación antes de implementar.

## 7. Revisión técnica del diseño SDD — 2026-11-08

Delegación real al agente configurado `technical-reviewer`, con contexto nuevo,
para revisar spec, plan y las 49 tareas en borrador frente a HEAD `c5c5d2d`.
Contrastó reglas, constitución, base pertinente de FEAT-010, originales descritos
por sus referencias, catálogo, plantilla, módulo documental, entorno existente,
fuentes oficiales y documentación de estado. Distinguió el cierre previo de
FEAT-010 de los cambios de FEAT-011.

**Resultado: sin hallazgos demostrables, bloqueos técnicos, ampliaciones de
alcance ni decisiones adicionales indispensables.** Confirmó trazabilidad a
las fuentes aprobadas, granularidad proporcionada, resultados observables,
dependencias coherentes y cobertura de CA-01–CA-10. Verificó por lectura la
separación física de referencias prevista, procedencia y emparejamiento, fallos,
configuración conservada y distinción de revisión técnica, entrega y cierre.
No se requieren correcciones ni aceptación de riesgos.

Los controles documentales de diez documentos, enlaces/anclas, secuencia de
tareas, 114 dependencias y matriz fueron ejecutados por el principal y aportados
al revisor; no se atribuye su ejecución. El revisor inspeccionó archivos, Git y
documentación oficial sin editar ni ejecutar pruebas, verificadores, builds,
instalaciones, servicios o motores. No repitió hashes ni revisión visual de
originales ni auditó íntegramente el código previo. La restricción de lectura
fue de comportamiento sobre el sandbox heredado, sin aislamiento independiente
acreditado. La instalación conjunta, el aislamiento efectivo y los resultados
de extracción siguen pendientes de comprobar al implementar.

Esta revisión no aprueba las tareas ni autoriza implementación, adopción de un
motor o cierre. El desglose queda pendiente de aprobación humana.

## 8. Aprobación e inicio de implementación — 2026-11-09

El usuario indica «feat11 aprobada, amrcala e implementala». Se registra la
aprobación de las tareas y la autorización para implementar spec, plan y tareas
aprobados, después de la revisión independiente del SDD sin hallazgos. No
equivale a revisión final, adopción de un motor ni cierre de la feature.

## 9. Ejecución del plan y condición pendiente — 2026-11-09

Implementadas las cinco etapas técnicas; instaladas las versiones aprobadas y
fijados fuentes, modelos, diccionario, paquetes nativos e imagen. Las revisiones
independientes detectaron cuatro hallazgos medios del evaluador, corregidos con
regresiones y nueva configuración local-v2 que repitió los 72 intentos.
Código, controles, cálculos y documentación están disponibles. La inspección
visual de IA prepara las correspondencias, pero no acredita la revisión humana
exigida en §2.4. En aquella entrega T41 y la conclusión definitiva permanecían pendientes; detalle
y evidencia en [tareas](tasks.md#14-resultados-disponibles-y-condición-humana--2026-11-09).
La recomendación inicial se registró como provisional. La confirmación humana
y el cierre posteriores se registran en sección 10.

## 10. Confirmación humana y cierre del plan — 2026-11-09

El usuario declara revisión completa y aprobación final. Se registran los
17 mapas confirmados y se aplican las 72 correspondencias en la copia derivada;
los seis informes finales se recalculan con código, originales, predicciones
y reglas iguales. Pares y métricas coinciden con la evaluación provisional;
RapidOCR queda como candidata recomendada para futura integración. Se conservan
todas las evidencias y límites, sin nueva ejecución de motores. Plan y 49 tareas
completados, FEAT-011 cerrada; registro en
[tareas, sección 17](tasks.md#17-revisión-humana-informes-finales-y-cierre--2026-11-09).

## 11. Conservación compactada posterior al cierre — 2026-11-09

El usuario autoriza «compactemos» después de revisar el volumen de cambios.
Las rutas runs/ conservan el layout de generación y restauración; su contenido
cerrado se distribuye ahora en un ZIP con manifiesto SHA-256, índices y resúmenes
idénticos para lectura directa. Las copias descomprimidas quedan locales,
ignoradas por Git. No cambia la imagen, código, conjunto, protocolo ni resultados.
[Índice y recuperación](../../../docs/evaluation/extraction/evidence/README.md).
