# FEAT-021 — Plan técnico de historial por tratamientos

Estado: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-23.
Base: [especificación aprobada el 2026-11-23](spec.md).
Aprobación completa: Usuario, 2026-11-23, sección 6.
Implementación autorizada el 2026-11-23. [Registro de aprobación](tasks.md#5-aprobación-de-tareas-y-autorización-de-implementación--2026-11-23).
Revisión final del usuario y cierre el 2026-11-23. [Registro](tasks.md#11-revisión-final-y-cierre--2026-11-23).

## 1. Enfoque

Salud personal administrará los tratamientos y sus asociaciones. Cada
asociación apuntará a un documento existente. Los módulos de Documentos,
Procesamiento e Informes seguirán siendo las fuentes de los originales, los
estados de extracción, los resultados confirmados y los informes aceptados.

Se mantienen las versiones fijadas en el proyecto. El backend usa Python
3.13.18, uv 0.13.6, Django 5.2.18, DRF 3.18.3 y PostgreSQL 17.11. El frontend
usa React 19.3.1, React Router 8.5.1, Node 24.22.1 y pnpm 12.15.0. La
implementación y los controles usan los lockfiles y Compose existentes.

## 2. Persistencia y control de cambios

Añadir en Salud un tratamiento con UUID, titular, nombre visible, clave de
comparación y versión inicial 1. El servicio recorta los espacios exteriores,
valida el límite aprobado y conserva mayúsculas y acentos en el nombre
visible. Para la clave aplica normalización Unicode NFC y `casefold()`,
normaliza de nuevo y guarda la clave con colación `C` en PostgreSQL. Así se
reconocen variaciones de mayúsculas o de representación Unicode y se distinguen
nombres con acentos diferentes. PostgreSQL garantiza la unicidad de la clave por
titular. [Normalización Unicode en Python 3.13](https://docs.python.org/3.13/library/unicodedata.html#unicodedata.normalize)
y [restricciones de Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/constraints/#uniqueconstraint).

Añadir una tabla de asociaciones con referencias protegidas al tratamiento y
al documento. Declarar unicidad del par e índice de acceso por documento.
La migración crea ambas tablas vacías. «Sin tratamiento» se obtiene consultando
los documentos guardados del titular que carecen de asociaciones a sus
tratamientos. Los documentos existentes aparecen allí al aplicar la migración.

Los comandos validan titularidad en el servicio. Cada escritura usa una
transacción breve que bloquea la cuenta y comprueba que siga activa mediante
las funciones existentes de [Cuentas](../../../src/backend/apps/accounts/services.py).
Un nombre ya usado en la cuenta produce un error de validación de nombre.
Para asociar o quitar, el servicio resuelve el tratamiento propio y el
documento propio guardado antes de modificar el vínculo. El documento
guardado conserva su titular y estado en el flujo vigente.
[Guardado de documentos](../../../src/backend/apps/documents/services.py)
y [bloqueos de filas de Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update).

Renombrar y fijar pertenencia reciben la versión del tratamiento observada
por el titular. Una versión desactualizada produce `409 version_conflict`.
Un cambio real de nombre o pertenencia incrementa la versión bajo el mismo
bloqueo. Repetir el estado vigente con la versión actual devuelve el estado
guardado sin incrementar la versión ni crear otra fila. Quitar una asociación
borra únicamente ese vínculo.

Al crear, el cliente envía un UUID de operación. El tratamiento conserva la
clave única de creación por cuenta y la huella del nombre enviado. Un reenvío
explícito con la misma clave y el mismo nombre devuelve el tratamiento vigente.
La misma clave con otro nombre produce conflicto. El identificador del
tratamiento lo asigna el servidor. La recuperación busca por clave dentro de
la misma cuenta. Si todavía no encuentra el tratamiento, un reintento
explícito conserva el UUID original para cubrir una confirmación tardía.
[Transacciones de Django 5.2](https://docs.djangoproject.com/en/5.2/topics/db/transactions/).

## 3. Consultas y API privada

Agregar rutas bajo `/api/history/` y mantener el GET de la cronología en la
raíz de esa API. Reutilizar `AccessView`, sesión, protección CSRF para
comandos, respuestas JSON y `Cache-Control: no-store`. Validar tipos y campos
permitidos. Resolver recursos por titular antes de calcular estados o
cantidades. Identificadores ajenos, inexistentes o inválidos tienen la misma
respuesta de recurso no disponible.

| Ruta relativa a `/api/history/` | Uso |
|---|---|
| `treatments/` | GET lista tratamientos con conteo por grupo y el total de «Sin tratamiento». POST crea con `name` y `operation_id`. |
| `treatments/creation/<operation_id>/` | GET recupera el tratamiento vigente de esa creación. |
| `treatments/<id>/` | GET consulta nombre, versión y documentos relacionados. POST renombra con `name` y `version`. |
| `treatments/<id>/candidates/` | GET lista documentos propios guardados que aún se pueden agregar a ese tratamiento. |
| `treatments/<id>/documents/<document_id>/` | GET recupera versión y pertenencia, aun cuando el citado vínculo esté ausente. POST fija el estado deseado con `included` booleano y `version`. |
| `unassigned/` | GET lista documentos propios guardados sin asociación. |
| `documents/<document_id>/accepted-reports/` | GET lista resúmenes de informes aceptados del documento propio guardado, con título, autoría, fecha y acceso al detalle vigente de Informes. |

Las lecturas que listan recursos usan páginas fijas de veinte y conservan
el formato de paginación existente. Conjuntos estables se ordenan antes de
paginar. Tratamientos por la clave de nombre e ID. Documentos por fecha
documental descendente con nulos al final, luego fecha de carga e ID
descendentes. Informes aceptados por fecha de aceptación e ID descendentes.
La primera página vacía se distingue de una página inexistente. Se filtran
en SQL los vínculos y las exclusiones mediante subconsultas de existencia.
Los recuentos se calculan sobre documentos propios guardados y distintos.
La versión y la pertenencia devueltas para un documento se leen en una sola
consulta. En el detalle, la versión debe corresponder al mismo estado de
organización que el recuento y la página de documentos.
Las respuestas privadas omiten claves de almacenamiento, campos internos y
contenido médico innecesario para las listas. El registro técnico usa códigos
de fallo y evita incluir nombres o cuerpos de peticiones. [Subconsultas de
Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/expressions/#exists-subqueries)
y [orden en PostgreSQL 17](https://www.postgresql.org/docs/17/queries-order.html).

La proyección documental devuelve ID, título, categoría y fecha, además de un
resumen de procesamiento y la cantidad de informes aceptados. El estado
principal prioriza el laboratorio confirmado, luego un intento en curso,
el borrador actual y, por último, el resultado del último intento. Un
intento vencido se muestra como sin finalizar hasta que Procesamiento lo
resuelva. Un borrador pendiente sigue visible si falla un intento posterior.
El estado sin extracción se muestra como «Guardado». El conteo de informes
aceptados va por separado, pues un documento puede tener laboratorio
confirmado y varios informes. Consultar solo campos de resumen en PostgreSQL.
La consulta de originales y comprobación de su disponibilidad se hace al
seguir el flujo de Documentos.
[Estado de procesamiento](../../../src/backend/apps/processing/services.py)
y [proyección de informes aceptados](../../../src/backend/apps/reports/history.py).

## 4. Navegación e interfaz

`/historial` abre el índice de tratamientos con el acceso «Sin tratamiento»
y un enlace a «Cronología». Usar rutas protegidas para
`/historial/tratamientos/:id`, `/historial/sin-tratamiento`,
`/historial/documentos/:id/informes` y `/historial/cronologia`.
El acceso del dashboard continúa en `/historial`. Redirigir los enlaces
anteriores con `/historial?page=N` a la página correspondiente de la cronología.
Las listas nuevas usan `?pagina=N` para distinguir la paginación nueva de esos
enlaces. Las rutas llevan solo identificadores y páginas.

Mantener los nuevos componentes y el cliente API en
`features/history`. El índice permite crear un tratamiento. El detalle
ofrece renombrar, agregar desde un selector paginado y quitar un documento.
«Sin tratamiento» permite elegir un tratamiento existente de una lista
paginada y asociar el documento. Tras una operación confirmada se recargan
nombre, listas y recuentos afectados. Si desaparece el último elemento de
una página, navegar a la última página disponible. Si la API devuelve
`invalid_page`, releer la primera página para obtener el conteo vigente
antes de calcular el destino. Si ese destino ya quedó fuera de rango,
mostrar la primera página comprobada. Los fallos de recurso o servicio
siguen su recuperación correspondiente.

La tarjeta enlaza al detalle documental con la descarga existente, a los
resultados confirmados cuando corresponda y a los informes aceptados cuando
existan. Los informes se consultan en una lista paginada que enlaza al detalle
actual de Informes. Usar la estructura visual de Historial y Documentos, con
estados legibles, foco de página y acciones accesibles por teclado.

Montar vistas con sesión comprobada y clave por cuenta y ubicación. Validar
la respuesta del servidor antes de renderizar, cancelar lecturas y descartar
respuestas obsoletas. Mantener borradores y selección en memoria. Ejecutar
comandos con `privateWrite` y aplicar su respuesta solo en la vista vigente.
Ante un conflicto o una respuesta incierta, consultar la creación, el
tratamiento o la pertenencia concreta según el comando. Mostrar el estado
comprobado. Para un intento posterior que modifique un tratamiento, exigir
una acción explícita con la versión recién consultada. Si falla la lectura
de recuperación, ofrecer reintentar esa consulta antes de otra escritura
sobre el cambio.
[Coordinador de sesión](../../../src/frontend/src/features/auth/useAccess.ts)
y [navegación existente](../../../docs/development/frontend-navigation.md).

## 5. Verificación y entrega

| Criterios | Evidencia prevista |
|---|---|
| CA-01 a CA-05 | Crear y renombrar, recargar, recorrer más de una página, asociar a dos tratamientos, repetir, quitar y recuperar en «Sin tratamiento». Verificar agrupación inicial de documentos previos y colisiones de nombres. |
| CA-06 y CA-07 | Estados derivados de documentos ficticios, varios informes por documento, autoría, enlaces y regresión de la cronología. Comprobar que los resultados y originales conservan su contenido y sus referencias. |
| CA-08 a CA-10 | Dos cuentas, recursos ajenos y compartidos, conteos privados, sesión y CSRF. Dos conexiones reales para escrituras concurrentes. Comprobar fallos de almacenamiento, respuestas perdidas y conflictos antes de recuperar o reenviar. |
| CA-11 | Ruta directa, recarga, Atrás/Adelante, teclado y foco a 360 y 1280 px en desarrollo y preview. Registrar evidencia con documentos y cuentas ficticias. |

Verificar la migración aditiva sobre una base aislada con documentos y
antecedentes previos. Ejecutar los controles documentados en el
[README](../../../README.md#controles-integrados), incluidas coherencia de
migraciones, Ruff, pytest en PostgreSQL, lint, formato, tipos, Vitest y build.
Actualizar la documentación modular y registrar resultados en las tareas
durante la implementación autorizada.

La revisión independiente del diseño se realiza con el SDD completo antes de
solicitar autorización para implementar. [Flujo SDD](../../../AGENTS.md#desarrollo-mediante-sdd).

## 6. Aprobación del plan y autorización de tareas — 2026-11-23

Ante la solicitud de aprobar el plan para preparar `tasks.md`, el usuario
respondió «si, continua». Se registra la aprobación del plan y la autorización
para preparar las tareas. La aprobación de las tareas y la autorización de
implementación quedan pendientes.

## 7. Revisión independiente del diseño SDD — 2026-11-23

`technical-reviewer` contrastó especificación, plan y 20 tareas con la
constitución y el código vigente de Historial, Documentos, Procesamiento,
Informes y Cuentas. Revisó permisos, procedencia, sesión, concurrencia,
recuperación, navegación y cobertura. Confirmó la trazabilidad de los once
criterios y el orden de las dependencias. La revisión fue por inspección,
con sandbox heredado y sin cambios de archivos ni ejecución de aplicación.

| Hallazgo | Evidencia y tratamiento |
|---|---|
| REV-021-01 · Media | Una lectura separada del vínculo y la versión podía devolver una pertenencia anterior con una versión nueva. El plan exige un estado de organización coherente en la recuperación y el detalle. T04, T05 y T08 incorporan la consulta y la comprobación concurrente. |
| REV-021-02 · Media | La respuesta de página inválida de Historial carece de recuento. El plan pide recuperar el conteo desde la primera página y distingue fallos de recurso o servicio. T13, T14 y T16 comprueban el retorno tras quitar el último elemento y tras otra reducción concurrente. |

Como mejora de verificación, T09 y T16 incluyen los enlaces a anterior,
siguiente y primera página de la cronología. Las precisiones mantienen el
alcance aprobado. El revisor no identificó hallazgos altos o críticos ni
decisiones de producto pendientes.

En el seguimiento del mismo día, `technical-reviewer` confirmó resueltas
las dos observaciones de diseño y comprobó que el desglose incluye los
enlaces de la cronología. La aprobación posterior del usuario quedó registrada en [tareas, sección 5](tasks.md#5-aprobación-de-tareas-y-autorización-de-implementación--2026-11-23).

## 8. Plan de color por tratamiento — 2026-11-23

Estado del plan de esta ampliación: aprobado por el usuario el 2026-11-23.
Base: [especificación de la elección individual](spec.md#10-ampliación-de-presentación-y-color--2026-11-23).

### Persistencia y contrato

Añadir un campo `color` a `HistoryTreatment` en Salud. La migración asigna
`neutral` a los tratamientos existentes. El catálogo es `neutral`, `blue`,
`green`, `yellow`, `coral` y `violet`. El servicio, la API y una restricción
de base limitan el valor a ese catálogo. El tratamiento sigue siendo la
unidad de propiedad y concurrencia.

- Añadir `color` a la representación privada del tratamiento en el índice,
  el detalle y las respuestas de creación, recuperación y comandos. El
  cliente lo valida igual que los demás campos. Se conservan las consultas de
  Documentos y Cronología con sus contratos actuales.
- En `POST /api/history/treatments/`, aceptar opcionalmente `color`.
  Una creación sin color usa `neutral`. Para conservar los reintentos
  anteriores, el color neutro conserva la huella existente del nombre.
  Para otros colores, la huella incluye un prefijo de versión, el color y
  el nombre visible recortado, con separadores excluidos del nombre.
  Comparar la huella solicitada con la de la creación, incluso si luego se
  cambió el color. Un reenvío compatible devuelve el grupo vigente. Cambiar
  nombre o color en el mismo identificador de creación produce conflicto.
- Incorporar `POST /api/history/treatments/<id>/color/` con
  `{color, version}`. Reutilizar sesión, CSRF, bloqueo y validación del titular.
  Un cambio efectivo incrementa la versión y devuelve el tratamiento guardado.
  La versión antigua da `version_conflict`. Pedir el mismo color con la versión
  vigente conserva la versión. Renombrar y asociar documentos conservan el
  color elegido.

### Selección y recorrido

En el formulario de alta y en «Cambiar color» del detalle, compartir un
selector de opciones de radio con muestras, nombres y una vista previa.
El formulario conserva el borrador en memoria y la tarjeta representa el
valor confirmado. Guardar refresca los datos del tratamiento. Tras un fallo
incierto o conflicto, consultar el detalle con el flujo de recuperación
vigente. Mostrar el valor guardado y esperar una nueva acción explícita
cuando difiera del solicitado. La creación reutiliza el mismo identificador
al reintentar el mismo nombre y color.

Si la recuperación por identificador de creación devuelve un tratamiento
que otra sesión ya recoloreó, mostrar el tratamiento y su color vigente.
La creación ya encontrada da acceso a su detalle para elegir explícitamente
otro color con la versión actual.

Usar estilos locales asociados al catálogo para el fondo y acentos de cada
tarjeta. Mantener toda la tarjeta como un enlace nativo. Conservar el nombre
completo, el recuento y el crecimiento de la tarjeta cuando el nombre
necesita más espacio. La muestra seleccionada se reconoce por su etiqueta
y el estado del control. Al abrir el selector, enfocar el control
seleccionado. Al cerrar o guardar, devolver el foco al disparador.
El alta conserva el foco inicial en el nombre. Su control «Elegir color»
abre el selector dentro del formulario y recupera el foco al cerrarlo.

### Verificación

| Criterio | Evidencia prevista |
|---|---|
| CA-C01 | Migración sobre tratamientos existentes y uso de los seis colores al crear, editar y volver al neutro. |
| CA-C02 | Recarga y nueva sesión con dos tratamientos de colores distintos. Cancelación, reintentos de creación antiguos y con color, y comprobación de que cambiar un color preserva vínculos y restantes preferencias. |
| CA-C03 | Selección, vista previa, teclado y retorno de foco a 360/1280 px. Contraste de al menos 4,5:1 para el texto y 3:1 para indicadores visuales de selección y foco respecto de sus fondos adyacentes. [Contraste de texto](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) y [contraste de controles](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). |
| CA-C04 | Pruebas con dos cuentas, valores inválidos, CSRF, versión obsoleta, respuesta perdida y aislamiento entre tratamientos. |

Conservar las versiones, dependencias y entornos de FEAT-021. La aprobación
de este plan precede al desglose de la ampliación. La revisión independiente
del diseño con las tareas completas precede a la autorización de implementación.

### Aprobación del plan de color

El 2026-11-23 el usuario respondió «si» a la pregunta de si aprobaba el plan
para preparar las tareas del selector de color. Se registra la aprobación
del plan y la autorización para preparar el
[desglose](tasks.md#9-tareas-de-color-por-tratamiento--2026-11-23).
La aprobación de las tareas y la implementación de la ampliación siguen
pendientes.

### Revisión independiente del diseño de color

El 2026-11-23, `technical-reviewer` contrastó la ampliación de la
especificación, el plan y las diez tareas C01–C10 con los contratos
vigentes y la constitución. Revisó trazabilidad, migración, privacidad,
sesión, reintentos, concurrencia y accesibilidad. La revisión fue por
inspección documental y de código vigente.

| Hallazgo | Tratamiento |
|---|---|
| SDD-COLOR-01 · Media | El alta actual da por confirmada toda recuperación. El plan y C06/C08 precisan que se muestra el estado vigente si otra sesión cambió el color, con acceso al detalle para decidir un cambio explícito. La prueba cubre que la recuperación no crea otro grupo ni sobrescribe el color. |
| SDD-COLOR-02 · Baja | El desglose detallaba el foco de edición y omitía el indicador de selección en las mediciones. C06–C09 explicitan el recorrido de teclado, el foco de alta y edición, su retorno y el contraste de selección y foco. |

C04 también explicita el reenvío con un registro creado antes de migrar
y el cambio al mismo color con la versión vigente. No se identificaron
hallazgos críticos, altos ni decisiones de producto pendientes.

En el seguimiento del mismo día, `technical-reviewer` confirmó resueltos
SDD-COLOR-01 y SDD-COLOR-02 y no reportó observaciones pendientes dentro
del alcance revisado. El usuario aprobó posteriormente las tareas y
autorizó su implementación el 2026-11-23. El registro consta en
[la aprobación de tareas](tasks.md#aprobación-de-tareas-de-color--2026-11-23).

## 9. Selector compacto con guardado al elegir — 2026-11-23

El usuario solicitó el ajuste directamente al revisar la implementación.
Compartir un botón circular que anuncia el color actual y abre una paleta
de botones nombrados. Enfocar la primera opción al abrir. Tab permite
recorrer y Enter o Espacio eligen. Escape cierra y devuelve el foco al círculo.
Usar el mismo catálogo y acentos que el tablero. El ícono de paleta se
tiñe con el color actual y el botón aporta el nombre accesible.

En el alta, la selección actualiza el borrador, cierra la paleta y devuelve
el foco al círculo. Los botones de color son de tipo `button`. En el
detalle, activar una opción llama al comando versionado de color y bloquea
las opciones durante la escritura. Al confirmar, se cierra la paleta, se
actualiza el detalle y se devuelve el foco al círculo. Ante rechazo o
discrepancia en la recuperación, conservar la paleta, mostrar el estado
confirmado, devolver el foco a una opción disponible y esperar otra elección.
Mantener la comprobación manual si la lectura de recuperación falla.
Reutilizar el contrato y el coordinador de mutaciones vigentes.

La revisión de diseño de `technical-reviewer` pidió explicitar el retorno
de foco en el alta y la ausencia de escrituras al navegar, cerrar y
comprobar un resultado incierto. Se detallan ambos casos en las tareas.
