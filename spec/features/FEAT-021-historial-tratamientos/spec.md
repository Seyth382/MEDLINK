# FEAT-021 — Organización del historial por tratamientos

Estado: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-23.
Decisiones parciales confirmadas por el usuario: 2026-11-23; sección 3.
Aprobación completa: Usuario, 2026-11-23, sección 9.
Implementación autorizada el 2026-11-23. [Registro de aprobación](tasks.md#5-aprobación-de-tareas-y-autorización-de-implementación--2026-11-23).
Revisión final del usuario y cierre el 2026-11-23. [Registro](tasks.md#11-revisión-final-y-cierre--2026-11-23).

## 1. Problema y objetivo

El titular quiere encontrar sus documentos según el tratamiento al que se
relacionan. La pantalla actual presenta una cronología de laboratorios
confirmados e informes aceptados; su presentación le resulta similar al listado
de Documentos y no permite organizar antecedentes por tratamiento.

La solicitud es entrar a Historial, encontrar secciones de distintos tratamientos
y abrir una para consultar los exámenes relacionados. Esta organización será
personal y persistente, conservando originales, resultados y procedencia.

## 2. Fuentes y base inspeccionada

- [Misión](../../constitution/mission.md): organización personal, control del
  titular y distinción entre guardado, procesamiento y aceptación.
- [Arquitectura](../../constitution/architecture.md) y
  [convenciones](../../constitution/conventions.md): responsabilidad del backend,
  privacidad, persistencia, rutas y recuperación de errores.
- [FEAT-009](../FEAT-009-documentos-personales/spec.md) y
  [Documentos](../../../docs/modules/documents.md): originales propios guardados,
  categorías documentales y descarga privada.
- [FEAT-013](../FEAT-013-historial-cronologico/spec.md), su
  [plan](../FEAT-013-historial-cronologico/plan.md) y
  [tareas](../FEAT-013-historial-cronologico/tasks.md): cronología cerrada en su
  alcance aprobado; [funcionamiento vigente](../../../docs/modules/history.md).
- [FEAT-018](../FEAT-018-aportes-informes/spec.md): aportes que solo ingresan al
  historial aceptado después de la decisión del titular.
- [Consulta actual](../../../src/backend/apps/health/history.py),
  [proyección de informes](../../../src/backend/apps/reports/history.py),
  [modelo documental](../../../src/backend/apps/documents/models.py) y
  [pantalla](../../../src/frontend/src/features/history/HistoryPage.tsx).
- Solicitud del usuario del 2026-11-23 y captura adjunta como referencia de la
  pantalla actual. La imagen no se copia al repositorio ni se usa como fixture.

La base se revisó por lectura; no se ejecutaron servicios ni pruebas de producto.
Actualmente no existe una relación persistente entre tratamientos y documentos.
La categoría documental vigente —examen, receta, informe u otro— describe el tipo
de archivo; la agrupación solicitada describe su relación con un tratamiento.

## 3. Solicitud y decisiones confirmadas

Confirmado por la solicitud del usuario:

1. Historial debe organizar los documentos por tratamiento.
2. Su entrada debe presentar secciones de distintos tratamientos.
3. Abrir un tratamiento debe mostrar los exámenes relacionados con él.

El usuario respondió las tres consultas el 2026-11-23:

| Decisión | Definición confirmada | Confirmación |
|---|---|---|
| Origen de los tratamientos | El titular los crea y les asigna un nombre libre, por ejemplo «Control de diabetes» o «Lesión de rodilla». | «Sí, quiero crear y nombrar mis tratamientos». |
| Relación documental | Un documento puede estar en varios tratamientos. La propuesta conserva una sola fuente documental. | «Sí, puede estar en varios tratamientos». |
| Contenido de cada tratamiento | Todos los documentos relacionados, mostrando su estado, aunque no tengan resultados confirmados. | «Todos mis documentos relacionados, mostrando su estado». |

Estas fueron confirmaciones parciales, previas a la aprobación completa
registrada en la sección 9. El alcance incluye el acceso a resultados confirmados
e informes aceptados cuando existan.

Esto amplía el contenido de la vista organizada respecto de FEAT-013: ahora
incluye documentos guardados sin confirmar. Esos archivos se identifican como
documentos con su estado y no se convierten en antecedentes aceptados. La
cronología de confirmados/aceptados conserva esa distinción y su consulta.

## 4. Recorrido propuesto

1. El titular entra a «Mi historial» y ve sus tratamientos, con nombre y cantidad
   de documentos relacionados. Puede crear uno sin tener documentos todavía.
2. Abre un tratamiento y consulta sus documentos; desde allí puede seleccionar
   documentos propios ya guardados para asociarlos.
3. Cada documento permite abrir el detalle y descargar el original mediante los
   accesos privados existentes. Cuando corresponda, permite consultar resultados
   confirmados y los informes aceptados relacionados, conservando su autoría.
4. Puede cambiar el nombre de un tratamiento y quitar asociaciones documentales.
   Quitar una asociación conserva el documento y su información de origen.
5. Una sección «Sin tratamiento» permite localizar los documentos que todavía
   no tengan asociaciones y organizarlos. Los existentes comienzan allí.
6. Puede volver a la vista de tratamientos y acceder a la cronología completa
   de antecedentes confirmados/aceptados que ya ofrece el producto.

Ejemplo ficticio: «Lesión de rodilla» reúne una radiografía, una receta y un
informe. El grupo permite encontrarlos juntos y consultar cada fuente.

## 5. Reglas propuestas

### Organización y alcance

- Los tratamientos son agrupaciones personales, sin inferir diagnósticos,
  recomendar terapias ni acreditar información clínica.
- La asignación es manual y explícita por el titular. La aplicación no deduce
  relaciones a partir del texto médico, del nombre del archivo o de la extracción.
- El nombre es obligatorio, de 1 a 100 caracteres tras quitar espacios exteriores.
  Se propone rechazar nombres repetidos en la misma cuenta sin distinguir
  mayúsculas; el plan precisará la comparación sin alterar esta regla.
- Crear, renombrar, asociar y quitar asociaciones se guarda por cuenta y se
  conserva al recargar o iniciar sesión nuevamente.
- Asociar de nuevo el mismo documento al mismo tratamiento no crea duplicados.
  La cantidad visible cuenta documentos distintos, sin sumar resultados o
  informes como si fueran archivos adicionales.
- Asociar un documento no cambia su categoría documental, título, fechas,
  original, resultados, autoría ni aceptación. Tampoco vuelve a extraer datos.
- Se propone ordenar los tratamientos por nombre y los documentos por fecha
  documental descendente, con los que no tienen fecha al final. Los desempates
  serán estables. La fecha documental se identifica como tal; la fecha clínica
  revisada de un resultado conserva su significado en la cronología existente.
- La selección y los listados deben permitir recorrer todos los elementos,
  también cuando excedan una página. El plan concretará la paginación.

### Integridad y privacidad

- Solo el titular administra sus tratamientos y asocia documentos propios
  guardados. Las cargas reservadas o fallidas no se presentan como disponibles.
- Todas las lecturas, cantidades y modificaciones se autorizan en el backend.
  Manipular identificadores no permite consultar ni relacionar recursos ajenos.
- Los tratamientos son privados. Compartir un documento conserva su alcance
  actual y no permite conocer el tratamiento, sus otros archivos ni su nombre.
- Los documentos recibidos de otras cuentas quedan fuera de esta organización
  inicial. Las profesiones y los indicadores de personal no dan acceso adicional.
- Un original guardado sin resultados confirmados se identifica como documento;
  no se presenta como antecedente confirmado. Un borrador o informe pendiente
  no ingresa al historial aceptado por organizar el documento de origen.
- Los confirmados y los informes aceptados mantienen su consulta y procedencia.
  Una caída del almacenamiento no borra la organización ni oculta antecedentes
  persistidos; un fallo al descargar se informa donde se comprueba.
- Un fallo de guardado no comunica éxito. Ante una respuesta incierta se consulta
  el estado antes de repetir; los cambios simultáneos no se sobrescriben en
  silencio. El plan definirá cómo detectar y recuperar esos conflictos.
- Al cambiar de cuenta o perder certeza de sesión se retira la información;
  respuestas tardías no restauran tratamientos o selecciones de otra cuenta.
  Los nombres y contenidos médicos no se guardan en URL, almacenamiento web o logs.

### Presentación

- Interfaz en español, con tratamientos identificables y acciones accesibles.
- Estados diferenciados para carga, ningún tratamiento, tratamiento sin
  documentos, ningún documento sin organizar, fallo y sesión no válida.
- Un error de consulta no se presenta como una lista vacía. Se ofrece reintento
  explícito y se conserva acceso a Inicio y Documentos.
- El recorrido permite enlaces directos, recarga y Atrás/Adelante. Las rutas
  concretas y la composición visual se definirán en el plan.
- Teclado, foco y textos largos deben funcionar a 360 y 1280 px sin
  desbordamiento horizontal. La captura recibida muestra el estado actual;
  no define el diseño futuro ni contiene instrucciones que amplíen el alcance.

## 6. Fuera de alcance propuesto

Interpretación clínica, agrupación automática, recomendaciones de tratamiento,
estados clínicos de tratamientos, agenda, carpetas anidadas, compartición de
tratamientos completos, modificaciones a permisos de aportes, edición o borrado
de originales y confirmados, nuevos motores de extracción y paneles de personal.

El alcance aprobado permite quitar documentos de un grupo. La eliminación de
tratamientos queda fuera de esta feature.

## 7. Criterios de aceptación propuestos

| ID | Criterio verificable |
|---|---|
| CA-01 | El titular entra a Historial desde el dashboard o enlace directo y encuentra sus tratamientos, con nombre y cantidad de documentos, además de «Sin tratamiento». No exige completar el perfil. |
| CA-02 | Puede crear y renombrar tratamientos con validación de nombres; los cambios persisten entre recargas y sesiones. Un fallo o conflicto no comunica éxito ni sobrescribe silenciosamente. |
| CA-03 | Abrir un tratamiento muestra solo documentos relacionados con él y permite recorrer la totalidad, incluidos nombres largos, fechas ausentes y varios documentos con la misma fecha. |
| CA-04 | El titular puede asociar documentos propios guardados y quitar asociaciones. Repetir una asociación no duplica archivos ni cantidades; un documento puede pertenecer a varios tratamientos sin duplicar el original. |
| CA-05 | Los documentos existentes sin asociación aparecen en «Sin tratamiento». Al asociar o quitar su última asociación cambia su pertenencia a esa sección sin perder el original. |
| CA-06 | Desde un documento del tratamiento se accede a su detalle, descarga y resultados o informes aceptados disponibles. Se distinguen estados y autoría; organizar no confirma resultados ni acepta propuestas. |
| CA-07 | La cronología vigente de confirmados/aceptados sigue siendo accesible. Sus fuentes, contenido, fechas revisadas y reglas de aceptación se conservan. |
| CA-08 | Dos cuentas no pueden consultar, contar, renombrar o asociar recursos ajenos manipulando identificadores. Compartir un documento no expone su tratamiento ni otros documentos del grupo. |
| CA-09 | Sesión incierta, cierre o cambio de cuenta retiran la información privada; respuestas tardías no restauran datos o selecciones ajenos. No se persiste contenido médico en navegador o logs. |
| CA-10 | Vacíos, fallos de consulta, guardado incierto y original inaccesible tienen respuestas diferenciadas y recuperación explícita; no pierden datos ni muestran éxito o vacío falsos. |
| CA-11 | Navegación, teclado, foco, recarga y Atrás/Adelante funcionan a 360/1280 px. La futura implementación aporta evidencia ficticia de persistencia, autorización, integridad y regresión de la cronología vigente. |

Los once criterios quedaron aprobados junto con la especificación completa.

## 8. Antecedentes de preparación

El 2026-11-23 se preparó `spec.md` a solicitud del usuario y se incorporaron las
tres decisiones de la sección 3. Los encabezados que conservan la palabra
«propuesto» identifican el contenido que se presentó a revisión. FEAT-013,
FEAT-019 y FEAT-020 conservan sus cierres.

## 9. Aprobación de la especificación y autorización del plan — 2026-11-23

Ante la solicitud de aprobar la especificación para preparar el plan técnico,
el usuario respondió «si, prepara el plan». Se registra la aprobación completa
de las reglas, el alcance y los once criterios. Se autorizó preparar el plan.
La aprobación posterior del plan consta en su [sección 6](plan.md#6-aprobación-del-plan-y-autorización-de-tareas--2026-11-23).

## 10. Ampliación de presentación y color — 2026-11-23

El usuario solicita que «Mi historial» se vea como un dashboard, con cada
tratamiento en un cuadrado seleccionable, y que pueda elegir un color por
tarjeta. La cuadrícula es un ajuste de presentación de la consulta aprobada.
Al revisar la propuesta, el usuario respondió «me gusta, solo que me
gustaria que el usuario pueda elegir el color de cada cuadrado seleccionable».
Se confirma el alcance de esta ampliación y su paso a plan técnico el
2026-11-23. Cada titular elige explícitamente el color de cada tratamiento.
Elegir un color solo afecta a la tarjeta de ese tratamiento.

Cada tarjeta muestra el nombre del tratamiento y el número de documentos.
La superficie completa abre el tratamiento con ratón, toque o teclado.
Las acciones de crear tratamiento, «Sin tratamiento» y «Cronología» mantienen
sus accesos en el índice.

### Personalización por tratamiento

- El titular puede elegir un color al crear un tratamiento y cambiarlo desde
  su detalle con «Cambiar color». La paleta usa colores claros con
  nombre visible: azul, verde, amarillo, coral y violeta, más un color neutro
  que se puede restablecer y que reciben los tratamientos existentes.
- La tarjeta muestra el color guardado para ese tratamiento. Una vista previa
  en el editor permite elegir antes de confirmar. Cancelar descarta la elección.
- El color se guarda con el tratamiento y se conserva al recargar o iniciar
  sesión en otro dispositivo. Dos tratamientos pueden tener el mismo color.
- El color ayuda a distinguir tarjetas y no expresa un estado de salud.
  Nombre, recuento, selección y foco siguen siendo legibles y utilizables con
  teclado. Los colores de la paleta conservan contraste para el texto y el foco.
- Guardar y modificar el color requiere el permiso del titular. El color
  mantiene la misma privacidad del tratamiento. Una respuesta incierta
  requiere consultar el estado guardado antes de repetir, y un cambio
  concurrente no se sobrescribe sin confirmación.

### Criterios del color

| ID | Criterio |
|---|---|
| CA-C01 | Un tratamiento existente utiliza el color neutro. Al crear o editar se puede elegir un color de la paleta y restablecer el neutro. |
| CA-C02 | La tarjeta refleja el color confirmado tras recarga y en otra sesión. Cambiar el color de un tratamiento conserva los demás tratamientos, vínculos y recuentos. Cancelar conserva el valor anterior. |
| CA-C03 | La selección tiene nombre visible, foco identificable y soporte de teclado. El nombre y la cantidad de documentos siguen siendo legibles a 360 y 1280 px con toda la paleta. |
| CA-C04 | Otra cuenta no puede leer o cambiar el color de un tratamiento ajeno. Los valores fuera de la paleta se rechazan y un guardado fallido, incierto o concurrente conserva la recuperación prevista para los tratamientos. |

El [plan técnico de personalización](plan.md#8-plan-de-color-por-tratamiento--2026-11-23)
desarrolla esta ampliación y quedó aprobado el 2026-11-23. Las
[tareas de color](tasks.md#9-tareas-de-color-por-tratamiento--2026-11-23)
quedaron aprobadas el 2026-11-23, con implementación y verificación autorizadas.

## 11. Selector compacto con guardado al elegir — 2026-11-23

En la revisión de FEAT-021, el usuario pidió sustituir los controles para
elegir y cambiar color por un círculo del color actual, abrir la paleta al
activarlo y guardar al seleccionar un nuevo color. Este ajuste sustituye el
editor con vista previa y confirmación descrito en la sección 10.

- El círculo lleva un ícono de paleta de pintor en el color actual. Abre
  las otras cinco opciones, con nombres y controles de teclado. Cerrar
  sin elegir conserva el color actual.
- En el detalle, cada activación explícita de una opción guarda el color.
  El círculo y la tarjeta reflejan el estado confirmado. Si el resultado
  es incierto o hay un conflicto, se consulta antes de permitir otro cambio.
- En el alta, elegir cambia el círculo de inmediato. «Crear tratamiento»
  guarda el nombre y el color juntos.

[Plan del ajuste](plan.md#9-selector-compacto-con-guardado-al-elegir--2026-11-23).
