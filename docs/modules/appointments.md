# Consultas

FEAT-025 habilita la agenda privada de próximas consultas en `/consultas`.
Está disponible desde Inicio, el menú y la URL directa con una sesión activa.
El titular anota un título y una fecha. Puede añadir hora, profesional y lugar.
Puede corregir o retirar con confirmación una consulta próxima. Inicio muestra
la primera consulta en la tarjeta y hasta tres en el panel.

## Fechas y vigencia

El alta toma la zona IANA del dispositivo y la muestra en el formulario. Al
editar se conserva la zona guardada. Las fichas muestran los valores locales
anotados incluso si el dispositivo está en otra zona. Las horas inexistentes
se rechazan. Para una hora repetida se guarda la primera ocurrencia y se indica
su desplazamiento respecto de UTC al confirmar. «Sin hora» conserva vigencia
hasta el fin real del día anotado en su zona.

La agenda y el resumen usan la misma selección privada y el mismo orden por
límite UTC y UUID. La selección se evalúa al entrar, recargar o actualizar por
una escritura confirmada. Las fichas vencidas y retiradas quedan fuera de ambas
vistas. El retiro marca la anotación personal en MEDLINK.

[Calendario](calendar.md) usa esas mismas anotaciones por su fecha local.
Incluye las citas vencidas como anotaciones pasadas y omite las retiradas.

## API privada

La migración aditiva `health.0010_personal_appointments` incorpora las
anotaciones y sus comprobantes. Todas las rutas bajo `/api/appointments/`
requieren sesión activa y devuelven `Cache-Control: no-store`. Las escrituras
requieren CSRF. El titular se obtiene de la sesión y los recursos ajenos reciben
el mismo 404 que los inexistentes.

| Ruta | Operación |
| --- | --- |
| `/` | GET lista las próximas en páginas de veinte. POST guarda una anotación. |
| `/summary/` | GET devuelve las primeras tres, con título, fecha, hora y zona. |
| `/{id}/` | GET abre el detalle de una próxima consulta propia. POST corrige la anotación. |
| `/{id}/withdraw/` | POST retira una consulta de la agenda. |
| `/operations/{operation_id}/` | GET consulta un comprobante propio, incluso cuando la consulta ya no aparece en la agenda. |

El alta acepta `title`, `local_date`, `local_time`, `time_zone`, `professional`,
`location` y `operation_id`. La edición conserva la zona e incluye `version`.
El retiro exige `version` y `operation_id`. El servidor guarda el cambio y el
comprobante en una transacción. Un reenvío exacto recupera el mismo resultado.
Un comando con versión anterior o un UUID reutilizado con otros datos devuelve
409. El comprobante devuelve identificadores, acción, versión y el desplazamiento
cuando la hora se repitió. La lista distingue vacío legítimo de indisponibilidad.

## Recuperación en la interfaz

Una respuesta incierta se comprueba con GET antes de ofrecer un reenvío con el
mismo UUID. Si el reenvío falla antes de confirmar el intento anterior, se
conserva ese UUID y se vuelve a consultar el comprobante. Una validación
definitiva permite corregir los datos. Al ocultar la pestaña se retira la vista
hasta revalidar la sesión.
La operación pendiente queda en memoria y puede recuperarse si vuelve la misma
cuenta. Cerrar sesión o cambiar de cuenta la descarta. Una recarga completa
vuelve a leer la agenda guardada y reinicia ese estado en memoria. Los valores
de la consulta permanecen fuera de las URL y del almacenamiento web persistente.

[Especificación y criterios](../../spec/features/FEAT-025-ventana-consultas/spec.md) ·
[Verificación](../evidence/FEAT-025/README.md)
