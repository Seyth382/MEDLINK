# FEAT-012 — Extracción de laboratorio y revisión del titular

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-09.
Aprobación del documento completo: Usuario, 2026-11-09.
Revisión final y cierre de la feature: Usuario, 2026-11-10; registro en tasks.md, sección 16.
Autorización vigente: Implementar el alcance de spec, plan y tareas aprobados
por el usuario el 2026-11-09; revisión final y cierre aprobados el 2026-11-10.
Confirmaciones parciales: Inicio manual desde cualquier categoría, consulta por
documento y protección de confirmados (usuario, 2026-11-09; sección 12).

La aprobación comprende las reglas y los doce criterios, incluida la adopción
de la alternativa RapidOCR y el máximo de 30 segundos. Los encabezados que
conservan «propuestos» proceden de la preparación inicial y no dejan esas reglas
pendientes. La autorización anterior de preparación de tareas consta en la sección 16.
El usuario aprobó después el SDD completo y autorizó implementar; autorización
vigente registrada en la sección 17.

## 1. Problema y objetivo

MEDLINK guarda originales privados mediante FEAT-009. FEAT-010 preparó doce
casos ficticios y FEAT-011 evaluó dos alternativas locales: RapidOCR obtuvo
36/36 coincidencias estrictas y fue la recomendación final. Esa evaluación
está cerrada; la aplicación todavía no permite extraer ni revisar esos datos.

Esta feature propone conectar una extracción local de laboratorio con el
documento del titular. El resultado será un borrador que pueda revisar, corregir,
descartar o confirmar. Original guardado, ejecución completada y datos confirmados
se comunicarán como hechos distintos. Un fallo de procesamiento conservará el
documento y sus metadatos.

La confirmación guardará un resultado privado asociado al documento. El usuario
confirmó dejar la vista cronológica del historial para otra feature. No se
actualizarán automáticamente perfil, resumen ni dashboard desde la extracción.

## 2. Fuentes y base existente

- [Misión](../../constitution/mission.md), en especial el recorrido principal y
  los criterios del MVP: extracción acotada, revisión del titular y procedencia.
