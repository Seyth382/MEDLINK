# Evidencia visual de FEAT-007 — 2026-11-04

Navegador integrado de macOS. Datos ficticios, sin documentos médicos.
Las capturas `.jpg` son de página entera. Los JSON guardan una instantánea
semántica y medidas de la misma revisión; `width` es el viewport CSS y
`scrollWidth` el ancho total del documento. En login se comprueba además marca
cargada y K2D disponible. La comprobación de K2D no aplica a pantallas que
conservan su tipografía anterior.

## Referencias y resultado

- Login: [antes](before-login-1280.jpg), [desarrollo 1280](dev-login-1280.jpg),
  [desarrollo 360](dev-login-360.jpg), [preview 1280](preview-login-1280.jpg),
  [preview 360](preview-login-360.jpg).
- Registro: [antes](before-register-1280.jpg), [desarrollo](dev-register-1280.jpg),
  [preview](preview-register-1280.jpg).
- Cuestionario: [antes](before-questionnaire-1280.jpg),
  [desarrollo](dev-questionnaire-1280.jpg), [preview](preview-questionnaire-1280.jpg).
- Perfil incompleto: [antes](before-profile-1280.jpg),
  [desarrollo](dev-profile-1280.jpg), [preview](preview-profile-1280.jpg).
- Dashboard: [antes](before-dashboard-1280.jpg), [desarrollo](dev-dashboard-1280.jpg),
  [preview](preview-dashboard-1280.jpg). [Valores anteriores](before-dashboard-styles.json)
  y [posteriores](after-dashboard-styles.json): idénticos tras retirar del nombre
  de clase el identificador de la base compartida.
- Página desconocida: [antes](before-not-found-1280.jpg),
  [desarrollo](dev-not-found-1280.jpg), [preview](preview-not-found-1280.jpg).

## Estados

Para desarrollo y preview hay pares de capturas y metadatos a 360/1280 px:
`*-checking-*`, `*-session-error-*`, `*-pending-*` y `*-field-error-*`.
Demoras, fallo de sesión y errores por campo se provocaron con un proxy temporal
fuera de la aplicación. `dev-error-*` muestra rechazo de credenciales de la API
real. `preview-retry-keyboard-360` conserva el foco visible de la recuperación;
`preview-recovered-360` y `preview-logout-1280`, los resultados confirmados.

Los casos de estado se observaron con el build inicial de la implementación.
El ajuste posterior de `matchPath` mantiene los estilos y estados; el build final
se volvió a comprobar a ambos anchos (`preview-login-*`, URL `/INGRESAR/`).
El resto de regresiones se ejecutó sobre el código final con 87 pruebas.
`dev-session-error-360.json` conserva foco en BODY por una acción de teclado
anterior a capturar: acredita presentación, no foco inicial. El foco de alerta
se registra en desarrollo 1280 y preview 360, además de la prueba de integración.

Las [tareas](../../../spec/features/FEAT-007-diseno-login/tasks.md#10-implementación-y-evidencia--2026-11-04)
detallan comandos, recorrido real, respuestas controladas, fallos iniciales y
límites. Las capturas no acreditan compatibilidad en teléfonos físicos ni la
matriz de navegadores diferida.
