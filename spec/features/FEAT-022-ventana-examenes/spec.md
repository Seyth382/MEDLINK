# FEAT-022 — Ventana de Exámenes

Estado: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-23.
Solicitud confirmada por el usuario: 2026-11-23; sección 3.
Aprobación completa: Usuario, 2026-11-23; sección 9.
Revisión final y cierre: Usuario, 2026-11-28. [Registro](tasks.md#10-revisión-final-y-cierre--2026-11-28).

Implementación autorizada el 2026-11-23: [aprobación de tareas](tasks.md#6-aprobación-de-tareas-e-implementación--2026-11-23).

## 1. Problema y objetivo

El acceso «Exámenes» del dashboard y del menú todavía indica «Próximamente».
Documentos reúne todas las categorías y el Historial organiza archivos por
tratamiento, pero no existe una pantalla dedicada a consultar únicamente los
exámenes cargados y reconocer a qué tratamientos están asociados.

La feature propone habilitar esa consulta aprovechando los documentos y las
asociaciones persistentes de FEAT-021, sin duplicar archivos ni relaciones.

## 2. Fuentes y base inspeccionada

- [Misión](../../constitution/mission.md),
  [arquitectura](../../constitution/architecture.md),
  [stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): organización personal,
  privacidad, procedencia, navegación y presentación adaptable.
- [FEAT-009 — Documentos personales](../FEAT-009-documentos-personales/spec.md)
  y [funcionamiento documental](../../../docs/modules/documents.md): categoría
  `examen`, archivos propios guardados, detalle y original privado.
- [FEAT-021 — Historial por tratamientos](../FEAT-021-historial-tratamientos/spec.md),
  su [plan](../FEAT-021-historial-tratamientos/plan.md), sus
  [tareas](../FEAT-021-historial-tratamientos/tasks.md) y el
  [funcionamiento vigente](../../../docs/modules/history.md): un documento puede
  pertenecer a varios tratamientos privados creados por el titular.
- [Modelo documental](../../../src/backend/apps/documents/models.py),
  [consulta documental](../../../src/backend/apps/documents/views.py),
  [consultas de tratamientos](../../../src/backend/apps/health/treatments.py),
  [dashboard](../../../src/frontend/src/features/dashboard/DashboardPage.tsx) y
  [rutas](../../../src/frontend/src/app/App.tsx).
- Solicitud del usuario del 2026-11-23 y captura adjunta del acceso «Exámenes»
  como referencia del estado actual. La captura no se copia al repositorio ni
  se interpreta como instrucciones o aprobación de un diseño futuro.

Base Git inspeccionada: `main`, commit `36703f1`, sin cambios locales previos.
Las fuentes se consultaron por lectura. No se ejecutaron pruebas de producto
ni se consultaron datos personales para preparar este borrador.

## 3. Solicitud confirmada y propuestas para revisión

Confirmado por la solicitud del usuario:

1. Continuar con la ventana de Exámenes.
2. Mostrar en ella solo los exámenes cargados.
3. Permitir saber a qué tratamiento pertenecen.

Para concretar ese alcance se propone considerar «examen cargado» un documento
propio guardado correctamente con categoría `examen`, independientemente del
estado de extracción o confirmación. La pertenencia proviene de las asociaciones
manuales de Historial: puede haber ningún tratamiento, uno o varios.

Estos detalles y los criterios siguientes se presentaron como propuestas y
quedaron aprobados junto con la especificación completa, según la sección 9.
Los encabezados que conservan «propuesto» identifican el contenido presentado
a revisión; las etapas posteriores conservan sus aprobaciones propias.

## 4. Recorrido propuesto

1. El titular abre «Exámenes» desde su tarjeta de Inicio, el menú o un enlace
   directo. No necesita completar el perfil.
2. Ve una lista paginada exclusivamente de sus exámenes guardados. Cada entrada
   presenta título, fecha del documento si existe, estado de procesamiento y
   los nombres de todos sus tratamientos asociados.
3. Si no tiene asociaciones, la entrada indica «Sin tratamiento». Si tiene
   varias, se muestran sin repetir el examen ni contar varias veces el archivo.
4. Puede abrir el detalle documental para consultar sus metadatos y descargar
   el original mediante el recorrido privado existente. Si hay resultados
   confirmados, puede acceder a ellos mediante el recorrido de revisión vigente.
5. Cada tratamiento mostrado enlaza a su detalle en Historial. La organización
   de asociaciones se realiza allí con las acciones existentes.
6. Al volver o recargar, la consulta refleja las asociaciones guardadas y permite
   seguir recorriendo los exámenes. Si no hay ninguno, muestra un estado vacío
   con acceso a Documentos, donde ya existe la carga.

Ejemplo ficticio: «Hemograma de control» aparece una sola vez y muestra
«Control anual» y «Seguimiento de anemia» si está asociado a ambos tratamientos.

## 5. Reglas propuestas

### Selección y presentación de exámenes

- El conjunto incluye únicamente documentos de la cuenta autenticada con estado
  guardado y categoría `examen`. Excluye recetas, informes, otros documentos,
  cargas reservadas o fallidas y documentos recibidos de otras cuentas.
- No limita la consulta a laboratorios ni a resultados confirmados: una imagen
  o un PDF clasificado como examen también aparece aunque no sea procesable.
- Un fallo de extracción no elimina un examen ya guardado de esta lista.
  Guardado, procesamiento y confirmación conservan sus significados actuales.
- Se presenta una entrada por documento y se permite recorrer todos los
  resultados, con paginación de veinte por página y orden de carga descendente,
  con un desempate estable. El recuento corresponde a exámenes únicos.
- La fecha documental ausente se muestra como «Sin fecha del documento»; no se
  sustituye por la fecha de carga ni se inventan valores médicos.
- Un resultado confirmado solo se ofrece como tal cuando existe. La clasificación
  como examen no confirma datos ni acepta informes de terceros.

### Pertenencia a tratamientos

- Se reutilizan las asociaciones persistentes de FEAT-021. No se crean copias
  del original, tratamientos paralelos ni relaciones inferidas automáticamente.
- Se muestran todos los tratamientos propios asociados al examen, con sus
  nombres vigentes y enlaces a sus detalles. Un color, si se utiliza, es un
  apoyo visual y no reemplaza el nombre ni expresa un estado clínico.
- «Sin tratamiento» se muestra únicamente cuando no hay asociaciones propias;
  una consulta incompleta o fallida no se presenta como ausencia de tratamiento.
- Renombrar un tratamiento, asociar un examen o quitar una asociación en
  Historial se refleja al consultar nuevamente Exámenes. Quitar el último
  vínculo cambia la etiqueta a «Sin tratamiento» y conserva el archivo.
- Esta pantalla es de consulta. La creación de tratamientos y administración
  de asociaciones mantiene el recorrido ya implementado en Historial.

### Privacidad, integridad y recuperación

- El backend autoriza y filtra exámenes, recuentos y asociaciones por titular
  antes de devolverlos. Manipular identificadores o parámetros no permite
  consultar otra cuenta. Compartir un documento no expone sus tratamientos.
- Los enlaces reutilizan las comprobaciones de acceso del detalle documental,
  original, resultados y tratamiento. La profesión declarada o un indicador de
  personal no amplían el acceso.
- Consultar Exámenes no cambia documentos, asociaciones, resultados o aceptación
  de aportes, ni inicia un procesamiento nuevo.
- Una indisponibilidad temporal del original no oculta el examen guardado ni
  sus asociaciones. El fallo al abrir o descargar se comunica en ese recorrido.
- Carga, lista vacía, error de consulta y sesión no comprobada tienen estados
  distintos. Un fallo ofrece reintento explícito y no comunica un vacío falso.
- Cambiar de cuenta o perder certeza de sesión retira la información privada;
  las respuestas tardías no restauran datos de una cuenta o ubicación anterior.
  No se persisten nombres ni contenido médico en URL, almacenamiento web o logs.

### Navegación y accesibilidad

- Interfaz en español y coherente con el dashboard implementado. «Exámenes» deja
  de mostrarse como función futura en su tarjeta y entrada del menú al habilitar
  la pantalla. Otros paneles de Inicio, como «Exámenes recientes», conservan su
  alcance actual.
- La pantalla tiene URL propia, soporta recarga y Atrás/Adelante, y conserva la
  página consultada. Las rutas y contratos concretos se definirán en el plan.
- Títulos largos, muchos tratamientos y fechas ausentes son legibles a 360 y
  1280 px, sin desbordamiento horizontal. Los enlaces, paginación, foco y
  reintento son utilizables con teclado.

## 6. Fuera de alcance propuesto

Nuevos flujos de carga o edición documental, filtros de búsqueda o tratamiento,
edición de asociaciones desde Exámenes, borrado de archivos o tratamientos,
clasificación automática, nuevas extracciones, recomendaciones clínicas,
consulta de exámenes ajenos, compartición de tratamientos completos y activación
del panel «Exámenes recientes» con datos o recuentos nuevos en Inicio.

## 7. Criterios de aceptación propuestos

| ID | Criterio verificable |
|---|---|
| CA-01 | El titular abre Exámenes desde Inicio, el menú o enlace directo, sin exigir perfil completo. La tarjeta y el menú dejan de indicar «Próximamente». |
| CA-02 | Una cuenta con documentos de todas las categorías ve exclusivamente los propios guardados como `examen`, incluidos los no procesados, pendientes o con extracción fallida. Cargas reservadas/fallidas y recibidos quedan excluidos. |
| CA-03 | Cada examen muestra título, fecha documental o ausencia explícita y estado de procesamiento real, sin presentarlo como confirmado si no lo está. |
| CA-04 | Un examen sin vínculos muestra «Sin tratamiento»; con uno o varios muestra todos sus tratamientos propios y permite abrirlos. Varias asociaciones no duplican filas ni recuentos. |
| CA-05 | Tras asociar, quitar vínculos o renombrar desde Historial, una nueva consulta refleja lo guardado, incluido quitar el último vínculo. Recargar o cambiar de sesión conserva la organización sin duplicar originales. |
| CA-06 | Se accede al detalle, descarga privada y resultados confirmados disponibles con los recorridos existentes. La caída del almacenamiento no oculta la fila ni las asociaciones; el error de descarga se informa al solicitar el original. |
| CA-07 | Más de veinte exámenes se recorren con orden estable y recuento de documentos únicos. Las páginas contienen solo exámenes y soportan recarga y Atrás/Adelante. Una página inválida o que dejó de existir ofrece recuperación explícita, sin vacío falso. |
| CA-08 | Dos cuentas no pueden leer ni contar exámenes o tratamientos ajenos manipulando identificadores o parámetros. Una cuenta con permiso sobre un documento ajeno no obtiene sus asociaciones mediante esta pantalla o consulta. |
| CA-09 | Sesión incierta, cierre o cambio de cuenta retiran los datos privados; respuestas tardías no restauran datos anteriores. No se guarda contenido médico en almacenamiento persistente del navegador, URL o logs. |
| CA-10 | Se distinguen carga, ningún examen, error y sesión no válida, con reintento cuando corresponde. Un error al obtener asociaciones no se presenta como «Sin tratamiento». |
| CA-11 | La vista funciona a 360/1280 px con teclado, foco, títulos largos y varios tratamientos, sin desbordamiento. Documentos, Historial y sus permisos conservan sus recorridos. |

## 8. Antecedentes de preparación

El borrador de especificación se preparó el 2026-11-23 en la rama
`codex/FEAT-022-ventana-examenes`. En esa etapa no se crearon `plan.md`,
`tasks.md` ni código de la feature. La revisión técnica independiente del diseño
corresponde cuando
existan los tres documentos, antes de solicitar autorización de implementación,
según la [guía de revisión](../../../docs/development/technical-review.md).

La verificación de esta etapa es documental; no acredita una pantalla funcional
ni resultados de pruebas de la aplicación. FEAT-021 y las features anteriores
conservan sus cierres y aprobaciones.

Verificado el 2026-11-23: `git diff --check` sin errores; cinco documentos
en UTF-8/LF con salto final, 353 enlaces locales existentes y once criterios
únicos y consecutivos. En esa etapa, la carpeta de FEAT-022 contenía únicamente
`spec.md`.

## 9. Aprobación de la especificación y autorización del plan — 2026-11-23

Ante la pregunta «¿Apruebas esta especificación para preparar el plan técnico?»,
el usuario respondió «si, prepara el plan». Se registra la aprobación completa
del alcance, las reglas y los once criterios, y la autorización para preparar
el [plan técnico](plan.md). Esta aprobación no aprueba el plan ni autoriza
preparar tareas o implementar.
