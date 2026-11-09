# FEAT-011 — Evaluación local de herramientas de extracción de laboratorio

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-08.
Aprobación del documento completo: Usuario, 2026-11-08.
Autorización vigente: Implementar el SDD completo, autorizado por el usuario el 2026-11-09.
Estado de la feature: Completada y cerrada el 2026-11-09.
Revisión humana y aprobación final: Usuario, 2026-11-09.
Confirmación parcial: Solo herramientas locales, sin enviar archivos a terceros
(usuario, 2026-11-08; sección 10).

La aprobación comprende el documento completo, incluidos protocolo, umbrales
y criterios. Los encabezados que conservan «propuestos» proceden de la redacción
inicial y no dejan esas reglas pendientes. Registro de aprobación en sección 13.

## 1. Problema y objetivo

MEDLINK conserva documentos privados mediante FEAT-009 y dispone del conjunto
ficticio de laboratorio de FEAT-010, ya cerrado. Todavía no ha ejecutado un motor
contra esas referencias ni cuenta con evidencia para elegir cómo extraer datos
revisables. Un PDF con texto, una fotografía y un PDF rasterizado no deben darse
por procesables solo porque la aplicación admita guardarlos.

Esta feature propone comparar dos alternativas locales sobre el mismo conjunto
y registrar su fidelidad, procedencia, fallos y duración. La entrega permitirá
recomendar una alternativa para una futura integración o concluir que ninguna
cumple los requisitos propuestos. La recomendación no habilita por sí sola
procesamiento en cuentas ni incorpora datos al historial.

## 2. Fuentes y base existente

