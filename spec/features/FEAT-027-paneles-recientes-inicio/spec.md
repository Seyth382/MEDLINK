# FEAT-027 — Exámenes y actividad reciente en Inicio

Estado: Especificación aprobada por el usuario.
Fecha de preparación: 2026-12-02.
Aprobación: Usuario, 2026-12-02. Véase la sección 7.

## 1. Problema y objetivo

«Exámenes recientes» y «Actividad reciente» muestran «Próximamente» en Inicio.
El titular ya puede consultar exámenes, documentos y antecedentes confirmados
en sus pantallas privadas. Se propone mostrar en Inicio un resumen que ayude
a retomar los registros incorporados recientemente y abrir su detalle.

El usuario pidió completar los dos cuadros que aparecen en la captura del
2026-12-02. La captura identifica los cuadros y su presentación actual. El
usuario aprobó los límites, datos y criterios de esta especificación.
El alcance aprobado de FEAT-006 reservó ambos cuadros como futuros y el de
FEAT-022 habilitó la ventana de Exámenes dejando pendiente su resumen en Inicio.

## 2. Exámenes recientes

- Mostrar hasta tres exámenes propios guardados, en el mismo orden que la
  primera página de Exámenes, del más reciente por fecha de carga al más
  antiguo. Mantener el desempate estable del listado.
- Cada fila presenta el título, la fecha identificada como fecha de carga y
  un enlace al detalle privado del documento. Se incluyen exámenes guardados
  con cualquier estado de procesamiento, según las reglas de Exámenes.
- «Ver todos los exámenes» abre `/examenes`. Si el titular todavía no tiene
  exámenes, el panel lo indica y ofrece ir a Documentos para cargar uno.

## 3. Actividad reciente

Mostrar hasta cinco acciones registradas en el historial personal y sus
documentos, ordenadas por el momento de la acción, de más reciente a más
antigua, con un desempate estable. En cada fila se muestra la acción, el título
del elemento y la fecha de la acción, con enlace a su detalle privado.

| Acción | Registro que la acredita | Destino |
| --- | --- | --- |
| Documento guardado | Fecha de carga de un documento propio guardado | Detalle del documento |
| Resultados confirmados | Fecha de confirmación de un registro de laboratorio propio | Resultados confirmados del documento |
| Informe aceptado | Fecha de aceptación de un informe incorporado al historial del titular | Detalle del informe recibido |

Un documento guardado y la confirmación posterior de sus resultados pueden
aparecer como dos acciones. La carga reservada o fallida, el procesamiento
pendiente y las propuestas pendientes, rechazadas o retiradas quedan fuera
de la lista. También quedan fuera la navegación, los cambios de perfil, las
anotaciones de agenda y los eventos técnicos. El resumen usa los registros
actuales y sus fechas persistidas. Si la lista queda vacía, el panel indica
que todavía no hay actividad de este tipo.

## 4. Privacidad y estados de los cuadros

- Ambos cuadros pertenecen al Inicio privado del titular y están disponibles
  también con el perfil incompleto. El servidor aplica la titularidad antes
  de seleccionar los registros. La visibilidad del perfil, los permisos de
  colaboración y los documentos recibidos conservan su alcance vigente.
- El contenido se limita a títulos, fechas, tipo de acción y enlaces. Los
  originales y valores clínicos se consultan en sus pantallas autorizadas.
- Cada cuadro distingue carga, ausencia de registros y error. Si falla una
  consulta, el cuadro ofrece reintentar. El otro cuadro y el resto de Inicio
  siguen disponibles si sus consultas se completan.
- Volver a Inicio o recargar refleja los registros vigentes. Al abandonar la
  sesión o cambiar de cuenta, se retiran los datos de la cuenta anterior, incluso
  si una consulta pendiente responde después.
- Los enlaces y controles se pueden usar con teclado. Los títulos largos se
  ajustan al ancho disponible en móvil.

## 5. Criterios de aceptación

| ID | Resultado verificable |
| --- | --- |
| CA-01 | Con cuatro o más exámenes propios guardados, Inicio muestra los tres primeros del listado de Exámenes en el mismo orden. Los títulos abren el detalle correcto y «Ver todos los exámenes» abre el listado existente. Una carga fallida o una categoría distinta queda fuera. |
| CA-02 | Con más de cinco acciones de los tipos admitidos, Inicio muestra las cinco más recientes por fecha de acción, con orden estable en empates. Cada fila abre su recurso. Un examen guardado y confirmado muestra dos acciones si ambas quedan dentro de las cinco primeras. |
| CA-03 | Un informe pendiente, rechazado o retirado no aparece. Cuando el titular acepta un informe y vuelve a Inicio, se muestra por su fecha de aceptación si queda entre las cinco acciones más recientes. |
| CA-04 | Una cuenta vacía ve ambos estados vacíos y puede abrir Documentos desde Exámenes recientes. Forzar un fallo en uno de los cuadros muestra su error y permite recuperar la carga sin ocultar el resultado del otro. |
| CA-05 | Dos cuentas con registros ficticios, perfil visible o documentos compartidos solo ven sus propios datos en los cuadros. Al cambiar de cuenta, ninguna respuesta pendiente de la cuenta anterior aparece en Inicio. |
| CA-06 | Desde un perfil incompleto se pueden recorrer ambos cuadros en móvil y con teclado. Los enlaces tienen un destino claro y los títulos largos caben sin desplazamiento horizontal. |

## 6. Fuentes

- [Misión](../../constitution/mission.md) y [arquitectura](../../constitution/architecture.md).
- [FEAT-006 — Inicio](../FEAT-006-dashboard-inicio/spec.md) y [FEAT-022 — Exámenes](../FEAT-022-ventana-examenes/spec.md).
- [Consulta propia de exámenes](../../../src/backend/apps/health/exams.py), [documentos](../../../src/backend/apps/documents/models.py), [confirmaciones](../../../src/backend/apps/health/models.py) e [informes aceptados](../../../src/backend/apps/reports/history.py).
- [Funcionamiento de Inicio](../../../docs/modules/dashboard.md) y [rutas de la aplicación](../../../src/frontend/src/app/App.tsx).

## 7. Aprobación de la especificación — 2026-12-02

El usuario respondió «si» a «¿Apruebas este alcance para que prepare el plan
técnico?». Quedó aprobada esta especificación y autorizada la preparación del
[plan técnico](plan.md).
