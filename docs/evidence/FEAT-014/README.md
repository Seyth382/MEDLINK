# Evidencia de FEAT-014 — 2026-11-11

Implementación en macOS, Docker Compose y navegador integrado. Datos exclusivamente
ficticios. [Tareas y resultados](../../../spec/features/FEAT-014-ampliacion-perfil-personal/tasks.md#12-evidencia-de-implementación--2026-11-11).
No se acredita Windows, teléfonos físicos ni otros navegadores; siguen diferidos.

## Recorridos reproducibles

Con el entorno de desarrollo del README y la migración aplicada:

```sh
docker compose exec -T backend python manage.py shell < docs/evidence/FEAT-014/prepare_demo.py
python3 docs/evidence/FEAT-014/check_api.py
```

`prepare_demo.py` crea únicamente tres cuentas ficticias si no existen; no modifica
cuentas ya preparadas. Sus correos usan `feat014-{vista,segunda,nueva}-20261111@example.test`
y la contraseña de demostración es `clave ficticia perfil 014`. No utilizarla fuera
de este entorno. La cuenta vista tiene cuatro alergias ficticias, textos largos,
respuestas negativas y desconocidas; segunda comienza completada, y nueva sin
ofrecimiento. Las pruebas manuales posteriores dejaron nombre en segunda y nueva,
profesión en vista y la nueva cuenta omitida; para repetir el primer ingreso,
preparar otra cuenta ficticia siguiendo el mismo flujo, sin borrar datos existentes.

`check_api.py` usa sesiones y CSRF reales contra `127.0.0.1:8000`, sin imprimir
credenciales, cookies ni cuerpos de perfil. Comprueba alta, recorte, repetición,
409 entre dos sesiones, 400 por exceso, 403 sin CSRF/sesión, retiro, restauración
del valor anterior y aislamiento de segunda cuenta. Compara las otras respuestas,
el recorrido, las marcas y los listados de documentos/historial antes/después.
Los listados de esas cuentas ficticias estaban vacíos: no se atribuye a este
recorrido una comprobación manual con documentos poblados. Las regresiones
automatizadas incluyen documentos, extracción e historial con fixtures propios.
La comparación de API concluyó con todas las aserciones correctas.

## Navegador y capturas

Se recorrieron desarrollo (`5175`) y preview de un build nuevo (`4175`) con la
API real. Capturas `perfil-*`, `editor-*` y `cuestionario-*` cubren las tres vistas
a 360 × 800 y 1280 × 900. [Mediciones DOM](viewport-checks.json): ancho desplazable
igual al viewport en las doce combinaciones y foco inicial en H1. La lectura
incluye la cuarta entrada y un texto ficticio largo sin espacios. Capturas JPEG
originales, sin edición. La primera captura del grupo desarrollo360 resultó a
1280 por aplicar el viewport a otra pestaña, detectado tanto en el JSON como en
las dimensiones de los JPEG. Se repitieron las tres vistas a ambos anchos en la
misma pestaña seleccionada; los archivos y métricas actuales son los de esa
repetición, con comprobación explícita del ancho antes de cada captura.

- Alta, corrección y recarga de profesión en desarrollo; cierre y nuevo ingreso
  conservaron el valor. Desde Mi perfil se retomó el segundo paso del cuestionario.
- Dos pestañas editaron profesión desde la misma revisión. El segundo guardado
  produjo conflicto real: borrador conservado, guardado bloqueado y recuperación
  explícita de la versión actual. [Conflicto a 360 px](conflicto-360.jpg).
- [Exceso de 100 caracteres](profesion-limite-360.jpg), decisiones de salida,
  seguir editando, Tab desde campo a guardar y Enter para guardar; títulos y foco
  inicial identifican las vistas. No se afirma una auditoría completa de accesibilidad.
- Preview: ingreso de cuenta nueva presentó el cuestionario; guardado de nombre,
  omisión y nuevo ingreso volvieron al dashboard sin imponer otro cuestionario.
- Cuenta completada: vista general sin recordatorio, edición directa de nombre,
  guardado y Atrás/Adelante conservaron lo confirmado. [Vista inicialmente vacía](segunda-cuenta-completada.jpg).
  No se mostraron profesión ni antecedentes de la cuenta anterior.
- Consola de preview consultada al terminar: sin errores ni advertencias.

Los fallos de transporte y las confirmaciones perdidas se simulan en Vitest;
rollback y fallos de persistencia se inducen en pruebas PostgreSQL. No se presenta
esa evidencia como una interrupción real de red en el navegador. El servidor de
preview temporal se detuvo al terminar; desarrollo permanece disponible.
