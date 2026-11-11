# FEAT-013 — Consulta del historial cronológico

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-11.
Aprobación del documento completo: Usuario, 2026-11-11.
Autorización de implementación: Usuario, 2026-11-11.
Revisión final y cierre aprobados: Usuario, 2026-11-11.
Estado de la feature: Completada; 35/35 tareas.

Las reglas y los doce criterios quedaron aprobados con el documento completo.
Los encabezados que conservan «propuestos» proceden del borrador inicial; no
dejan esas reglas pendientes. La preparación y revisión preliminar se conservan
como antecedentes en secciones 10–11; la aprobación está en sección 12.

## 1. Problema y objetivo

FEAT-009 conserva originales privados y FEAT-012 permite extraer, revisar y
confirmar resultados de laboratorio. Los confirmados ya se guardan con su
procedencia, pero solo se consultan entrando a cada documento. El acceso
«Historial médico» del dashboard sigue indicando «Próximamente».

Esta feature propone reunir esos confirmados en una consulta propia, ordenada
por fecha de emisión y con acceso a sus resultados y documento de origen.
El titular podrá encontrar antecedentes sin recorrer todos sus archivos ni
confundir datos pendientes con resultados que ya confirmó.

Es una primera vista del historial limitada a los resultados de laboratorio
que admite FEAT-012. No representa una historia clínica completa ni certifica
la fidelidad o validez clínica de los datos.

## 2. Fuentes y base existente

- [Misión](../../constitution/mission.md), secciones 4–6 y 8: historial
  cronológico, procedencia y separación entre pendientes y confirmados.
