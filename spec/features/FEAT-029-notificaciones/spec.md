# FEAT-029 — Notificaciones de consultas y medicamentos

Estado del documento: especificación aprobada por el usuario.
Fecha de preparación: 2026-12-03.
Aprobación: Usuario, 2026-12-03. Véase la sección 7.

## 1. Propósito

El 2026-12-03 el usuario solicitó que MEDLINK recuerde las consultas próximas
y las tomas de medicamentos. La captura adjunta del 2026-12-02 identifica la
campana «Notificaciones · Próximamente» en el encabezado de Inicio.

Los avisos se calculan con las próximas anotaciones personales de
[Consultas](../../../docs/modules/appointments.md) y las tomas programadas
en [Calendario](../../../docs/modules/calendar.md). El titular sigue
gestionando las consultas y los horarios en sus pantallas de origen.

## 2. Campana de Inicio

- Con sesión activa, incluso con el perfil incompleto, el titular puede abrir
  la campana con teclado o desde un dispositivo móvil. La campana indica
  cuántos avisos vigentes están sin ver. Al pulsarla se despliega la lista
  debajo de la campana y se oculta el número. Los avisos que se muestran en
  el panel se consideran vistos y siguen disponibles mientras estén vigentes.
  Una segunda pulsación, Escape o un clic fuera cierran la lista. Inicio
  sigue disponible mientras se muestran los avisos.
- La lista distingue «Consultas próximas» y «Medicamentos de hoy». Cada aviso
  identifica la cita o la toma con su fecha, horario guardado y zona cuando
  corresponda. Los enlaces abren Consultas o el día de la toma en Calendario.
- La primera versión muestra los recordatorios dentro de Inicio. Se actualizan
  automáticamente mientras Inicio está visible, incluso si la lista está
  cerrada. Al volver a Inicio o recuperar la pestaña se actualizan con los
  datos y horarios vigentes.
- La lista distingue la carga, la ausencia de avisos y los fallos de lectura.
  Si falla la lectura ofrece reintentar.

## 3. Consultas próximas

- El aviso se activa al comenzar el día que queda dos fechas antes de la cita
  en su zona guardada. Por ejemplo, para una consulta el viernes a las 15:00,
  se muestra desde el miércoles a las 00:00 en esa zona. Las consultas
  agendadas dentro de ese plazo generan el aviso al actualizar Notificaciones.
- El aviso se mantiene mientras la anotación esté vigente en Consultas.
  Con hora, vence al llegar la hora de la cita. Una cita «Sin hora» mantiene
  el aviso hasta el término de la fecha anotada en su zona.
- Al reprogramar, el aviso se recalcula con la nueva fecha y hora. Si el
  titular retira la anotación, el aviso se retira al actualizar.

## 4. Medicamentos de hoy

- Cada toma programada en Calendario, de un periodo permanente o con fechas
  de inicio y término, puede generar su propio aviso. Se activa cuando llega
  su hora y sigue visible mientras la toma está sin registrar y la fecha
  sigue siendo hoy en la zona aplicable al periodo. Las tomas «Sin hora» se
  muestran desde el comienzo de ese día con esa misma etiqueta.
- Con horas fijas a las 12:00 y a las 20:00, el primer aviso aparece a las
  12:00 y el segundo a las 20:00. Con «Cada X horas», la campana sigue las
  ocurrencias de Calendario, incluidas las que continúan al pasar de día.
  Si el cambio de hora repite una hora local del intervalo, cada toma conserva
  su aviso y se distingue por su diferencia con UTC.
- Una toma con hora fija genera un solo aviso por día. Si el reloj local repite
  esa hora, el aviso se activa en la primera ocurrencia. Si el reloj la salta,
  el aviso aparece al comenzar el primer horario local posterior de ese día.
- Al marcar una toma como «Tomado» se retira su aviso. Al quitar la marca, el
  aviso reaparece si corresponde a una toma vigente. Los cambios del horario,
  el término de un periodo y el retiro de una programación se reflejan al
  actualizar. Las tomas de días anteriores se consultan en Calendario.
- La campana enlaza a Calendario. La confirmación del titular en Calendario
  registra la toma.

## 5. Privacidad

- El servidor obtiene los avisos de la cuenta autenticada. Cada titular ve
  exclusivamente sus propias consultas y tomas. Los permisos para compartir
  perfil o documentos se limitan a sus respectivos recursos.
- Al cerrar sesión o cambiar de cuenta, la interfaz retira los avisos de la
  cuenta anterior y descarta las respuestas pendientes de esa cuenta.

## 6. Criterios de aceptación

1. Con un reloj de prueba, una cita para el viernes a las 15:00 aparece desde
   el inicio del miércoles en su zona y se retira al llegar la hora de la cita.
   La variante «Sin hora» se mantiene hasta el fin del viernes en esa zona.
2. Una consulta guardada dentro del plazo aparece una vez. Reprogramarla fuera
   del plazo o retirarla actualiza la lista y el contador.
3. Con Inicio visible y la lista cerrada, una toma de las 12:00 se añade al
   llegar esa hora. La de las 20:00 se añade al llegar su propia hora. Marcar
   una de ellas y luego quitarle la marca afecta solo su aviso vigente.
4. Las tomas por intervalo coinciden con el día y horario de Calendario,
   incluso después de medianoche. En un cambio de hora, las tomas por intervalo
   con la misma hora local se distinguen entre sí y una toma de hora fija
   genera un solo aviso. Con el dispositivo en otra zona, la campana sigue las
   fechas y horas de Consultas y Calendario.
5. Una toma «Sin hora» aparece desde el comienzo de su día. Al cambiar de
   fecha deja de contar, y su registro sigue accesible en Calendario. Los avisos
   respetan el inicio, término y retiro de la programación.
6. El titular abre la campana con teclado o en móvil y accede a Consultas o
   al día de la toma en Calendario. Puede plegarla con la campana, Escape o
   pulsando fuera, con Inicio disponible. Al recuperar la pestaña ve los avisos
   vigentes. El estado vacío se distingue del fallo de carga y el reintento
   recupera la lista al restablecerse la conexión.
7. Dos cuentas con datos distintos reciben sus propios avisos. Al cambiar de
   cuenta con una solicitud pendiente, la respuesta anterior queda descartada.
8. Al abrir el panel desaparece el número y siguen visibles los avisos. Al
   cerrarlo o regresar a Inicio en la misma sesión, siguen sin contar los
   avisos vistos. El número reaparece si surge una toma o un horario de cita
   sin ver con el panel cerrado. Si la respuesta llega después de cerrar el
   panel, sus avisos nuevos cuentan hasta que se muestran.

## 7. Aprobación de la especificación

El 2026-12-03 el usuario confirmó el alcance presentado para habilitar la
campana de Inicio, con dos días de anticipación para las consultas y un aviso
por toma según el horario de Calendario. El plan técnico queda sujeto a su
propia revisión.

El 2026-12-03, durante la revisión final, el usuario pidió desplegar y plegar
los avisos con la propia campana. La captura adjunta identifica la ventana
centrada que se reemplaza por el panel del encabezado.

El 2026-12-03, el usuario pidió retirar el número de la campana al ver los
avisos. La captura adjunta muestra que el número seguía visible con el panel
abierto. Los avisos vistos se conservan en memoria durante la navegación en
la misma pestaña y cuenta. Una recarga completa reinicia ese estado.
