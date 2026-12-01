# FEAT-025 — Evidencia de la ventana de Consultas

Verificación del 2026-12-01, con datos ficticios y PostgreSQL aislado.

## Backend

La suite completa pasó 680 pruebas. Después se ajustó el error de fecha para
un día civil omitido y se reutilizó el validador estricto de UUID de Salud.
Pasaron las 33 pruebas focalizadas de Consultas y Medicamentos tras esos ajustes.
Pasaron Ruff, formato y Django check. `makemigrations --check --dry-run`,
`migrate --check` y la comprobación de dependencias fijadas también pasaron.

La migración `health.0010_personal_appointments` se aplicó en desarrollo local y
en el proyecto aislado `medlink-feat025`. Se comprobó que Compose resuelve las
zonas IANA usadas por las pruebas. La cobertura incluye el orden por UTC cuando
el orden de las horas locales se invierte, medianoche con cambio de reloj, hora
repetida, paginación, permisos por cuenta, CSRF y recuperación antes de reintentar.
Con conexiones concurrentes, un solo comando modificó la versión inicial. Una
excepción al guardar el comprobante revirtió la anotación en la misma transacción.

## Frontend

Pasaron 394 pruebas en 19 archivos, lint, formato y comprobación de tipos.
Las pruebas de Consultas cubren errores de campo, retorno a una página válida,
recuperación del envío antes de reenviar y cambio de cuenta con una operación
pendiente. Las pruebas de Inicio incluyen acceso desde la tarjeta y navegación
por teclado en el menú.

La repetición final incluye dos regresiones de la revisión técnica. Si el
reenvío recibe un rechazo de CSRF, la agenda conserva el UUID y confirma el
primer intento por GET cuando aparece el comprobante. Si el reenvío recibe
una validación definitiva de fecha, el formulario vuelve a aceptar correcciones.

La compilación terminó correctamente. Vite informó un paquete principal de
520,50 kB minificado, superior a su umbral de aviso de 500 kB.

## Chromium

En Chromium 158.0.8127.18, la agenda abrió por URL directa con perfil
incompleto. Con teclado se llegó al alta y se enfocó el título. Se guardaron
fichas con y sin hora, se recargó la agenda, se editó la ficha más próxima y se
comprobó el cambio en Inicio. El menú volvió a abrir Consultas. Escape canceló
el retiro y devolvió el foco al botón. Tras confirmar el retiro, Inicio mostró
la segunda ficha como próxima.

Se dejó completar un alta real con HTTP 201 y se descartó su respuesta antes de
entregarla a la aplicación. La interfaz confirmó el resultado mediante GET y
quedó una sola ficha. Otra cuenta no vio la agenda ajena y recibió 404 al
solicitar directamente la ficha o el comprobante.

Un segundo recorrido simuló un cambio de visibilidad en la misma pestaña
mientras el servidor ya había confirmado el alta y el navegador esperaba la
respuesta. El formulario salió del DOM. Tras restaurar la misma cuenta se
consultó el comprobante y quedó un solo POST. Al iniciar sesión con otra cuenta
en esa pestaña se mostró su agenda vacía.

| Vista | Ventana | Ancho del documento |
| --- | ---: | ---: |
| Agenda | 360 px | 360 px |
| Agenda | 1280 px | 1280 px |
| Inicio | 360 px | 360 px |
| Inicio | 1280 px | 1280 px |

[Resultado de navegador](browser.json) · [Agenda móvil](agenda-360.png) ·
[Agenda de escritorio](agenda-1280.png) · [Inicio móvil](inicio-360.png) ·
[Inicio de escritorio](inicio-1280.png)
