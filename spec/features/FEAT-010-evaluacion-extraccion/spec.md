# FEAT-010 — Preparación de la evaluación de extracción

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-07.
Aprobación del documento completo: Usuario, 2026-11-07.
Autorización vigente: Tareas e implementación aprobadas por el usuario el 2026-11-08.
Estado de la feature: Completada; revisión final y cierre aprobados por el usuario el 2026-11-08.
Confirmaciones parciales del usuario: Evaluación antes de motor e integración;
exámenes de laboratorio como primer tipo documental (2026-11-07, sección 10).

Las reglas y criterios del documento quedaron aprobados el 2026-11-07. Los
encabezados que conservan «propuestos» corresponden a la redacción de preparación;
no dejan pendientes esas reglas. La aprobación y la aclaración técnica posterior
se registran en las secciones 12 y 13; la aprobación del plan, en la sección 14.

## 1. Problema y objetivo

MEDLINK ya conserva originales privados mediante FEAT-009, pero todavía no
extrae información ni dispone de casos con contenido y resultados esperados
para comprobar esa capacidad. Sus pruebas documentales actuales usan imágenes
mínimas y PDF en blanco para verificar guardado, validación y recuperación;
no constituyen una evaluación de extracción de datos de salud.

Esta feature preparará una referencia reproducible para evaluar en el futuro
la extracción de exámenes de laboratorio: documentos completamente ficticios,
campos esperados, procedencia de cada dato y reglas de comparación. Permitirá
distinguir transcripción correcta, omisiones, datos inventados, ausencia de
contenido y ambigüedad antes de seleccionar una herramienta.

El resultado será material de evaluación para desarrollo. No añadirá una
función de procesamiento a la aplicación ni acreditará que un motor funciona.

## 2. Fuentes y base existente

