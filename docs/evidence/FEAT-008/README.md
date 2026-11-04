# Evidencia de FEAT-008 — 2026-11-04

Navegador integrado de macOS, datos ficticios y recursos locales. Las capturas
JPG son de página entera. Sus JSON registran geometría, semántica y estados sin
valores de inputs ni contraseñas. La comprobación de K2D aplica solo a acceso.

## Presentación

- Registro: [antes](before-register-1280.jpg), [desarrollo 1280](dev-register-1280.jpg),
  [desarrollo 360](dev-register-360.jpg), [preview 1280](preview-register-1280.jpg),
  [preview 360](preview-register-360.jpg).
- Login: [antes](before-login-1280.jpg), [después](dev-login-1280.jpg).
  [Valores anteriores](before-login-styles.json) y [posteriores](after-login-styles.json)
  idénticos en las zonas y controles medidos.
- Perfil/cuestionario: [desarrollo](dev-profile-1280.jpg),
  [preview](preview-profile-1280.jpg); referencia anterior de
  [FEAT-007](../FEAT-007/dev-profile-1280.jpg), con sus fuentes conservadas.
- Dashboard: [desarrollo](dev-dashboard-1280.jpg), [preview](preview-dashboard-1280.jpg);
  [referencia anterior](../FEAT-007/dev-dashboard-1280.jpg).
- Página desconocida: [desarrollo](dev-not-found-1280.jpg),
  [preview](preview-not-found-1280.jpg); [referencia anterior](../FEAT-007/dev-not-found-1280.jpg).

## Estados y recorridos

Para `dev` y `preview`, los pares a 360/1280 px `checking`, `session-error`,
`pending`, `mismatch`, `duplicate`, `weak`, `quota`, `csrf` y `uncertain` conservan
capturas y medidas. `pending` es bloqueo durante el envío; `pending-result`
es el error posterior. `recovered` registra recuperación explícita de sesión.
`created`, `questionnaire` y `logout` corresponden al recorrido con API real.

Confirmación distinta usa la validación real del formulario. Las capturas finales
`duplicate` usan la API real: mensaje general de `email_unavailable` (HTTP 409),
alerta enfocada y campos sin error asociado. Sustituyen el ensayo sintético inicial
que no era fiel al contrato, según R008-01. Los demás errores de
operación y las demoras se provocaron con un proxy temporal fuera de la aplicación;
no acreditan fallos de producción ni cambian sus reglas. Los
[contadores sintéticos](controlled-counts.json) tienen un envío por caso/entorno,
salvo `pending`, repetido explícitamente dos veces para corregir capturas.
Las entradas `duplicate` de esos contadores corresponden al ensayo descartado;
las capturas finales de duplicado se obtuvieron con un envío real explícito por
entorno usando las cuentas ficticias existentes, sin crear otras.
Los archivos `dev-keyboard.json` y `preview-keyboard.json` registran ocho paradas
de teclado por entorno, con foco visible a ambos anchos.

[Comparación de fuentes](source-comparison.json): cambios de FEAT-008 frente al
árbol de trabajo al iniciar, separando la implementación previa de FEAT-007.
Las [tareas](../../../spec/features/FEAT-008-diseno-registro/tasks.md#11-implementación-y-evidencia--2026-11-04)
contienen controles, fallos y correcciones, API real, límites y revisión técnica.