- [Roadmap, fase 3](../../constitution/roadmap.md#fase-3--documentos-e-historial):
  integración después de la evaluación y posterior consulta del historial.
- [Arquitectura](../../constitution/architecture.md), secciones 7–9: documento,
  intento, salida original, borrador y confirmación como conceptos relacionados;
  adaptador de procesamiento y modalidad de ejecución por concretar.
- [Stack](../../constitution/tech-stack.md),
  [convenciones](../../constitution/conventions.md) y [AGENTS.md](../../../AGENTS.md).
- [FEAT-009](../FEAT-009-documentos-personales/spec.md) y
  [módulo documental](../../../docs/modules/documents.md): documentos propios,
  validación, recuperación, descarga protegida y original inmutable.
- [FEAT-010](../FEAT-010-evaluacion-extraccion/spec.md) y
  [conjunto de laboratorio](../../../docs/evaluation/laboratory/README.md):
  campos, doce casos, ausencias, negativos, conflicto de fecha y comparación.
- [FEAT-011](../FEAT-011-evaluacion-motores-extraccion/spec.md), su
  [plan](../FEAT-011-evaluacion-motores-extraccion/plan.md), sus
  [tareas y cierre](../FEAT-011-evaluacion-motores-extraccion/tasks.md) y el
  [informe final](../../../docs/evaluation/extraction/report.md): alternativa
  recomendada, configuración evaluada, evidencia y límites.

La evidencia de evaluación utiliza un conjunto conocido y ficticio. No acredita
generalización a cualquier laboratorio, validación clínica ni funcionamiento
de la futura integración. Su código y formato de intercambio tampoco constituyen
por sí solos el contrato de la API de producto.

## 3. Usuarios, alcance y exclusiones propuestos

El usuario directo es el titular autenticado que consulta un documento propio.
No necesita completar el perfil ni declarar una profesión.

Se propone incluir:

1. Acción manual «Extraer datos» desde el detalle de un documento guardado,
   también si se cargó antes de implementar esta feature.
2. Extracción local de tablas de laboratorio en español desde PDF con texto,
   PDF rasterizado, JPEG y PNG, tomando como base la alternativa RapidOCR de
   FEAT-011 y su lectura directa de PDF cuando corresponda.
3. Consulta del estado y recuperación del resultado desde el mismo documento.
4. Revisión con procedencia, correcciones guardadas, descarte y confirmación
   explícita; consulta posterior del resultado confirmado.
5. Reintento manual de fallos y sustitución explícita de borradores, preservando
   los antecedentes de cada intento y sin alterar resultados confirmados.

El usuario confirmó habilitar la acción desde **cualquier categoría documental**,
incluidos laboratorios guardados como «Informe» u «Otro». No se modifica la
categoría ni se deduce de ella que el contenido sea compatible. El reconocimiento
inicial propuesto se limita a tablas de determinación, resultado, unidad y
referencia con disposición equivalente a
la evaluada en FEAT-011; otras disposiciones pueden no producir datos revisables.
No se promete reconocer cualquier archivo válido para almacenamiento.

Quedan fuera extracción de recetas e informes narrativos, traducción, interpretación
clínica, normalización de analitos o unidades, integración con centros médicos,
servicios externos y entrenamiento de modelos. También quedan fuera historial
cronológico, evolución gráfica de resultados, alimentación del resumen, compartición,
aportes ajenos, paneles del personal, edición/eliminación de documentos y modificación
de resultados confirmados. No se incluye un visor embebido del original: se
mantiene su descarga protegida para contrastar los datos.

## 4. Inicio y límites propuestos

El inicio manual desde el detalle y la ausencia de procesamiento automático
al cargar quedaron confirmados por el usuario. Guardar o volver a cargar un
original no inicia ni repite extracción. La repetición de FEAT-009 sigue mostrando
el mismo documento con su estado de procesamiento y sus resultados existentes.

Antes de admitir un intento, backend comprueba sesión, titularidad, guardado
completo y disponibilidad e integridad del original. Un original inaccesible,
alterado o reservado no se presenta como procesado ni se sustituye.

Se propone un máximo de **30 segundos de ejecución de extracción por documento**,
incluida inicialización del motor, lectura, OCR y estructuración. Este límite
quedó aprobado con la especificación completa para esta integración; no equivale
al tiempo total de respuesta de la interfaz.
Al excederlo se termina el intento y se comunica el límite, sin publicar datos
parciales como resultado completo. Preparación de dependencias/modelos se hace
antes de atender intentos y no a partir del documento del usuario.

El almacenamiento conserva los límites aprobados de FEAT-009: 10 MiB, 300 páginas
por PDF y 40 megapíxeles por imagen. Admitir su guardado no garantiza completar
la extracción dentro del presupuesto. No se recortan páginas ni filas en silencio.
Los límites adicionales se confirmaron antes del plan: una extracción simultánea,
2 CPU, 4 GiB, rasterización a 300 dpi con hasta 40 000 000 píxeles por página,
512 MiB temporales y 64 MiB de salidas. Excederlos falla el intento sin cambiar
el original guardado ni publicar una extracción truncada. Registro en sección 15.

## 5. Datos extraíbles y procedencia

| Dato | Regla propuesta |
|---|---|
| Fecha de emisión | Fecha explícita de emisión, con texto original y fecha de calendario cuando sea inequívoca. Ausente o contradictoria se mantiene sin fecha elegida. No se toma la de muestra, carga ni el metadato documental como sustituto. |
| Determinación o analito | Texto de la fila, sin catálogo clínico obligatorio. Dos filas del mismo nombre conservan identidades y ubicaciones diferentes. |
| Resultado | Texto literal: signos, ceros, separadores decimales y respuestas cualitativas. No exige un número ni convierte valores. |
| Unidad | Texto explícito de la misma fila o ausencia; no se completa por el nombre del analito. |
| Referencia informada | Texto del intervalo o referencia de la misma fila o ausencia, sin clasificar el resultado como normal o anormal. |
| Procedencia | Documento, intento y página desde 1, más región o ubicación reconocible de cada dato. Las imágenes tienen una página. |

Se conserva privadamente la salida original del extractor, su configuración y
versión, además de la propuesta estructurada. Las correcciones del titular no
modifican esa salida ni se atribuyen al motor. La interfaz permite distinguir
valor extraído, valor corregido y ausencia, y relacionarlos con el original.
No se copian referencias del conjunto de evaluación para completar datos.

No se extraen como campos de producto identidad, RUT, direcciones, firmas,
diagnósticos ni recomendaciones. El texto crudo puede contener contexto del
documento; sigue siendo privado, no se vuelca en logs ni se entrega íntegramente
como parte de una consulta corriente del borrador.

## 6. Estados y recorrido propuestos

El detalle distingue el estado del documento, el del intento y el de revisión.
La tabla expresa estados observables; no fija nombres de tablas ni códigos de API.

| Situación | Comportamiento requerido |
|---|---|
| Sin extracción | Original guardado y descargable; se ofrece iniciar desde cualquier categoría documental. |
| Intento en curso | Se comunica procesamiento, sin porcentaje inventado ni segundo intento simultáneo para el mismo documento. |
| Fallo técnico o tiempo agotado | Se informa el problema, se conserva el original y se ofrece reintentar explícitamente cuando sea posible. Una salida incompleta no es revisable como éxito. |
| Sin contenido útil | Ejecución terminada sin datos de laboratorio identificados; no se crea un resultado confirmado vacío. |
| Ilegible | No se obtuvieron datos fiables para el alcance; se distingue de un fallo técnico y de la ausencia de contenido. |
| Fuera de alcance | Se informa que el contenido reconocido no corresponde al laboratorio admitido, por ejemplo una receta. |
| Pendiente de revisión | Se muestran las filas extraídas, ausencias, procedencia y avisos; todavía no son datos confirmados. |
| Conflicto de fecha | Las filas legibles siguen revisables; se muestran candidatos y ubicaciones sin elegir una fecha automáticamente. |
| Descartado | El titular descartó el borrador; se conservan intento y resultado original, y puede iniciar otro intento explícito. |
| Confirmado | Resultado privado guardado con las correcciones y la identidad/fecha de confirmación; se consulta desde el documento. |

Un negativo reconocido es un resultado del procesamiento, no una extracción
útil confirmada. Los casos LAB-09, LAB-10 y LAB-11 se mantienen diferenciados.
Un conflicto de fecha no elimina las filas legibles de LAB-12.

## 7. Revisión, corrección y confirmación propuestas

La revisión ofrece descargar el original y consultar la página/ubicación de
los datos. Se propone guardar explícitamente las correcciones como borrador
para retomarlas tras recarga o nuevo ingreso. No se informa «Guardado» antes
de que backend confirme persistencia; salir con cambios locales sin guardar
requiere un aviso, sin persistirlos en almacenamiento web.

El titular puede corregir textos de las filas, marcar unidad o referencia como
ausente, excluir una fila espuria y añadir una fila omitida indicando su página
y ubicación reconocible. Una fila incluida necesita analito y resultado no vacíos.
Las filas añadidas y los valores corregidos se identifican como intervención
del titular; conservan el vínculo al original y la localización que este declara.
La aplicación valida forma y pertenencia, pero no acredita automáticamente
la fidelidad de una corrección frente al documento.

La fecha puede quedar ausente. Ante conflicto, el titular puede dejarlo
explícitamente sin resolver o indicar una fecha respaldada por el original,
con procedencia y como corrección suya. Los candidatos y el conflicto del motor
se conservan. No se exige inventar una fecha para confirmar filas válidas y
no se altera la fecha documental de FEAT-009.

Se confirma el conjunto revisado de un documento mediante una acción explícita
«Confirmar datos», con al menos una fila incluida. La interfaz muestra los datos
que se guardarán y advierte que confirmar expresa la revisión del titular,
sin certificar exhaustividad ni validez clínica. El backend vuelve a validar
titular, intento vigente, versión del borrador y datos; errores por campo
mantienen pendiente la revisión. Un negativo no habilita ingreso manual de un
informe desde cero en esta feature.

La confirmación guarda en una operación coherente el contenido revisado, el
documento/intento fuente, las intervenciones del titular y quién/cuándo confirmó.
Hay como máximo un resultado confirmado por documento; dos clics, una respuesta
perdida o dos pestañas no crean duplicados. Consultarlo después devuelve los
mismos datos persistidos y permite volver al original.

El usuario confirmó que un resultado confirmado no se edita, descarta ni
reprocesa en esta primera versión. Estas restricciones se aplican también por
API. Una futura corrección de confirmados requerirá su propio alcance y reglas
de conservación; no se implementa sobrescritura silenciosa.

## 8. Reintentos, concurrencia y recuperación propuestas

Reintentar es siempre una acción explícita. Un intento en curso impide iniciar
otro sobre el mismo documento; recibir otra solicitud informa el intento vigente,
sin duplicar trabajo ni afectar otros documentos del titular.

Reemplazar un borrador pendiente exige advertir que las correcciones actuales
no se trasladarán al resultado nuevo y obtener confirmación explícita. El
borrador anterior permanece conservado y consultable como antecedente hasta
que haya un reemplazo válido. Un fallo, un negativo o una interrupción del nuevo
intento no elimina el borrador revisable anterior. Solo el borrador vigente
puede guardarse, descartarse o confirmarse; cambiarlo invalida operaciones
pendientes de otra pestaña, que deberá recargar sin sobrescribir.

Descartar requiere una acción explícita y conserva el resultado como antecedente,
sin eliminar el documento. Un nuevo intento no reactiva automáticamente un
borrador descartado. No se reintenta por recarga, consulta de estado o recuperación
de sesión. Las salidas tardías de intentos vencidos no pueden publicar sobre uno
posterior ni alterar un resultado confirmado.

Ante respuesta perdida de iniciar, guardar, descartar o confirmar, la interfaz
comunica incertidumbre y consulta el estado persistido antes de ofrecer repetir.
No reenvía escrituras automáticamente. Ante caída/reinicio, un intento abandonado
debe detectarse y resolverse sin quedar indefinidamente en curso; el plan
concretará vencimiento y recuperación verificable, sin borrados destructivos.

Originales, intentos finalizados, borradores guardados y confirmados persisten
al recrear servicios conservando los volúmenes. Si el original deja de estar
disponible después de confirmar, el resultado persistido sigue consultable con
aviso de fuente temporalmente inaccesible; no se inventa una descarga ni se
eliminan datos. No se confirma ni reprocesa mientras no pueda verificarse la fuente.

## 9. Permisos y protección de datos

Todas las operaciones y consultas exigen sesión y titularidad comprobadas en
backend, incluidos inicio, estado, salida revisable, correcciones, descarte,
confirmación, consulta de confirmados y descarga del original. Identificadores
de documento, intento, borrador y filas deben pertenecer al mismo recurso y
titular; no basta con comprobar la cuenta sobre uno de ellos. Un recurso ajeno
se trata como inexistente sin revelar estado ni contenido.

Escrituras requieren CSRF y validación de campos; el cliente no asigna propietario,
motor, configuración, estado técnico o confirmaciones de otra cuenta. Profesión,
visibilidad del perfil, personal y superusuario no conceden acceso ajeno.
Las respuestas privadas impiden caché HTTP y las rutas no contienen datos de salud.

Revalidar sesión, cerrar sesión o cambiar de cuenta retira los datos y formularios
privados. Respuestas tardías no restauran otra selección ni otra cuenta. No se
guardan textos clínicos en almacenamiento web, URL, historial del navegador ni
logs técnicos; los registros de acciones usan identificadores, actor, instante
y resultado, sin copiar contenido médico.

El procesamiento y sus modelos son locales, sin enviar originales, texto,
resultados ni telemetría con contenido a terceros. El extractor recibe solamente
el original autorizado y los recursos necesarios para ese intento, sin referencias
esperadas, credenciales ni acceso general a la base o al almacén documental.
El mecanismo técnico se concretará en el plan sin sustituir el stack aprobado.
Las salidas crudas y temporales reciben protección equivalente a los documentos;
su limpieza técnica no autoriza borrar originales, borradores ni confirmados.

## 10. Presentación y criterios de aceptación propuestos

Se toma como referencia visual el dashboard implementado y las pantallas de
documentos, con interfaz en español y revisión directa en navegador. El detalle
enlaza una revisión con destino navegable propio; el plan concretará su ruta.
Estados, avisos, campos y acciones se pueden usar con teclado y no dependen
solo del color. Se verificará a 360 y 1280 px en el entorno disponible.

| ID | Resultado observable requerido |
|---|---|
| CA-01 | El titular inicia manualmente desde un documento guardado de cualquier categoría, incluido uno anterior a la feature, y consulta su estado desde el documento. Se comprueban laboratorios guardados como Informe u Otro sin modificar su categoría. Cargar, repetir bytes, abrir o recargar no ejecuta extracción. El perfil incompleto no bloquea el recorrido. |
| CA-02 | La alternativa local RapidOCR y la lectura directa de PDF producen, a través de la integración, los resultados esperados de los doce casos de FEAT-010, con las reglas de comparación vigentes: filas, texto literal, ausencias, procedencia, duplicados reales, negativos y conflicto de fecha. Se conserva la salida original, configuración e identidad de cada intento; no se suministran referencias al extractor. |
| CA-03 | Fallo técnico, original no íntegro/inaccesible, salida inválida y tiempo agotado se comunican por separado de los negativos. El máximo propuesto de 30 segundos termina el trabajo de extracción, sin éxito parcial ni pérdida/cambio del original o metadatos. No se truncan páginas/filas silenciosamente. |
| CA-04 | La revisión muestra datos, ausencias, candidatos de fecha y procedencia, con descarga protegida del original. Guarda correcciones explícitas, exclusiones y filas añadidas con ubicación; permite reanudar lo guardado y distingue cada intervención de la salida del motor. Rechaza datos inválidos sin confirmar. |
| CA-05 | El titular puede descartar un borrador o confirmar al menos una fila válida tras revisar el conjunto. Una fecha ausente o conflicto explícito sin resolver no obliga a inventar fecha ni modifica metadatos documentales. Un negativo no crea confirmados vacíos ni habilita un informe manual desde cero. |
| CA-06 | Confirmar conserva de forma coherente contenido, fuente, intento, correcciones, actor e instante; la consulta posterior devuelve lo persistido desde su documento. Solicitudes repetidas/concurrentes no producen más de un confirmado ni incorporan un borrador obsoleto. Confirmados no admiten edición, descarte ni reprocesamiento, incluso mediante API directa. |
| CA-07 | Reintentos son manuales; solo hay un intento en curso por documento. Sustituir un borrador requiere confirmación y un resultado nuevo válido: fallos/negativos no eliminan el anterior. Operaciones de pestañas obsoletas y resultados tardíos se rechazan sin sobrescribir correcciones o confirmados vigentes. |
| CA-08 | La pérdida de respuestas de escritura permite recuperar el resultado por consulta sin reenvío automático. Caídas y reinicios resuelven intentos abandonados; datos guardados y originales persisten al recrear servicios con volúmenes. Un original posteriormente inaccesible se informa sin eliminar el confirmado. |
| CA-09 | Otra cuenta, una solicitud sin sesión y roles del personal no obtienen datos ni ejecutan operaciones ajenas. Se comprueban pertenencia entre recursos, CSRF, campos manipulados y acceso a originales/salidas privadas, sin revelar existencia de recursos ajenos. |
| CA-10 | La ejecución no envía contenido a terceros ni permite al extractor acceder a referencias o recursos ajenos al intento. No se filtran datos en logs, cachés HTTP, URL ni almacenamiento web; sesión incierta, cambio de cuenta y respuestas tardías no exponen datos privados. |
| CA-11 | Detalle, revisión y confirmado son utilizables con teclado, enlaces directos, recarga y Atrás/Adelante, a 360 y 1280 px. Estados de carga, espera, error, incertidumbre, conflicto, descarte y confirmación se distinguen de forma accesible, sin acciones recortadas ni progreso ficticio. |
| CA-12 | Evidencia con datos ficticios cubre integración real, permisos, persistencia, recuperación, concurrencia y regresiones de documentos/acceso. Se registran controles ejecutados y límites, revisión independiente del SDD completo antes de implementar y del código después de verificar, y revisión final del usuario. No se habilitan historial cronológico, cambios de perfil/resumen, colaboración u otras exclusiones. |

Estos criterios describen la entrega futura; no son comprobaciones ejecutadas.
Windows y la matriz real de navegadores/teléfonos conservan su validación diferida
en el roadmap, fuera de los requisitos actuales de cierre y avance.

## 11. Propuestas para revisar y preparación técnica posterior

La aprobación de esta spec comprende adoptar RapidOCR con su lectura directa
de PDF, el presupuesto de 30 segundos y las reglas de corrección, fecha,
confirmación, descarte y sustitución. La adopción se aprueba aquí por decisión
del usuario, separadamente de la recomendación previa de evaluación.

La propuesta inicial limitaba el botón a Examen. La revisión preliminar detectó
que FEAT-009 no permite editar la categoría y repetir los mismos bytes conserva
la inicial; excluiría laboratorios guardados bajo otra categoría. El usuario
resolvió habilitar el inicio desde cualquier categoría, manteniendo el contenido
procesable limitado a laboratorio (sección 12). No se habilita edición de documentos.

Una vez autorizado el plan, deberá concretar contratos, modelos y restricciones,
la relación entre procesamiento y salud personal, control de versiones y
concurrencia, almacenamiento privado de salidas, límites de recursos, temporales,
recuperación y evidencia. También deberá resolver ejecución durante la solicitud
o en segundo plano a partir de la medición disponible, sin asumir colas o servicios
nuevos. Versiones, dependencias y forma de reutilizar el código evaluado deberán
justificarse con documentación oficial compatible antes de implementar.

No se fijan aquí endpoints, tablas, librerías nuevas ni comandos todavía inexistentes.
Las decisiones técnicas necesarias que alteren arquitectura, permisos, integridad
o alcance se consultarán antes de redactar el plan correspondiente.

## 12. Registro de preparación y confirmaciones — 2026-11-09

Tras consultar el estado del proyecto y recibir la propuesta de preparar la
especificación de extracción integrada y revisión del titular, el usuario indica
«comencemos con eso». Se inicia FEAT-012 preparando únicamente `spec.md`.

Durante la preparación el usuario confirma:

- «Con un botón “Extraer datos” en el detalle del documento».
- «Guardar el resultado confirmado y consultarlo desde su documento; dejar la
  vista cronológica del historial para otra feature».
- «Conservarlos sin edición ni reprocesamiento; permitir reintentar fallos y
  reemplazar borradores con confirmación previa».

Después de la revisión preliminar, se consulta la consecuencia de excluir por
categoría documentos que no pueden reclasificarse en FEAT-009. El usuario elige
«Desde cualquier categoría; así también se pueden intentar laboratorios guardados
como Informe u Otro». Se actualiza el alcance y CA-01: la categoría no limita el
inicio ni amplía el contenido extraíble más allá de laboratorio.

Son confirmaciones parciales de producto; no aprueban el documento completo,
la adopción del motor ni etapas posteriores. La feature permanece pendiente
en preparación de especificación, sin implementación iniciada.

## 13. Revisión preliminar y comprobaciones — 2026-11-09

Se delegó a `technical-reviewer` una revisión preliminar de esta spec y de los
cambios de estado en README, índice documental, changelog y roadmap, frente
a `main`/HEAD `23a71ff`. Contrastó constitución, fuentes pertinentes de
FEAT-009–011, informe final y código/pruebas acotados de documentos y extracción.

Resultado: **sin hallazgos confirmados ni bloqueos técnicos demostrados para
presentar el borrador al usuario**. Identificó la consecuencia de limitar el
botón a Examen cuando la categoría no puede editarse. Se explicitó en la
sección 11 y se consultó al usuario, quien confirmó permitir cualquier categoría;
tratamiento en secciones 3, 6, 11 y 12 y CA-01. No es un incumplimiento de una
regla aprobada ni una aceptación de riesgo del revisor.

El seguimiento independiente inspeccionó exclusivamente las secciones afectadas
y sus referencias de estado. Confirmó la observación atendida y el registro fiel,
sin nuevos hallazgos, preguntas indispensables o bloqueos. Mantiene el carácter
preliminar de la revisión y, en ese momento, la aprobación completa pendiente.

La revisión fue de lectura: no modificó archivos ni ejecutó pruebas, builds,
instalaciones, servicios o migraciones. Sus permisos se heredan del principal;
no acredita sandbox independiente de solo lectura. Los controles documentales
son evidencia del principal. No sustituye la futura revisión del SDD completo
ni concede aprobación humana o autorización de implementación.

El principal comprobó cinco documentos UTF-8/LF con salto final y sin espacios
finales, 194 enlaces/anclas locales y doce criterios únicos consecutivos.
La carpeta contiene exclusivamente `spec.md`; `git diff --check` correcto.
El primer comprobador de anclas colapsó guiones y produjo falsos positivos;
corregido el comprobador, todos los enlaces pasaron sin modificar sus destinos.
No se ejecutaron pruebas de aplicación por tratarse de preparación documental.

## 14. Aprobación de la especificación y autorización del plan — 2026-11-09

El usuario indica «Spec.md queda aprobado» y solicita preparar exclusivamente
`plan.md` como hoja de ruta técnica de alto nivel derivada de la especificación,
sin repetir sus reglas. Antes de redactarlo pide consultar cualquier decisión
técnica relevante todavía no definida. Quedan aprobados el documento completo
y sus doce criterios; la feature continúa en preparación SDD.

La autorización no incluye generar `tasks.md`, instalar dependencias, ejecutar
migraciones ni implementar código. La preparación del plan no lo aprueba ni
inicia implementación; la revisión del SDD completo corresponde cuando existan
las tres etapas documentales autorizadas.

## 15. Decisiones técnicas confirmadas antes del plan — 2026-11-09

Antes de redactar `plan.md` se consultaron las decisiones todavía abiertas.
El usuario confirmó:

- Ejecutar durante la solicitud, mostrando espera y consultando después el
  resultado persistido; sin cola ni proceso trabajador en segundo plano.
- Contenedor extractor dedicado, comunicado por un socket local, sin red,
  credenciales ni montaje del almacén documental completo. La aplicación no
  obtiene acceso al motor Docker.
- Una extracción simultánea y presupuesto de 2 CPU/4 GiB; rasterización a
  300 dpi con hasta 40 megapíxeles por página, 512 MiB temporales y 64 MiB de
  salidas. Un exceso produce fallo del intento y conserva el original.

Los límites de rasterización y salidas restringen procesamiento, no almacenamiento:
un archivo válido para FEAT-009 puede excederlos. Estas confirmaciones concretan
solo esas decisiones; no aprueban anticipadamente el plan ni autorizan tareas,
dependencias o código. La nueva integración deberá verificarse con los doce casos;
no hereda como ejecutadas las comprobaciones de la evaluación independiente.

## 16. Aprobación del plan y autorización de tareas — 2026-11-09

El usuario aprueba el plan completo y autoriza preparar únicamente `tasks.md`
desde spec y plan, sin decisiones nuevas ni implementación. Exige tareas pequeñas,
ordenadas y verificables, cada una con resultado observable; si falta una decisión
necesaria, se detiene la preparación para consultarla. Registro de aprobación y
autorización en el plan, sección 5. Las tareas no quedan aprobadas por esta solicitud.

## 17. Aprobación e inicio de implementación — 2026-11-09

El usuario indica «feat012 aprobada, marcala e implementala». Se registra la
aprobación del SDD completo, incluidas las tareas, y la autorización para
implementar y verificar su alcance. La revisión independiente del diseño ya
está registrada sin hallazgos en el plan, sección 6. La autorización no
constituye revisión final ni cierre, ni autoriza publicación o integración.