- [Misión](../../constitution/mission.md#8-criterios-de-éxito-del-mvp):
  extracción acotada y revisable, conservación del original y definición previa
  de casos, métricas y tiempos aceptables.
- [Roadmap, fase 3](../../constitution/roadmap.md#fase-3--documentos-e-historial):
  casos ficticios y resultados esperados antes de elegir motor, formatos
  procesables y modo de ejecución.
- [Arquitectura](../../constitution/architecture.md#7-información-y-procedencia):
  separación de original, intento, borrador y datos confirmados; procedencia
  verificable y ausencia de cambios silenciosos en salud personal.
- [Stack](../../constitution/tech-stack.md#9-configuración-y-servicios-pendientes)
  y [convenciones](../../constitution/conventions.md#8-pruebas-y-evidencia):
  herramientas de extracción pendientes, datos ficticios y evidencia reproducible.
- [FEAT-009](../FEAT-009-documentos-personales/spec.md) y
  [módulo documental](../../../docs/modules/documents.md): originales privados
  PDF/JPEG/PNG, validación y descarga, sin procesamiento ni historial.
- [Modelo documental](../../../src/backend/apps/documents/models.py),
  [inspección de archivos](../../../src/backend/apps/documents/inspect_file.py) y
  [pruebas actuales](../../../src/backend/apps/documents/tests/test_documents.py):
  base inspeccionada y límites del recorrido existente.
- [AGENTS.md](../../../AGENTS.md): etapas SDD, aprobaciones y revisión independiente.

La base se consultó por lectura. Preparar esta especificación no acredita
ejecución de la aplicación, generación de archivos ni evaluación de un motor.

## 3. Usuarios, alcance y entregables propuestos

Los usuarios directos son quienes desarrollen y revisen la extracción. El
titular de la cuenta será el beneficiario posterior de resultados comprobables;
esta entrega no modifica sus pantallas ni el recorrido de documentos.

Se proponen tres entregables, a producir después de aprobar el SDD:

1. Un conjunto versionado de doce archivos ficticios y un catálogo que explique
   su propósito, familia de contenido, formato y resultado esperado.
2. Una referencia de resultados por archivo, con campos presentes, ausentes o
   ambiguos y localización verificable en el original.
3. Una guía de evaluación con reglas de comparación, métricas, criterios por
   caso y un formato de registro de futuras ejecuciones.

Se incluyen PDF con texto, PDF de páginas rasterizadas e imágenes JPEG/PNG como
entradas de evaluación. Incluir un formato no promete soporte del futuro motor:
la evaluación deberá mostrar expresamente qué puede y qué no puede procesar.

Quedan fuera selección o comparación efectiva de motores, OCR/IA, nuevas
dependencias de procesamiento, servicios externos, endpoints, migraciones,
pantallas, colas de trabajo y ejecución de extracción. También quedan fuera
revisión y confirmación en la aplicación, historial, actualización del perfil
o dashboard, colaboración y extracción de recetas o informes narrativos.

No se usan documentos reales ni se envían archivos a terceros. El modo de
generación y la organización física de los entregables se concretarán en el
plan, aprovechando herramientas existentes cuando sea suficiente.

## 4. Campos y reglas de interpretación propuestos

El alcance inicial es transcribir información explícita de un examen de
laboratorio en español. No se interpretan resultados ni se completa información
mediante conocimiento médico. Los nombres siguientes son conceptos del conjunto
de evaluación; no definen tablas ni un contrato de API.

| Información | Resultado esperado |
|---|---|
| Fecha de emisión del informe | Solo la fecha explícitamente identificada como emisión del informe. Se conserva su texto de origen y se representa como fecha de calendario cuando sea inequívoca. No se sustituye por fecha de muestra, carga o metadato de FEAT-009. |
| Determinación o analito | Nombre tal como aparece en cada fila; sin imponer un catálogo clínico ni un código estándar. |
| Resultado | Texto literal del resultado, incluidos signos, separadores decimales y resultados cualitativos; sin convertirlo obligatoriamente a un número. |
| Unidad | Texto explícito asociado a la misma determinación; si no aparece, queda ausente. No se deduce a partir del analito. |
| Referencia informada | Texto del intervalo o referencia que figura en la misma fila; no se calcula, completa ni clasifica el resultado como normal o anormal. |
| Procedencia | Archivo, página contada desde 1 y ubicación reconocible de cada dato, como fila y columna. En imágenes se considera una sola página. |

Cada fila se mantiene asociada a su resultado, unidad y referencia. Encabezados,
notas y repeticiones de una tabla entre páginas no crean determinaciones nuevas.
Dos filas reales con el mismo nombre se conservan como observaciones distintas;
su localización permite distinguirlas.

Ausente significa que el documento no declara el campo. Ilegible o ambiguo
significa que no puede fijarse un valor único verificable; se registra esa
condición y su ubicación, sin elegir arbitrariamente un candidato. Los valores
cero, un resultado negativo declarado y una ausencia son diferentes.

Una fecha inequívoca se puede comparar en formato `YYYY-MM-DD`, conservando el
texto de origen. Una fecha ambigua no se resuelve por suposición de día/mes ni
por cercanía a la fecha de carga. Si hay dos fechas de emisión contradictorias,
se espera conflicto, sin alterar la fecha documental guardada por el usuario.

No se extraen identidad personal, RUT, direcciones, firmas, diagnósticos,
recomendaciones ni otros campos fuera de esta tabla. Los archivos podrán usar
una etiqueta de paciente ficticio para dar contexto sin incorporar identificadores
reales. Ningún resultado se presenta como orientación clínica.

## 5. Conjunto ficticio propuesto

Todos los archivos se crean desde cero y se identifican visiblemente como
«Documento ficticio de prueba — sin validez clínica». No se parte de documentos
reales anonimizados ni se copian marcas, firmas o datos personales.

Los doce archivos deben ser válidos para el almacenamiento de FEAT-009 y estar
dentro de sus límites. La ausencia de información extraíble no implica archivo
inválido: esta evaluación no sustituye las pruebas de recepción y validación.

| Caso | Entrada propuesta | Comportamiento que permitirá evaluar |
|---|---|---|
| LAB-01 | PDF con texto, fecha explícita y tabla sencilla. | Referencia básica con todos los campos presentes. |
| LAB-02 | PNG de la misma información de LAB-01. | Misma referencia semántica en imagen. |
| LAB-03 | JPEG de esa información con inclinación y compresión leves, legible. | Variación visual controlada sin modificar los datos. |
| LAB-04 | PDF con páginas rasterizadas de esa información. | Distinguir PDF con texto de PDF que contiene imágenes. |
| LAB-05 | PDF con dos páginas, continuación de tabla y encabezado repetido. | Todas las filas, procedencia por página y ausencia de filas duplicadas por encabezados. |
| LAB-06 | PDF con resultados cualitativos, cero, signos y separadores decimales. | Conservar los textos y sus asociaciones, sin conversión clínica ni numérica implícita. |
| LAB-07 | PNG legible con unidades y referencias omitidas en algunas filas. | Extraer lo presente y mantener ausencias sin completarlas. |
| LAB-08 | PDF con fecha de muestra y fecha de emisión diferentes. | Identificar la fecha solicitada sin confundirla con otras fechas. |
| LAB-09 | PDF válido sin datos clínicos, con solo la leyenda ficticia. | Comunicar ausencia de contenido útil, sin resultados inventados. |
| LAB-10 | PNG con una tabla deliberadamente ilegible. | Abstenerse de producir valores y comunicar que no se puede leer. |
| LAB-11 | PDF ficticio de receta, fuera del tipo inicial. | Reconocer entrada fuera de alcance sin convertirla en examen de laboratorio. |
| LAB-12 | PDF de laboratorio legible con dos fechas de emisión contradictorias. | Conservar las filas legibles y señalar ambigüedad de fecha sin escoger una. |

LAB-01 a LAB-04 forman una misma familia de contenido. Se identifica esa
relación para no presentarlos como cuatro exámenes independientes ni separar
variantes de la misma fuente entre grupos de ajuste y evaluación futura.

Cada archivo tendrá identidad de contenido y versión, origen de generación,
descripción de las transformaciones y referencia esperada. Modificar un archivo
obliga a revisar su referencia; no se reutiliza una evaluación previa como si
correspondiera al nuevo contenido. Este conjunto pequeño y controlado no acredita
rendimiento sobre exámenes reales ni representatividad estadística.

## 6. Referencias y evaluación propuestas

La referencia se prepara a partir de la lectura visual del archivo final, no
solo de los datos usados para generarlo. Incluye cada fila prevista, cada campo
presente o ausente, las ambigüedades deliberadas y su procedencia. Una revisión
documentada debe comprobar que esos resultados se ven en el archivo entregado.

Se admiten únicamente diferencias de espacios externos, espacios repetidos y
saltos de línea que no cambien el contenido. Se preservan signos, dígitos,
separadores decimales, mayúsculas relevantes de unidades y asociación de filas.
No se equiparan unidades convertidas, nombres clínicos parecidos ni resultados
numéricamente aproximados. Las fechas siguen la regla de la sección 4.

La guía permitirá registrar, en una futura ejecución:

- Filas esperadas, reconocidas correctamente, omitidas, adicionales y duplicadas.
- Campos esperados presentes, correctos, omitidos, incorrectos y adicionales.
  Un valor incorrecto cuenta como predicción incorrecta y como campo esperado
  no recuperado correctamente; no se descuenta dos veces del mismo denominador.
- Precisión de campos: campos correctos / campos con valor producidos.
- Recuperación de campos: campos correctos / campos esperados con valor.
  Abstenerse de un campo legible reduce recuperación; una salida siempre vacía
  no cumple los casos positivos.
- Fidelidad de ausencias y ambigüedades, estado global del caso y procedencia
  correcta de cada dato. Un valor producido donde no hay soporte cuenta como
  adicional, aunque parezca médicamente plausible.
- Duración observada, condiciones de ejecución y errores, cuando se ejecute un
  motor futuro. Esta preparación no asigna un tiempo aceptable sin esa decisión.

Cuando un denominador sea cero se indica «No aplica» y se muestran los conteos;
no se asigna automáticamente un 100 %. Se presentan resultados por caso, formato
y familia; una media global no puede ocultar casos sin contenido o fuera de alcance.

La coincidencia de campos exige también una asociación correcta a la fila y
procedencia verificable. Cada fila o campo esperado puede emparejarse como máximo
con una predicción, y cada predicción con una expectativa; los adicionales y
duplicados no aumentan el conteo de aciertos. Para la comprobación estricta de un caso positivo se
requieren todas las filas y campos esperados correctos, sin añadidos ni
duplicados. Los casos negativos y el caso ambiguo se contrastan con sus salidas
esperadas, manteniendo los datos legibles de LAB-12 separados del conflicto.

La guía deja una plantilla sin resultados ejecutados: identidad de los archivos
y referencia, herramienta/configuración/versiones, entorno, resultados por
caso, tiempos y errores. Una futura herramienta que no soporte una entrada debe
registrarlo; ese caso no se elimina del informe ni se convierte en acierto.

Los umbrales de aceptación del motor y los tiempos máximos se acordarán antes
de implementar y evaluar la extracción integrada. La coincidencia estricta del
conjunto es una referencia de comparación; no supone que ya se haya alcanzado
ni autoriza a rebajar esos futuros requisitos sin decisión del usuario.

## 7. Protección de datos y conservación del alcance

Los archivos y referencias serán únicamente ficticios, versionables y separados
del almacenamiento privado y de las bases de desarrollo. No se leerán documentos
de cuentas para construir el conjunto. No se crearán cuentas, historiales ni
registros de salud como efecto de preparar la evaluación.

Se mantendrán los originales de prueba junto a su referencia identificable;
las transformaciones generan variantes, sin sustituir silenciosamente la fuente.
La guía no autoriza accesos de personal ni cambia permisos de FEAT-009. Las
pruebas posteriores de carga usarán cuentas y almacenamiento aislados.

Los resultados esperados son material de prueba y no datos confirmados de una
persona. Su presencia en el repositorio no autoriza el envío a proveedores.
Un servicio externo requerirá una decisión posterior sobre tratamiento de datos.

## 8. Criterios de aceptación propuestos

Estos criterios corresponden a la futura entrega de preparación, no a la
escritura de este borrador ni al funcionamiento de un motor.

| ID | Resultado observable requerido |
|---|---|
| CA-01 | Se entregan los doce casos de la sección 5, con archivos PDF/JPEG/PNG válidos dentro de los límites existentes, identificación ficticia visible y sin datos reales. |
| CA-02 | El catálogo identifica archivo, formato, familia, versión, identidad de contenido, origen y transformaciones; permite reproducir o verificar la correspondencia entre cada archivo final y su referencia. |
| CA-03 | Cada caso tiene referencia revisada visualmente con todas las filas, campos, ausencias, ambigüedades y procedencia previstas; una revisión documentada permite localizar cada dato en su original final. |
| CA-04 | La referencia conserva valores cero, signos, decimales, resultados cualitativos, unidades y referencias literales; no añade interpretaciones médicas, conversiones ni información ausente. |
| CA-05 | LAB-05 distingue encabezados de filas y conserva la procedencia de ambas páginas; LAB-07 mantiene ausencias; LAB-08 distingue muestra de emisión; LAB-12 conserva filas y registra el conflicto de fecha. |
| CA-06 | LAB-09, LAB-10 y LAB-11 tienen resultados esperados diferenciados para ausencia de contenido, ilegibilidad y tipo fuera de alcance, sin datos inventados ni extracción aparentemente exitosa. |
| CA-07 | La guía define comparación, asociación de filas, conteos, precisión, recuperación, denominadores cero, procedencia y comprobación por caso; identifica variantes relacionadas y no confunde abstención en casos positivos con acierto. |
| CA-08 | Se incluye una plantilla de informe futuro sin resultados fingidos, con herramienta, versiones, configuración, entorno, identidad del conjunto y referencia, tiempos, errores y resultados por caso/formato/familia. Se distingue objetivo de comparación de aceptación del motor. |
| CA-09 | La entrega no instala ni ejecuta un motor, envía archivos a terceros o cambia código de producto, contratos, datos, permisos o interfaz. Documenta que revisión, confirmación, historial y actualización del resumen siguen pendientes. |
| CA-10 | Las futuras tareas registran verificaciones pertinentes de los artefactos y límites; se completa revisión técnica del SDD antes de producir los entregables, revisión independiente de su implementación/evidencia y revisión final del usuario conforme a AGENTS.md. |

## 9. Decisiones para revisión y preparación posterior

La aprobación completa comprende los doce casos, los campos de la sección 4,
las reglas de comparación y los entregables y criterios del documento, además
del alcance confirmado previamente. Las decisiones técnicas para el plan se
consultan antes de redactarlo; su aclaración se registra en la sección 13.

El plan, una vez autorizado, concretará cómo generar y organizar los archivos
y referencias, asegurar su identidad, documentar la revisión visual y verificar
la coherencia del conjunto. No elegirá un motor como efecto de esa preparación.

Después de esta entrega se podrá preparar la selección y evaluación de una
herramienta contra el conjunto, con umbrales y tiempos acordados antes de su
implementación. Los formatos finalmente procesables, ejecución inmediata o en
segundo plano, fallos, reintentos, reprocesamiento y el recorrido de revisión y
confirmación conservarán su preparación y aprobación propias según el roadmap.

## 10. Registro de preparación y confirmaciones — 2026-11-07

Tras consultar el estado, el usuario solicita «vamos con la siguiente feature»
y después «continua». Se inicia exclusivamente su especificación, siguiendo la
secuencia de la fase documental, sin crear plan, tareas o artefactos de prueba.

Consultas y respuestas confirmadas durante la preparación:

- Alcance: «Preparar la evaluación; motor e integración después (recomendado)».
- Primer tipo documental: «Exámenes de laboratorio (recomendado)».

Se registran como acuerdos parciales. No aprueban por inferencia los campos,
casos, métricas o el documento completo, ni autorizan otra etapa SDD.

## 11. Comprobaciones de preparación

Durante la preparación inicial se verificaron cinco documentos: esta spec,
README, índice documental, roadmap y
changelog. Comprobados UTF-8, finales LF, salto final, ausencia de espacios
finales, 154 enlaces locales/anclas y `git diff --check`, sin incidencias.
Comprobada la secuencia de doce casos y diez criterios y que esta carpeta
contiene exclusivamente `spec.md`. No se ejecutaron pruebas de aplicación,
generaron archivos ficticios ni instalaron dependencias por este cambio documental.

Se delegó al agente configurado `technical-reviewer`, con contexto nuevo, una
revisión preliminar de la spec y sus referencias de estado frente a HEAD
`80838a2f9f82a62e95bfb1e9de5cb89ef333eb94`. Contrastó constitución, reglas de
trabajo, FEAT-009 y base documental pertinente; no modificó archivos ni ejecutó
controles. Su informe no identificó defectos demostrables, bloqueos técnicos ni
decisiones técnicas adicionales indispensables para presentar el borrador.

Se incorporaron sus dos precisiones opcionales: LAB-09 conserva la leyenda
ficticia aunque no tenga datos clínicos, y los conteos usan correspondencia uno
a uno sin premiar duplicados. No cambian las confirmaciones del usuario ni
suponen aceptación de riesgos. El revisor no verificó los resultados de los
controles del principal; su inspección fue de lectura sobre el sandbox heredado,
sin aislamiento independiente acreditado.

La revisión del SDD completo corresponderá cuando estén autorizados y preparados
también el plan y las tareas; esta revisión preliminar no la sustituye, no aprueba
la especificación ni autoriza implementación o cierre.

## 12. Aprobación de la especificación — 2026-11-07

El usuario indica «Spec.md queda aprobado» y solicita preparar `plan.md` como
hoja de ruta técnica de alto nivel, previa consulta de decisiones relevantes y
revisión de redundancia con esta spec. Se registra la aprobación del documento
completo y la autorización exclusiva del plan. No autoriza código ni `tasks.md`.

## 13. Aclaración confirmada para el plan — 2026-11-07

Antes de redactar el plan se consultó cómo producir los archivos. El usuario
elige «Generación reproducible con ReportLab, sin servicios externos» ante la
propuesta de scripts Python locales que reutilicen Pillow/pypdf y añadan ReportLab
solo como dependencia de desarrollo para los PDF con texto.

La confirmación concreta el modo de generación; no selecciona un motor de
extracción ni autoriza instalar dependencias o implementar. Las versiones,
organización y verificación técnica se concretaron en el plan, que quedó entonces
pendiente de aprobación propia y fue aprobado posteriormente en la sección 14.

## 14. Aprobación del plan y autorización de tareas — 2026-11-07

El usuario indica «Plan.md queda aprobado» y solicita crear `tasks.md`
exclusivamente desde spec y plan aprobados, con tareas pequeñas, ordenadas,
verificables y con resultado observable. Se registra la aprobación del plan y
la autorización exclusiva del desglose, sin decisiones nuevas. Si falta una
decisión necesaria, se debe detener su preparación y consultarla. No autoriza
implementar código ni producir los artefactos de evaluación.

## 15. Aprobación de tareas e implementación — 2026-11-08

El usuario indica «feat010 aprobada, marcala e implementala». Se registra la
aprobación de las 39 tareas y la autorización para implementar y verificar el
alcance de spec y plan aprobados. La revisión técnica del SDD ya consta en el
plan, sección 5. Esta autorización no sustituye la revisión final ni cierra la
feature.

## 16. Revisión final y cierre — 2026-11-08

El usuario indica «aprueba el cierre de feat10». Se registra su aprobación final
de la entrega y el cierre de FEAT-010, con las 39 tareas completadas. La evidencia,
la revisión técnica independiente sin hallazgos y los límites se conservan en
[tareas, secciones 11–12 y 15](tasks.md#15-revisión-final-y-cierre--2026-11-08).
El cierre corresponde al conjunto ficticio y sus herramientas; no acredita
extracción automática ni autoriza iniciar otra feature.