- [Roadmap, fase 3](../../constitution/roadmap.md#fase-3--documentos-e-historial):
  consulta del historial después de almacenamiento, evaluación e integración.
- [Arquitectura](../../constitution/architecture.md), secciones 4 y 6–8:
  salud personal, autorización por recurso y conservación de procedencia.
- [Stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): tecnologías, fechas sin
  hora, pruebas y referencia visual en el dashboard implementado.
- [FEAT-009](../FEAT-009-documentos-personales/spec.md) y
  [documentos personales](../../../docs/modules/documents.md): metadatos,
  listado propio y descarga protegida del original.
- [FEAT-012](../FEAT-012-extraccion-revision-laboratorio/spec.md) y
  [extracción y revisión](../../../docs/modules/processing.md): confirmados
  inmutables por documento, fecha de emisión y consulta con procedencia.
- [Modelo de salud](../../../src/backend/apps/health/models.py),
  [reglas de revisión](../../../src/backend/apps/processing/review.py) y
  [consulta de procesamiento](../../../src/backend/apps/processing/services.py):
  registros existentes y distinción entre fecha revisada y confirmación.
- [Dashboard](../../../src/frontend/src/features/dashboard/DashboardPage.tsx),
  [rutas actuales](../../../src/frontend/src/app/App.tsx) y
  [guía de navegación](../../../docs/development/frontend-navigation.md):
  entrada futura, sesión y navegación por rutas.
- [AGENTS.md](../../../AGENTS.md): etapas, revisiones y aprobaciones.

La base se comprobó por lectura. Esta preparación no acredita ejecución de
servicios ni pruebas nuevas del producto.

## 3. Usuarios y alcance propuestos

El usuario es el titular con sesión válida. No necesita completar el perfil
ni declarar una profesión para consultar su historial.

Se propone incluir en una sola feature:

1. Listado privado de resultados de laboratorio confirmados, con una entrada
   por documento y acceso desde «Historial médico» del dashboard.
2. Orden por fecha de emisión revisada, distinguiendo los confirmados sin
   fecha y los que conservan un conflicto sin resolver.
3. Paginación y apertura de la consulta existente de resultados y procedencia,
   con acceso al detalle documental y su descarga privada.
4. Estados de carga, vacío, error y recuperación de sesión que preserven el
   aislamiento entre cuentas.

Se aprovechan los confirmados de FEAT-012, incluidos los anteriores a esta
feature. No se exige repetir extracción, revisión ni confirmación para que
aparezcan. Consultar el historial no incorpora nuevos datos, ejecuta OCR ni
modifica el contenido confirmado.

Quedan fuera gráficos y comparación de resultados, normalización de analitos
o unidades, interpretación clínica, búsqueda y filtros, ingreso de eventos
manuales, nuevas clases de extracción, edición o eliminación de confirmados,
compartición, aportes ajenos, alimentación del resumen o del perfil y paneles
del personal. La edición de documentos y el visor embebido del original
conservan sus exclusiones vigentes.

## 4. Qué forma una entrada del historial

Una entrada representa el conjunto confirmado de un documento, no una fila
por analito ni un registro por intento de extracción. Se conserva el vínculo
al documento, intento y revisión que originaron la confirmación.

| Situación | Tratamiento propuesto |
|---|---|
| Documento con resultado confirmado | Una entrada consultable, con independencia de su categoría documental. |
| Confirmado con fecha ausente o conflicto sin resolver | Se incluye, identificando su situación de fecha. |
| Documento guardado sin confirmación | Sigue en Documentos; no aparece como antecedente confirmado. |
| Intento en curso, fallido, negativo o borrador pendiente/descartado | No crea entradas en este historial. Conserva su consulta en el documento. |
| Varios intentos o borradores del mismo documento | No multiplican la entrada confirmada. |
| Resultado confirmado con filas excluidas durante la revisión | Solo las filas incluidas cuentan como resultados confirmados; las exclusiones conservan su trazabilidad en la consulta existente. |

La categoría «Examen», «Receta», «Informe» u «Otro» es un metadato del archivo,
no determina la pertenencia al historial. FEAT-012 permite confirmar laboratorio
desde cualquier categoría; esta consulta no reclasifica el documento.

El listado muestra por entrada:

- Título del documento y tipo de antecedente «Laboratorio».
- Fecha de emisión revisada o aviso de ausencia/conflicto; una fecha corregida
  se identifica como intervención del titular.
- Número de resultados incluidos en el conjunto confirmado.
- Instante de confirmación identificado como «Confirmado el», separado de la
  fecha de emisión.
- Acción «Ver resultados» y vínculo al documento de origen.

Los resultados completos y su procedencia se consultan en la pantalla existente
de FEAT-012. El listado no necesita repetir todas las filas ni exponer texto
crudo del OCR, salidas privadas, rutas de almacenamiento o referencias técnicas
que no sirvan a esta consulta.

## 5. Fechas y orden propuestos

La cronología representa la **fecha de emisión revisada** del laboratorio.
No se la presenta como fecha de toma de muestra, consulta o diagnóstico.

| Fecha confirmada | Presentación y orden |
|---|---|
| Extraída con fecha válida | Se usa el valor conservado en el confirmado. |
| Corregida por el titular con fecha válida | Se usa el valor corregido, indicando su procedencia. |
| Ausente | «Fecha de emisión no indicada», dentro de «Sin fecha de emisión definida». |
| Conflicto sin resolver | «Fecha de emisión en conflicto», dentro del mismo grupo sin fecha definida; no se elige un candidato. |

Primero se muestran los registros con fecha, de la emisión más reciente a la
más antigua. Después aparecen los de «Sin fecha de emisión definida». Ante la
misma fecha, y dentro del grupo sin fecha definida, se ordena por instante de
confirmación descendente y después por identificador documental descendente,
para obtener un orden estable cuando los datos no cambian.

La confirmación solo sirve para ese orden secundario y se etiqueta como tal;
no sustituye una fecha médica desconocida. Tampoco se usan como sustitutos la
fecha de carga ni la fecha documental introducida en FEAT-009. Las fechas de
calendario se muestran sin desplazamientos por zona horaria. El instante de
confirmación conserva su naturaleza de fecha y hora técnica.

Una diferencia entre fecha de emisión revisada y metadato documental no altera
ninguno de los dos. Ambos conservan su significado en las consultas existentes.
Una fecha confirmada ausente o conflictiva no puede corregirse desde esta vista:
se mantienen las restricciones de inmutabilidad de FEAT-012.

## 6. Navegación y paginación propuestas

La pantalla «Mi historial» tendrá la ruta `/historial`. Se habilitará la entrada
«Historial médico» en el menú de escritorio y móvil del dashboard, sustituyendo
su aviso «Próximamente». La pantalla permitirá volver al inicio y a Documentos.
Las demás funciones futuras del dashboard conservan su estado.

«Ver resultados» abrirá la consulta existente de FEAT-012 en
`/documentos/:documentId/revision`, con los datos confirmados en modo de lectura.
El vínculo al documento abrirá `/documentos/:documentId`, desde donde se puede
descargar el original con los controles vigentes. No se crea otro formulario
de revisión o confirmación.

Se propone mostrar **20 entradas por página**, con navegación a la anterior y
siguiente cuando corresponda. El orden de sección 5 se aplica al conjunto del
titular antes de dividirlo en páginas; el grupo sin fecha se identifica también
cuando comienza o continúa en una página posterior. Ningún registro se omite
por quedar fuera de la primera página y los recuentos solo incluyen al titular.

La página se representa en la URL (`/historial?page=N`; sin parámetro abre la
primera). Apertura directa, recarga y Atrás/Adelante recuperan la página
solicitada. Al volver desde un resultado o documento mediante Atrás se recupera
esa misma página, sin depender de almacenar datos médicos en el navegador.

Una página inválida o que ya no existe muestra una explicación y una forma de
volver a la primera; no se presenta como un historial vacío ni carga un conjunto
sin límite. Ante nuevas confirmaciones se refleja el estado vigente al volver
a consultar. No se promete una instantánea fija entre solicitudes: el orden es
estable mientras el conjunto no cambie y no se añaden filas repetidas mediante
acumulación de páginas antiguas.

## 7. Privacidad, integridad y disponibilidad

Backend determina el titular a partir de la sesión y limita listado, recuentos,
resultados y documentos a sus recursos. Cambiar identificadores, parámetros o
solicitudes directamente no permite consultar otra cuenta. Profesión, personal
de soporte, administración e indicador de superusuario no conceden acceso ajeno.
Los recursos ajenos e inexistentes mantienen una respuesta indistinguible.

No se introducen visibilidad pública, permisos de compartición ni excepciones
de emergencia. Las respuestas privadas conservan `Cache-Control: no-store` y
la aplicación no guarda su contenido en almacenamiento web ni lo vuelca a logs.

Durante comprobación o incertidumbre de sesión se retira el contenido privado.
Sin sesión se aplica el acceso vigente; un cambio de cuenta o ubicación impide
que una respuesta anterior repueble el historial equivocado. Recargar una página
solo consulta información; no repite confirmaciones ni solicitudes de extracción.

Un fallo temporal de acceso al archivo original no borra ni oculta el confirmado
persistido: el listado y sus resultados siguen consultables si la base está
disponible. La consulta del resultado y la descarga informan la indisponibilidad
cuando se comprueba, conservando metadatos y procedencia y permitiendo un nuevo
intento explícito. No se promete que un archivo esté disponible por figurar en
el listado ni se ofrece una ruta pública alternativa.

La carga, extracción, corrección, descarte y confirmación mantienen sus reglas
y permisos. Este alcance añade consulta y navegación, sin sobrescribir originales,
borradores ni confirmados y sin volver a atribuir al motor cambios del titular.

## 8. Presentación y estados

La interfaz estará en español y tomará como referencia visual el dashboard y
las pantallas documentales actuales. Mostrará el alcance inicial de laboratorio
confirmado para evitar que la ausencia de entradas se interprete como ausencia
de antecedentes de salud.

| Estado | Respuesta observable |
|---|---|
| Consultando | Indicador de carga; no presenta contenido de otra página como si fuera el solicitado. |
| Sin confirmados propios | Explica que todavía no hay resultados confirmados y ofrece ir a Documentos para cargar o revisar uno. |
| Con confirmados | Entradas, grupos de fecha y navegación según disponibilidad real de páginas. |
| Fallo de consulta | Mensaje de error con reintento explícito; no comunica historial vacío ni éxito. |
| Sesión no válida o incierta | Retirada de contenido y recuperación mediante el flujo vigente. |
| Resultado consultable con fuente inaccesible | Conserva el confirmado y comunica el fallo de acceso al original sin inventar una descarga exitosa. |

Enlaces, paginación y avisos serán utilizables con teclado y tendrán nombres
accesibles. Fecha, estado e intervención del titular no dependerán solo del
color. Los textos y títulos se adaptarán a 360 y 1280 píxeles sin desbordamiento
horizontal ni recortes que impidan identificar la entrada.

## 9. Criterios de aceptación propuestos

| ID | Criterio verificable |
|---|---|
| CA-01 | El titular accede a `/historial` desde «Historial médico» del dashboard en escritorio y móvil y mediante enlace directo; puede volver al inicio y a Documentos sin completar el perfil. |
| CA-02 | El listado contiene una sola entrada por documento con laboratorio confirmado, incluidos confirmados previos y cualquier categoría documental. No incluye documentos sin confirmación, borradores pendientes/descartados, intentos fallidos ni negativos. |
| CA-03 | Cada entrada permite identificar documento, tipo Laboratorio, fecha o situación sin fecha, intervención en la fecha, cantidad de filas incluidas e instante de confirmación. No cuenta filas excluidas ni muestra contenido crudo del extractor. |
| CA-04 | El orden usa la fecha de emisión revisada descendente y los desempates de sección 5. Un caso corregido usa su fecha confirmada; ausencias y conflictos aparecen identificados después de los fechados, sin sustituirlos por metadatos, carga o confirmación. |
| CA-05 | Con más de veinte confirmados se puede recorrer la totalidad en páginas de veinte, sin omisiones ni duplicados para un conjunto que no cambia, incluidos empates de fecha y registros sin fecha en límites de página. URL, recarga y Atrás/Adelante recuperan la página; parámetros inválidos ofrecen recuperación sin fingir vacío. |
| CA-06 | «Ver resultados» abre los datos confirmados de FEAT-012 con procedencia, correcciones y exclusiones identificadas; el vínculo documental permite consultar los metadatos y descargar los mismos bytes del original autorizado. |
| CA-07 | Dos cuentas no pueden consultar ni contar confirmados ajenos mediante listas, páginas, resultados o descargas. La comprobación incluye identificadores manipulados y cuentas con indicadores de personal/superusuario sin privilegios clínicos implícitos. |
| CA-08 | Sin sesión, ante sesión incierta o al cambiar de cuenta se retira el contenido privado; respuestas tardías no repueblan otra cuenta o página. Las respuestas privadas son `no-store` y el contenido no se persiste en almacenamiento web ni logs. |
| CA-09 | Un historial vacío, una página no válida y un fallo de infraestructura tienen mensajes diferenciados. El reintento de consulta no ejecuta extracción, confirmación ni otras escrituras del historial. |
| CA-10 | Un original temporalmente inaccesible no elimina ni oculta el confirmado del listado o de su consulta; se conserva la procedencia, el fallo se comunica al comprobar el acceso y no se presenta una descarga como exitosa. |
| CA-11 | Los resultados, fuentes y metadatos persistidos antes y después del recorrido permanecen iguales. Se mantienen las restricciones sobre confirmados y el acceso desde Documentos; nuevas confirmaciones se reflejan al consultar nuevamente el historial. |
| CA-12 | El recorrido es operable con teclado y adaptable a 360/1280 px. La implementación futura cuenta con controles, pruebas de aislamiento/orden/paginación, evidencia integrada con datos ficticios, documentación, revisión técnica independiente y revisión final del usuario. |

La estrategia técnica, los contratos y el desglose ejecutable se concretarán
en plan y tareas después de aprobar esta especificación. No se heredan cifras
de pruebas de FEAT-012 como evidencia de una vista aún no implementada.

## 10. Estado de preparación y revisión

El 2026-11-11 el usuario solicita empezar después de conversar el alcance de
una sola feature de consulta del historial. Se autoriza preparar `spec.md`.
Se registran el problema, las reglas propuestas y doce criterios sin marcar
aprobaciones del alcance detallado ni iniciar implementación.

Quedan para revisión humana especialmente la unidad de entrada por documento,
el contenido resumido, el tratamiento de fechas y la paginación inicial sin
búsqueda ni filtros. Son propuestas explícitas del borrador, no decisiones
confirmadas por el hecho de redactarlo. Las reglas previas aprobadas conservan
sus fuentes en sección 2.

La revisión del SDD completo corresponde cuando existan spec, plan y tareas,
antes de pedir autorización para implementar. Una eventual revisión preliminar
de este borrador no sustituye esa revisión ni la aprobación del usuario.

## 11. Revisión preliminar y comprobaciones — 2026-11-11

Se delegó la revisión preliminar seleccionando el agente configurado
`technical-reviewer`. Contrastó este borrador y sus registros con constitución,
FEAT-012, documentación modular, modelos, reglas de revisión, consultas,
navegación y pruebas seleccionadas de la base existente. Comparación documental
frente a `5f74990`, conservando los cambios previos del roadmap.

Resultado: **sin hallazgos confirmados, bloqueos técnicos demostrables ni
decisiones adicionales indispensables para presentar el borrador al usuario**.
La revisión encontró compatibles la unidad por documento, los cuatro estados
de fecha, el orden/paginación para un conjunto estable, la consulta existente
con fuente inaccesible y los controles de privacidad propuestos. No hay
hallazgos que requieran correcciones o seguimiento en este alcance.

El revisor solo inspeccionó archivos y pruebas; no ejecutó controles, modificó
archivos ni usó conectores. Sus permisos y sandbox son heredados: no se acredita
un aislamiento independiente de solo lectura. La revisión no evalúa el plan,
las tareas o una implementación todavía inexistentes y no aprueba la spec.

Comprobaciones documentales del principal: cinco documentos en UTF-8 con LF y
salto final, 209 enlaces locales y 46 anclas válidos, CA-01–CA-12 únicos y
ordenados y carpeta de FEAT-013 con únicamente `spec.md`. `git diff --check`
correcto. No se ejecutaron pruebas de aplicación, builds ni servicios por este
cambio documental. La implementación y la aprobación completa siguen pendientes.

## 12. Aprobación de la especificación y autorización de plan — 2026-11-11

El usuario indica «Spec.md queda aprobado» y solicita preparar únicamente
`plan.md`, como hoja de ruta técnica de alto nivel, respetando la constitución
y AGENTS.md, sin redundancia con esta especificación y consultando previamente
cualquier decisión técnica relevante todavía no definida.

Se registra la aprobación completa de la especificación, incluidas sus reglas
y los doce criterios. La autorización permite preparar el plan, no lo aprueba
anticipadamente ni permite generar `tasks.md` o implementar código.

## 13. Decisión técnica confirmada antes del plan — 2026-11-11

Se consultó cómo obtener los campos necesarios para el listado: calcular orden
y resumen desde los confirmados existentes en PostgreSQL o guardar campos
precalculados que requieran migración y coherencia adicional al confirmar.
El usuario eligió «Consultar los datos existentes (recomendado para esta versión)».

El plan se basará en esa lectura directa, sin duplicar datos ni migrar registros.
Esta confirmación no modifica el contenido clínico, las fechas o la inmutabilidad
aprobados, ni constituye aprobación del plan completo. No se identificaron otras
decisiones técnicas relevantes que requieran consulta antes de redactarlo.

## 14. Aprobación del plan y autorización de tareas — 2026-11-11

El usuario indica «Plan.md queda aprobado» y solicita crear exclusivamente
`tasks.md` desde esta especificación y el plan aprobados. Pide tareas pequeñas,
ordenadas y verificables, cada una con resultado observable, sin decisiones
nuevas; si faltara una decisión necesaria, se detendría el desglose para consultarla.

Se registra la aprobación del plan completo y la autorización para preparar
las tareas. No se aprueba el desglose anticipadamente ni se autoriza implementar
código. Preparadas [35 tareas](tasks.md) en borrador, desde las dos fuentes,
sin decisiones adicionales ni implementación iniciada.

## 15. Aprobación de tareas e implementación — 2026-11-11

El usuario indica «feat013 aprobada, marcala e implementala». Se registra la
aprobación de las tareas y la autorización para implementar el SDD completo,
cuya revisión independiente previa no encontró hallazgos. Se inicia el trabajo
en `codex/FEAT-013-historial-cronologico`, conservando los cambios documentales
existentes. La autorización no implica aprobación final ni cierre de la feature.

## 16. Revisión final y cierre — 2026-11-11

El usuario solicita dejar completa la fase de historial por ahora, con posibilidad
de solicitar ajustes posteriores. Se registra la aprobación final y el cierre de
FEAT-013, con 35/35 tareas y la fase 3 — Documentos e historial — completada
en su alcance vigente. Verificación, revisión técnica y resultado final en
[tasks.md](tasks.md#14-revisión-final-y-cierre--2026-11-11). Los posibles ajustes
futuros se definirán cuando se soliciten; no hay cambios adicionales encargados.