- [Misión, criterios del MVP](../../constitution/mission.md#8-criterios-de-éxito-del-mvp):
  extracción acotada y revisable, con métricas y tiempos definidos antes de evaluar.
- [Roadmap, fase 3](../../constitution/roadmap.md#fase-3--documentos-e-historial):
  originales privados, evaluación y después integración y revisión del titular.
- [Arquitectura, información y procedencia](../../constitution/architecture.md#7-información-y-procedencia):
  original, intento, resultado y datos confirmados como conceptos distintos.
- [Stack, decisiones pendientes](../../constitution/tech-stack.md#9-configuración-y-servicios-pendientes)
  y [convenciones](../../constitution/conventions.md#8-pruebas-y-evidencia):
  herramientas aún por elegir y evidencia proporcional y reproducible.
- [FEAT-009](../FEAT-009-documentos-personales/spec.md) y
  [módulo documental](../../../docs/modules/documents.md): almacenamiento privado,
  validación y recuperación, sin extracción.
- [FEAT-010](../FEAT-010-evaluacion-extraccion/spec.md),
  [plan](../FEAT-010-evaluacion-extraccion/plan.md) y
  [tareas y cierre](../FEAT-010-evaluacion-extraccion/tasks.md#15-revisión-final-y-cierre--2026-11-08):
  alcance, herramientas disponibles, evidencia y limitaciones del conjunto.
- [Guía de evaluación](../../../docs/evaluation/laboratory/README.md),
  [catálogo](../../../docs/evaluation/laboratory/catalog.json) y
  [plantilla](../../../docs/evaluation/laboratory/report-template.json):
  doce casos, referencias revisadas y reglas de comparación vigentes.
- [AGENTS.md](../../../AGENTS.md): etapas SDD, protección de datos y revisión técnica.

Estas fuentes se consultaron por lectura. No se ha instalado, ejecutado ni
seleccionado una herramienta de extracción al preparar este documento.

## 3. Usuarios, alcance y entregables propuestos

Los usuarios directos son quienes desarrollan y revisan MEDLINK. El titular de
la cuenta se beneficiará posteriormente de una extracción cuya fidelidad y
limitaciones se hayan comprobado antes de integrarla.

Se propone entregar, después de aprobar el SDD completo:

1. Dos alternativas locales con versiones y configuración identificables,
   justificación de su elección y documentación de sus formatos y requisitos.
   Cada alternativa comprende el recorrido completo desde el archivo hasta
   campos y procedencia; un OCR o lector de texto por sí solo no equivale a
   extraer la tabla de laboratorio.
2. Un procedimiento reproducible de ejecución y comparación, aislado de las
   cuentas, base de datos y almacenamiento privado de MEDLINK.
3. Salidas originales, resultados estructurados y evaluación de los doce casos
   por alternativa y repetición, incluidos errores y formatos no soportados.
4. Un informe comparativo con una recomendación justificada o la conclusión
   «ninguna alternativa cumple», con límites y trabajo posterior identificados.

Las dos alternativas deberán diferir en al menos una herramienta principal de
lectura, OCR o estructuración; cambiar solo un parámetro no cuenta como segunda
alternativa. Su selección y dependencias concretas se resolverán en el plan,
con documentación oficial compatible y consulta de decisiones relevantes.
El objetivo de comparación cubre PDF con texto, PDF rasterizado, JPEG y PNG;
una limitación de soporte se registra, sin retirar ese caso del conjunto.

Quedan fuera endpoints, pantallas, modelos o migraciones de producto, procesamiento
de documentos de cuentas, colas, reintentos automáticos de la aplicación,
reprocesamiento de confirmados, historial, resumen y colaboración. Tampoco se
incluyen servicios externos, entrenamiento de modelos, nuevos documentos de
evaluación ni extracción de recetas o informes narrativos. LAB-11 se conserva
como caso negativo de receta, sin ampliar el tipo documental admitido.

## 4. Reglas de extracción y procedencia

Se mantienen los campos y las reglas aprobadas en
[FEAT-010, secciones 4–6](../FEAT-010-evaluacion-extraccion/spec.md#4-campos-y-reglas-de-interpretación-propuestos):
fecha explícita de emisión, analito, resultado, unidad, referencia informada y
procedencia por archivo, página y ubicación reconocible.

Cada resultado debe poder contrastarse con la salida original de la alternativa
y con la región del documento que lo respalda. La procedencia debe derivarse de
la entrada procesada; no se copia de los JSON esperados ni se fabrica a partir
del identificador LAB. Una ubicación por región o coordenadas es válida si
permite identificar inequívocamente la fila y columna al comparar.

Se conservan signos, ceros, decimales, resultados cualitativos, unidades y
asociación de filas. No se completan unidades ni referencias ausentes, convierten
resultados o interpretan valores clínicos. Las dos Glucosa de LAB-05 siguen
siendo filas diferentes y los encabezados repetidos no crean observaciones.
La fecha de muestra de LAB-08 no sustituye a la de emisión. LAB-12 conserva las
filas legibles y señala conflicto, sin elegir una fecha contradictoria.

Se distinguen dos dimensiones del resultado:

- Ejecución: completada, formato no soportado, tiempo agotado o error. Un fallo
  técnico no equivale a haber reconocido correctamente un caso negativo.
- Contenido: legible, sin contenido útil, ilegible, fuera de alcance o conflicto
  de fecha, según las referencias de FEAT-010. Una abstención no se cuenta como
  acierto en un campo legible ni como reconocimiento de un estado diferente.

El formato de intercambio de evaluación se concretará en el plan. No establece
el contrato de la futura API de procesamiento ni persiste datos de salud.

## 5. Comparación y prevención de ajustes al resultado esperado

Se utiliza el conjunto `1.0.0` completo de FEAT-010, con catálogo y referencias
vigentes verificados antes y después de las ejecuciones. La plantilla original
permanece en `not_run`; los informes ejecutados se guardan por separado y
conservan su vínculo con versión y hashes del conjunto.

Las alternativas reciben los archivos, sin acceso a referencias, catálogo de
resultados esperados ni capturas de revisión durante la extracción. No se
permiten valores precargados, reglas por identificador de caso, correcciones
manuales de salidas ni consultas a las referencias desde el extractor. La
comparación posterior sí usa esas referencias. Se conserva la salida original
y se identifica toda transformación general aplicada al estructurarla.

Antes de la comparación final se fijan versiones, configuración y reglas
generales de cada alternativa. Cualquier ajuste posterior queda identificado
como una configuración nueva y exige repetir los doce casos; no se sustituyen
salidas anteriores para mostrar solo el mejor resultado. LAB-01 a LAB-04 se
mantienen como `FAM-01`, sin repartir variantes entre ajuste y evaluación.
Como el conjunto y sus referencias son conocidos, no se presenta esta evaluación
como prueba ciega ni como evidencia de generalización a documentos reales.

Los conteos, emparejamiento uno a uno y métricas siguen exactamente la
[guía de FEAT-010](../../../docs/evaluation/laboratory/README.md#procedimiento-de-comparación-futura):
precisión, recuperación, filas, campos, ausencias, ambigüedades, procedencia y
coincidencia estricta. Los denominadores cero se informan como «No aplica», con
conteos. Los formatos no soportados siguen visibles como incumplimientos, sin
convertirlos en aciertos o eliminar sus campos esperados del denominador.

Se muestran los resultados por caso, formato, familia y repetición. Se calculan
las agrupaciones sumando conteos y recalculando cocientes; las cuatro variantes
de FAM-01 permanecen visibles para evitar presentar una media global como
cuatro exámenes independientes. Ninguna media sustituye el cumplimiento por caso.

## 6. Protocolo y condiciones de ejecución propuestos

Para cada alternativa se realizan tres pasadas secuenciales completas de los
doce casos, con la misma configuración y recursos. No se selecciona el mejor
intento: se conservan las tres salidas y se indican las diferencias. No hay
reintentos silenciosos; un error queda registrado en su pasada.

La duración por documento se mide desde el inicio del proceso extractor hasta
que produce su resultado estructurado o termina en error. Incluye inicialización,
carga de modelos, lectura, OCR cuando corresponda y estructuración. Cada caso
parte de un proceso nuevo, sin reutilizar resultados ni caché de extracción.
La descarga e instalación previa de dependencias o modelos y la comparación
posterior con referencias se registran aparte, sin mezclarse con ese tiempo.

Se proponen ejecución en CPU local sin requerir GPU, máximo de 30 segundos por
documento y un entorno de referencia común, con límites de recursos concretados
en el plan antes de implementar. El presupuesto es un límite de esta evaluación,
no un tiempo prometido a usuarios. Al agotarlo, se detiene y recoge el proceso y
sus descendientes; cualquier salida parcial se conserva como evidencia de fallo,
sin declararla extracción completada. Se registran las duraciones individuales,
mediana y máximo observado; doce casos no justifican percentiles de producción.

El informe identifica sistema, arquitectura, CPU, memoria disponible y límites,
versiones, modelos, idiomas, parámetros, pasos de preparación, comandos reales
y fecha. Una incompatibilidad o instalación fallida se comunica; no se cambia
el stack, contratan recursos o sustituyen alternativas silenciosamente para
obtener un resultado. La resolución relevante vuelve al usuario y al plan.

## 7. Umbrales propuestos y decisión resultante

Estos umbrales quedaron **aprobados por el usuario el 2026-11-08** junto con el
documento. Se definen antes de ejecutar para evitar ajustarlos a los resultados.

Una alternativa será elegible para recomendar su futura integración únicamente
si, en las tres pasadas:

1. Completa los doce casos sin errores técnicos, tiempos agotados ni formatos
   no soportados, dentro de los 30 segundos por documento.
2. Cumple coincidencia estricta en los doce casos conforme a FEAT-010: filas,
   campos y procedencia correctos, sin añadidos ni duplicados; ausencias y
   conflictos respetados y los tres casos negativos diferenciados correctamente.
3. Mantiene esos resultados de contenido entre pasadas y dispone de versiones,
   configuración y evidencia suficientes para repetir la evaluación.

Esto exige precisión y recuperación de 1 cuando corresponden y cero valores
sin respaldo. Una salida vacía general no cumple los casos positivos. No se
rebajan requisitos ni se excluyen formatos después de ver los resultados.

Si cumplen ambas, se recomienda la que tenga menor peor tiempo observado por
documento en el mismo entorno; en igualdad, la de menor mediana. Si persiste
el empate, el informe presenta ambas como elegibles sin inventar una ventaja.
Licencia, dependencias y complejidad operativa se describen como condiciones
para la posterior decisión humana; una medición favorable no aprueba su adopción.

Si no cumple ninguna, la feature puede entregar correctamente la evaluación
y recomendar no integrar todavía, señalando causas y próximos pasos propuestos.
Los requisitos de una futura integración o una reducción de formatos necesitan
su propia decisión y especificación; no se aprueban por este informe.

## 8. Protección de datos y conservación del alcance

Solo se procesan los doce originales ficticios. Las herramientas funcionan
localmente, sin enviar documentos, texto, resultados o telemetría con contenido
a terceros. La obtención previa de paquetes o modelos debe identificarse y no
autoriza transferir entradas; la ejecución de extracción no necesita red.
No se usan cuentas, credenciales, `.env`, bases ni volúmenes privados de MEDLINK.

Se preservan originales, referencias, catálogo y revisión visual. Un desacuerdo
con la referencia se documenta; no se corrige el conjunto para mejorar una
puntuación dentro de esta feature. Si se demuestra un defecto de la referencia,
se detiene la comparación afectada y se solicita su tratamiento y revisión de
versión antes de continuar con resultados comparables.

Las salidas y logs de evaluación contienen solo material ficticio y datos
técnicos necesarios. No se incorporan secretos ni documentos reales. Ninguna
ejecución modifica el perfil, guarda antecedentes confirmados o cambia permisos.
Las dependencias de evaluación quedan separadas de la ejecución del producto;
el plan concretará su aislamiento y reproducibilidad sin sustituir el stack.

## 9. Criterios de aceptación propuestos

Estos criterios corresponden a la futura entrega de evaluación, no a la mera
preparación del borrador. Ningún resultado de motor se da por obtenido ahora.

| ID | Resultado observable requerido |
|---|---|
| CA-01 | Se documentan dos alternativas distintas conforme a §3, con herramientas/versiones/configuración, fuentes oficiales, licencia, formatos y requisitos; su elección y dependencias constan en el plan aprobado. |
| CA-02 | El conjunto 1.0.0 y sus hashes se verifican antes y después; se conservan los doce casos y la familia FAM-01, sin modificar archivos, referencias, revisión visual ni plantilla original. |
| CA-03 | Cada alternativa procesa los doce casos en tres pasadas secuenciales con configuración fija; se conservan salidas originales y estructuradas, tiempos, errores, formatos no soportados y diferencias entre pasadas. |
| CA-04 | La extracción deriva campos y procedencia de cada original, sin leer referencias ni precargar valores; el procedimiento separa extracción y comparación y permite inspeccionar cada transformación. |
| CA-05 | La comparación aplica la guía vigente, con emparejamiento uno a uno, conteos, precisión, recuperación, denominadores cero y coincidencia estricta por caso/formato/familia/pasada; comprueba expresamente LAB-05 a LAB-12 y no premia abstenciones en positivos. |
| CA-06 | Se documentan entorno y recursos comunes, las 72 ejecuciones previstas, duración incluyendo inicialización y máximo de 30 segundos; los fallos y tiempos agotados quedan registrados sin reintentos silenciosos ni selección del mejor intento. |
| CA-07 | El informe aplica los umbrales de §7 sin relajarlos: recomienda una alternativa elegible, presenta empate o concluye que ninguna cumple; diferencia entrega de la evaluación y aceptación de un motor para integrar. |
| CA-08 | Se entregan instrucciones reproducibles con comandos reales y evidencia de los controles de ejecución/comparación; se declaran dependencias/modelos, pasos previos y límites de compatibilidad y generalización. |
| CA-09 | La extracción se realiza sin red ni documentos reales, con recursos aislados de cuentas y storage privado; la entrega no añade APIs, pantallas, persistencia médica, permisos o procesamiento en el producto. |
| CA-10 | Se registran verificaciones pertinentes, revisión técnica del SDD completo antes de implementar, revisión independiente de herramientas/resultados/evidencia y revisión final del usuario conforme a AGENTS.md. |

## 10. Registro de preparación y decisiones para revisión — 2026-11-08

Tras aprobar el cierre de FEAT-010, el usuario solicita «vamos a con la
preparacion de la spec de la siguiente feature». Se inicia exclusivamente esta
especificación según el siguiente paso del roadmap. El cierre de FEAT-010 y
sus cambios documentales locales se conservan.

Ante la consulta sobre herramientas a considerar, confirma «Solo herramientas
locales, sin enviar archivos a terceros (recomendado)». Esta confirmación fija
ese límite; no aprueba por inferencia el resto del documento.

Quedan para revisión del borrador: dos alternativas completas, tres pasadas de
los doce casos, ejecución en CPU, coincidencia estricta en todos los casos y
máximo de 30 segundos por documento como requisito de recomendación. Son
propuestas del agente, no decisiones confirmadas ni rendimiento medido.

No se crean `plan.md`, `tasks.md`, herramientas o resultados de ejecución.
Después de aprobar esta spec y autorizar el plan, se concretarán alternativas,
dependencias, recursos y diseño de ejecución/comparación, consultando decisiones
relevantes antes de escribirlo. La revisión preliminar de la spec no sustituye
la revisión técnica del SDD completo ni la aprobación de cada etapa.

## 11. Comprobaciones de preparación

Comprobados ocho documentos modificados o nuevos, incluidos los cambios locales
del cierre de FEAT-010: UTF-8, finales LF, salto final, ausencia de espacios
finales y 201 enlaces locales/anclas correctos. Verificada la secuencia CA-01
a CA-10 y que esta carpeta contiene únicamente `spec.md` en borrador.
`git diff --check` correcto. No se ejecutaron pruebas de aplicación ni motores,
instalaron dependencias o generaron resultados de evaluación por esta preparación.

## 12. Revisión técnica preliminar — 2026-11-08

Delegación real al agente configurado `technical-reviewer`, con contexto nuevo,
para revisar esta spec y sus referencias de estado frente a HEAD `c5c5d2d`.
Inspeccionó reglas, constitución, SDD de FEAT-010, guía, catálogo, plantilla y
referencias pertinentes de LAB-05 y LAB-07 a LAB-12, además del alcance de FEAT-009
y los cambios de README, índice, roadmap y changelog. Distinguió los cambios
previos del cierre de FEAT-010 del nuevo borrador.

**Resultado: sin hallazgos demostrables ni bloqueos técnicos.** Confirmó coherencia
de reglas y métricas con FEAT-010, separación de fallos y estados de contenido,
casos no soportados visibles, conservación de salidas y configuraciones,
aislamiento del producto y posibilidad de que ninguna candidata cumpla.
No indicó correcciones ni mejoras indispensables. Dos alternativas, tres
pasadas, CPU, 30 segundos y coincidencia estricta siguen como propuestas para
revisión humana; la viabilidad concreta de herramientas y recursos requiere
el futuro plan, sin considerarla comprobada en esta etapa.

El revisor no ejecutó motores, pruebas, builds, instalaciones, servicios ni
verificadores. No repitió revisión visual ni hashes de los originales ni auditó
el código de FEAT-010. Los controles de la sección 11 fueron ejecutados por el
principal, no por el revisor. No modificó archivos; la restricción de lectura
fue de comportamiento sobre el sandbox heredado, sin aislamiento independiente
acreditado. Esta revisión preliminar no aprueba la spec ni sustituye la revisión
del SDD completo antes de implementar.

## 13. Aprobación de la especificación y autorización del plan — 2026-11-08

El usuario indica «Spec.md queda aprobado» y solicita preparar `plan.md` como
hoja de ruta técnica de alto nivel, consultando antes de redactarlo cualquier
decisión técnica relevante pendiente y revisando que no sea redundante con esta
spec. Se registra la aprobación del documento completo y la autorización
exclusiva del plan. No autoriza código, instalaciones, evaluación de motores
ni creación de `tasks.md`.

Quedan aprobados también dos alternativas completas, tres pasadas de los doce
casos, ejecución en CPU, coincidencia estricta y máximo de 30 segundos por
documento como condición de recomendación. No son resultados medidos. Las
elecciones de herramientas, dependencias, aislamiento y recursos se consultan
antes de concretarlas en el plan; la aprobación de esta spec no las decide.

## 14. Decisiones técnicas confirmadas para el plan — 2026-11-08

Antes de redactar el plan se consultaron las alternativas, el aislamiento de
dependencias y los recursos comunes. El usuario confirmó:

- Tesseract frente a RapidOCR, compartiendo lectura directa de PDF con texto
  y reglas de estructuración; las imágenes y los PDF rasterizados usan el OCR
  correspondiente a cada alternativa.
- Un entorno Docker separado con proyecto uv y `uv.lock` propios, manteniendo
  Python del proyecto y sin ampliar las dependencias del backend.
- Dos CPU y 4 GiB de memoria por ejecución, conservando el límite temporal y
  los umbrales ya aprobados.

Son confirmaciones técnicas parciales para preparar el plan. No aprueban por
inferencia ese documento ni autorizan instalaciones, código, tareas o evaluación.

## 15. Aprobación del plan y autorización de tareas — 2026-11-08

El usuario indica «Plan.md queda aprobado» y solicita crear `tasks.md`
exclusivamente desde esta spec y el plan aprobados, con tareas pequeñas,
ordenadas, verificables y un resultado observable por tarea. No se introducirán
decisiones nuevas; si falta una decisión necesaria, se debe detener el desglose
y consultarla. Se registra la aprobación completa del plan y la autorización
exclusiva de las tareas, sin implementación de código ni evaluación de motores.

## 15. Aprobación e inicio de implementación — 2026-11-09

El usuario indica «feat11 aprobada, amrcala e implementala». Se registra la
aprobación de las tareas y la autorización para implementar spec, plan y tareas
aprobados, después de la revisión independiente del SDD sin hallazgos. No
equivale a revisión final, adopción de un motor ni cierre de la feature.

## 16. Implementación disponible — 2026-11-09

Disponible la herramienta separada con 72 intentos de local-v2, 34 pruebas
correctas, Ruff y controles reales de aislamiento/supervisión. El cálculo
provisional favorece RapidOCR (36/36 estrictos frente a 24/36 de Tesseract).
En la entrega inicial faltaba la revisión humana de correspondencias, que la
inspección IA no sustituía. Registro de aquella entrega y evidencia en las
[tareas](tasks.md#14-resultados-disponibles-y-condición-humana--2026-11-09).
En esa entrega inicial no se registró evaluación definitiva ni cierre.
La aprobación y el cierre posteriores están en sección 17.

## 17. Aprobación final y cierre — 2026-11-09

El usuario confirma «ok, aprobado y revision completa» después de explicar
el control humano y los pasos de finalización. Se registra confirmación humana
de correspondencias y aprobación final; se recalculan los seis informes sin
cambiar predicciones, pares ni métricas. RapidOCR cumple 36/36 casos estrictos;
Tesseract cumple 24/36. Completadas las 49 tareas y cerrada FEAT-011 el mismo día.
Evidencia y límites en [tareas, sección 17](tasks.md#17-revisión-humana-informes-finales-y-cierre--2026-11-09).
El cierre entrega la evaluación y su recomendación; la integración del motor
requiere una feature posterior y no queda autorizada aquí.
