# FEAT-025 — Ventana de Consultas

Estado: Especificación aprobada por el usuario.
Fecha de preparación: 2026-12-01.
Aprobación completa: Usuario, 2026-12-01. Véase la sección 6.

## 1. Propósito y alcance confirmado

El titular necesita un lugar para revisar sus próximas consultas médicas y
anotarlas por su cuenta. Hoy el menú muestra «Consultas» y el dashboard incluye
«Próxima consulta» y «Próximas consultas» como accesos futuros.

El 2026-12-01 el usuario pidió continuar con la ventana de Consultas y eligió
«Agenda personal de próximas consultas anotadas por mí» para su primera versión.
El usuario aprobó el recorrido, las reglas y los criterios el mismo día.

La [misión vigente](../../constitution/mission.md#7-límites-y-decisiones-pendientes)
deja la agenda fuera del MVP original. El alcance aprobado para esta feature
incorpora una agenda privada de anotaciones manuales. La reserva de horas con centros
o profesionales, el calendario completo, los recordatorios y el registro de
consultas realizadas quedan fuera de esta propuesta.

## 2. Recorrido

1. El titular abre `/consultas` desde el menú o desde «Próxima consulta» en
   Inicio. La pantalla usa el patrón de fichas de Exámenes y Medicamentos,
   con acceso disponible al iniciar sesión aunque el perfil esté incompleto.
2. Ve sus próximas consultas en fichas, desde la más cercana. Si la lista está
   vacía, puede anotar la primera desde el mismo lugar.
3. Para anotar una consulta, escribe un título y selecciona una fecha. Puede
   añadir una hora, el nombre del profesional y el centro o lugar. La ficha
   refleja la información ingresada por el titular.
4. Puede corregir una próxima consulta o quitarla de la agenda con confirmación.
   Al guardar el cambio, se actualizan el listado y los accesos de Inicio.
5. Inicio muestra la consulta más cercana en «Próxima consulta». El panel
   «Próximas consultas» muestra hasta tres y ofrece abrir la agenda. Si está
   vacía, ofrece un acceso para anotar una consulta.

## 3. Reglas

- Una consulta con hora se considera próxima hasta el momento anotado. Una
  consulta sin hora permanece en la agenda hasta el final de su fecha y aparece
  como «Sin hora» después de las consultas con hora que ocurren dentro de ese
  día en su zona guardada. El formulario muestra la zona horaria de la consulta,
  inicialmente la del dispositivo. La consulta conserva esa zona al volver a
  abrirla desde otro lugar. La agenda y el resumen de Inicio usan el mismo
  criterio de inclusión y orden al abrirse o recargarse. Una fecha u hora que
  ya pasó no se puede guardar como próxima.
- Las consultas retiradas y las que quedan en el pasado dejan de aparecer en la
  agenda de próximas consultas y en Inicio. Retirar una consulta de MEDLINK
  solo afecta la anotación personal.
- Cada anotación pertenece al titular. El backend verifica su cuenta al listar,
  consultar o cambiar registros. La visibilidad de salud y los permisos de
  documentos se limitan a sus recursos vigentes, sin publicar estas anotaciones.
- La pantalla distingue lista vacía, carga y error. Un cambio se confirma cuando
  el servidor lo confirma. Si la respuesta se pierde, se comprueba el resultado
  antes de ofrecer otro envío. Un cambio de cuenta retira los datos privados
  correspondientes a la sesión anterior.

## 4. Criterios de aceptación

| ID | Resultado verificable |
| --- | --- |
| CA-01 | Con sesión, el menú, Inicio y la URL directa abren Consultas. Se puede abrir y recorrer la pantalla con teclado y en móvil, incluso con el perfil incompleto. |
| CA-02 | El titular guarda una consulta con título y fecha, con o sin hora. Tras recargar se conservan los campos ingresados. Un título vacío o una fecha inválida o pasada se informan junto al campo correspondiente. |
| CA-03 | Con varias consultas ficticias, la lista muestra las próximas en orden y conserva las citas de hoy sin hora hasta el fin de su fecha. Al recargar desde otra zona se conservan la fecha y hora anotadas. Inicio muestra primero la misma consulta que la agenda y omite las pasadas. |
| CA-04 | Al corregir la próxima consulta o confirmar que se retira de la agenda, la ficha y los indicadores de Inicio reflejan el resultado guardado. Cancelar la confirmación conserva la ficha. |
| CA-05 | Dos cuentas ficticias solo pueden leer y cambiar sus propias consultas, incluso si una cuenta puede ver datos del resumen o documentos compartidos de la otra. Al cambiar de cuenta desaparecen los datos de la anterior. |
| CA-06 | Si falla la carga se muestra el error y se puede reintentar. Si se pierde la respuesta de un alta, se consulta el resultado antes de repetirla y se evita mostrar dos fichas por un mismo envío. |

## 5. Referencias

- [Dashboard](../../../docs/modules/dashboard.md) y
  [FEAT-006](../FEAT-006-dashboard-inicio/spec.md), para los accesos actuales.
- [FEAT-022 — Exámenes](../FEAT-022-ventana-examenes/spec.md) y
  [FEAT-024 — Medicamentos](../FEAT-024-medicamentos-por-tratamiento/spec.md),
  para la navegación y las fichas de las ventanas personales.
- [Misión](../../constitution/mission.md) y
  [arquitectura](../../constitution/architecture.md), para los límites del MVP,
  la privacidad y la autorización por recurso.

## 6. Aprobación de la especificación — 2026-12-01

El usuario respondió «si» a la pregunta «¿Apruebas este alcance para que prepare
el plan técnico?». Quedó aprobada esta especificación y autorizada la preparación
del [plan técnico](plan.md).
