# FEAT-029 — Verificación de Notificaciones

Verificación del 2026-12-03 con PostgreSQL 17.11, Chromium 158.0.8127.18
y datos ficticios. La prueba de navegador usó un proyecto temporal de Compose
con base y almacenamiento aislados. La funcionalidad usa el esquema existente.

## Backend

Pasaron 713 pruebas de backend en la suite completa. Después de reforzar el
caso de retiro de una consulta, pasaron 54 pruebas focalizadas de
Notificaciones, Consultas, Calendario y Medicamentos. Pasaron Ruff, formato,
el chequeo de Django y el control de migraciones.

Las pruebas de la API verifican la ventana de dos fechas antes en la zona de
la cita, citas sin hora, reprogramación y retiro. Cubren horas fijas,
intervalos, hora omitida, término, archivo y corrección de marcas. Para los
cambios de reloj se comprobaron una fecha omitida en Apia, el doble cruce de
medianoche en St. John's, el salto de media hora en Lord Howe, un salto de
tres horas en Casey y una hora repetida en Nueva York. Se comprobó que una
lectura de medicamentos refleja un estado coherente si se archiva una ficha
entre la consulta SQL y la proyección, y mantiene la cantidad de consultas SQL
al añadir periodos.

Se verificó `Cache-Control: no-store`, la validación de la zona, parámetros y
cuenta de origen, y el aislamiento entre dos titulares. El chequeo de
migraciones confirmó que el esquema no requiere cambios.

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q'
docker compose --profile test run --rm tests sh -c 'pytest -q apps/health/tests/test_notifications.py apps/health/tests/test_calendar_schedules.py apps/health/tests/test_calendar.py apps/health/tests/test_appointments.py apps/health/tests/test_medications.py'
```

## Frontend

Pasaron 445 pruebas en 22 archivos y los controles de lint, formato, tipos y
compilación. Vite volvió a advertir que el paquete principal minificado supera
500 kB. El paquete de esta compilación mide 578,24 kB.

Vitest verificó que se activan por separado las tomas de las 12:00 y 20:00
mientras la campana está cerrada. Se probaron el contador, las descripciones
accesibles, el foco al retirar un aviso y el plazo de lectura, incluidos un
transporte pendiente y un cuerpo JSON pendiente. Las pruebas comprobaron la
recuperación manual y automática, el descuento de la latencia, el descarte de
una respuesta tardía y la revalidación entre dos ventanas con la reconciliación
del emisor pendiente. La navegación al día de Calendario se probó con Atrás y
Adelante, tanto antes como después de cambiar de cuenta.

```sh
docker compose run --rm --no-deps frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test --maxWorkers=2 && pnpm build'
```

## Chromium

El recorrido comprobó los anchos de 1280 y 360 px sin desplazamiento
horizontal. El teclado abrió la campana, recorrió los enlaces y cerró el
diálogo con Escape, con retorno del foco al botón. Una cita abrió Consultas.
Dos avisos del mismo medicamento mostraron horarios distintos. Al entrar a
Calendario desde un aviso, se seleccionó la fecha guardada del periodo, que
era distinta del día del navegador. Marcar una toma quitó solo su aviso y
corregirla lo recuperó al volver a Inicio.

También se abrió ese aviso con un gesto de nueva pestaña. El Calendario de
la nueva pestaña abrió hoy en la zona del navegador. Se comprobó que la fecha
de la toma quedaba fuera de la URL y del historial en ambos recorridos.

Ocultar y recuperar la pestaña retiró y volvió a cargar la lista. Cerrar
sesión desde una segunda pestaña retiró el diálogo en la primera. Después de
iniciar sesión como la segunda cuenta, la campana mostró el estado vacío. El
recorrido terminó sin errores de JavaScript en la página bajo prueba.

La instancia habitual de desarrollo devolvió 200 para el documento HTML de
`/inicio` y 403 para una solicitud JSON sin sesión a `/api/notifications/`.

## Criterios de aceptación

| Criterio de la especificación | Evidencia |
| --- | --- |
| 1. Ventana de consulta con y sin hora | PostgreSQL con reloj controlado y zona de la cita distinta de la del dispositivo. |
| 2. Alta, reprogramación y retiro | Pruebas de la API sobre las anotaciones guardadas y consulta desde Inicio. |
| 3. Horas independientes y cambios de marca | PostgreSQL y Vitest para activación, Chromium para marcar y corregir. |
| 4. Intervalos, repetición y zona | Casos de cambio de hora en PostgreSQL y enlace de una toma de otra zona en Chromium. |
| 5. Tomas sin hora, vigencia y archivo | Pruebas de la API con marcas, periodos y zonas reales de la base ficticia. |
| 6. Apertura, navegación, recuperación y error | Recorrido en Chromium y pruebas de la campana con reloj y solicitudes simulados. |
| 7. Privacidad y cambio de cuenta | Dos titulares en PostgreSQL, dos instancias de sesión en Vitest y dos pestañas en Chromium. |
| 8. Avisos sin ver | Recuento y permanencia al navegar verificados en Vitest y Chromium. |

## Panel desplegable desde la campana

A petición del usuario durante la revisión final del 2026-12-03, la
campana pasó a abrir y cerrar un panel anclado al encabezado. Se comprobó
que la campana recibe el foco al pulsarla, incluso cuando el foco estaba en
otro control. Tab permite recorrer los avisos y Escape devuelve el foco a
la campana. Un clic fuera pliega el panel y
permite activar el control seleccionado. Se verificaron ambos enlaces, con
apertura de la fecha de la toma en Calendario.

Pasaron 446 pruebas de frontend, además de lint, formato, tipos y
compilación. En Chromium 158.0.8127.18 se verificó la posición del panel en
1280, 360 y 320 px con datos ficticios y respuestas de API simuladas. El
panel quedó debajo de la campana y dentro del ancho disponible, con el
resto de Inicio operativo. La prueba de navegador terminó sin errores de
JavaScript.

## Contador de avisos sin ver

En Chromium 158.0.8127.18, con datos ficticios y API simulada, la campana
mostró dos avisos sin ver y ocultó el número al abrirse. Ambos avisos
siguieron en la lista. El número se mantuvo oculto al cerrar el panel y al
regresar de Calendario. En móvil apareció un solo aviso sin ver cuando se
añadió una toma. Al cambiar de cuenta o recargar se reinició el estado
de visto.

Las pruebas de frontend cubren también el aviso que llega con el panel
abierto o después del cierre, el cambio de hora de una cita y el retorno a
Inicio al revalidar la sesión. Se usaron identidades de aviso iguales en
dos cuentas ficticias para comprobar que sus estados de visto se mantienen
aislados.

Pasaron 448 pruebas de frontend, además de lint, formato, comprobación de
tipos y compilación.
