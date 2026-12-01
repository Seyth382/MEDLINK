# FEAT-025 — Tareas de la ventana de Consultas

Estado: 13 de 14 tareas completadas. Pendiente de revisión final del usuario.
Fecha de preparación: 2026-12-01.
Fuentes: [especificación](spec.md) y [plan técnico](plan.md) aprobados el 2026-12-01.
Autorización de preparación: [plan, sección 6](plan.md#6-aprobación-del-plan-y-autorización-de-tareas--2026-12-01).

La [revisión técnica independiente del diseño](plan.md#7-revisión-técnica-independiente-del-diseño--2026-12-01)
cerró sus tres observaciones el 2026-12-01. Las verificaciones de implementación
usarán datos ficticios y el entorno aislado previsto por el plan.

## 1. Salud personal y API

- [x] **T01 — Incorporar las anotaciones y sus comprobantes.**

  Crear los modelos de Salud y su migración aditiva. Verificar el vínculo con
  el titular, la versión positiva, la unicidad del comprobante por titular y
  UUID de operación, y el índice para próximas consultas. Las tablas parten
  vacías y la migración conserva los registros existentes.

- [x] **T02 — Validar los datos y calcular la vigencia.**

  Validar título, textos opcionales, fecha, hora y zona IANA según el plan.
  Calcular el límite en UTC con la zona de la anotación. Comprobar el final del
  día local para una consulta sin hora, una fecha u hora inexistente, la primera
  ocurrencia de una hora repetida y el rechazo de una fecha u hora pasada.
  Depende de T01 para persistir el resultado.

- [x] **T03 — Exponer las lecturas privadas de Consultas.**

  Usar una consulta compartida por listado y resumen, con titular, vigencia y
  orden por límite UTC ascendente y UUID. Implementar la lista paginada
  de veinte, el resumen de hasta tres y el detalle propio. Mantener el recuento
  y las filas en la misma lectura y el reloj fijo por petición. El detalle
  excluye anotaciones vencidas o retiradas. Depende de T01 y T02.

- [x] **T04 — Implementar alta, edición, retiro y recuperación.**

  Exponer los comandos y la consulta de comprobantes bajo `/api/appointments/`.
  Guardar el resultado y el comprobante en una transacción bajo el bloqueo de
  cuenta. Comprobar titularidad al editar o retirar y recuperar la misma
  operación antes de comprobar vigencia o versión actuales. La huella incluye
  acción, recurso, versión esperada y contenido. Rechazar cambios con versión
  obsoleta y reutilizaciones del UUID con una huella distinta. El retiro deja
  la anotación fuera de las próximas.
  Exigir sesión, titularidad, validación estricta, CSRF en escrituras y
  `Cache-Control: no-store` en los endpoints de Consultas. Depende de T01–T03.

- [x] **T05 — Verificar fechas, filtros y contrato de lectura en PostgreSQL.**

  Probar los límites con y sin hora, los cambios de reloj en medianoche, la
  hora repetida y las zonas diferentes. Probar dos horas anotadas cuyo orden
  local se invierte al convertir a UTC, y una ficha sin hora después de las
  consultas que ocurren en su día local. Verificar ese orden en la agenda y
  el resumen, la paginación estable con más de veinte fichas y la diferencia
  entre vacío, página inválida y servicio indisponible. Depende de T03.

- [x] **T06 — Verificar permisos, carreras y reintentos en PostgreSQL.**

  Probar con sesiones de dos cuentas, una cuenta inactiva, personal y accesos
  de visibilidad o compartición. Comprobar filtros, 404 uniforme y CSRF, con
  cobertura de lista, resumen, detalle, comandos y comprobantes. Probar que
  cambios simultáneos usan la versión vigente, una escritura fallida no deja
  comprobantes y un reenvío idéntico tras perder la respuesta no duplica el alta,
  incluso si la anotación después pierde vigencia. Con el mismo UUID, cambiar el
  recurso propio o la versión esperada devuelve conflicto sin otro cambio.
  Depende de T04.

## 2. Ventana de Consultas e Inicio

- [x] **T07 — Añadir la ruta y el adaptador de API.**

  Registrar `/consultas` en la composición con sesión y enlazar desde el menú
  y los accesos de Inicio. Validar las respuestas privadas y separar errores de
  carga de listas vacías. El acceso funciona con perfil incompleto, enlace
  directo, recarga y navegación con el historial. Depende de T03 y T04.

- [x] **T08 — Construir las fichas, el formulario y el retiro.**

  Presentar estados de carga, error y vacío, navegación paginada y fichas con
  datos anotados en su zona original. Ofrecer alta y edición con etiquetas y
  errores de campo. Mostrar la zona detectada al crear y la guardada al editar.
  Indicar «Sin hora» cuando corresponda y el desplazamiento en la confirmación
  de una hora repetida. Permitir cancelar o confirmar el retiro y recuperar el
  foco en un control disponible. Depende de T07.

- [x] **T09 — Recuperar escrituras y refrescar las vistas.**

  Ante respuesta incierta, consultar por GET el comprobante. Conservar en
  memoria el UUID y los valores enviados por cuenta, por encima del montaje de
  la pantalla. Reanudar la comprobación al volver a Consultas tras validar la
  misma cuenta. Descartar el envío pendiente al confirmar salida o cambio de
  cuenta. Ofrecer otro intento explícito con la misma operación y datos tras
  comprobar el resultado. Acotar los plazos de
  escritura, renovación de CSRF y lectura. Releer la lista tras confirmación,
  recuperar una página disponible si corresponde, e ignorar respuestas de rutas
  o sesiones anteriores. Mantener los datos fuera de URL y almacenamiento web
  persistente. Depende de T08.

- [x] **T10 — Mostrar próximas consultas en Inicio.**

  Usar el resumen del servidor al entrar o recargar Inicio. La tarjeta muestra
  la primera consulta y el panel hasta tres, con acceso a la agenda. Si está
  vacía, ofrecer anotar una consulta. Mantener los estados de carga y error
  distinguibles e ignorar datos de la sesión anterior. Depende de T07.

- [x] **T11 — Verificar la navegación y los estados de interfaz.**

  Cubrir sesión y perfil incompleto, carga, vacío, error, fechas en la zona
  original, guardado tras respuesta perdida, retiro cancelado y confirmado,
  recuperación de página y cambio de cuenta. Con respuesta perdida, ocultar y
  restaurar la pestaña para comprobar un GET antes de otro envío y ausencia de
  duplicados. Probar que otra cuenta carece de acceso al estado pendiente.
  Comprobar que volver a Inicio muestra el primer elemento que devuelve el
  servidor después de editar o
  retirar una ficha. Depende de T08–T10.

## 3. Integración, evidencia y revisión

- [x] **T12 — Ejecutar controles integrados y el recorrido en Chromium.**

  Usar los [controles del README](../../../README.md#controles-integrados) y el
  entorno PostgreSQL aislado. Comprobar migración aditiva y datos IANA en
  Compose, suites y compilación. Recorrer a 360 y 1280 px con teclado, incluido
  cambio de sesión, consulta sin hora, alta, edición, retiro y actualización de
  Inicio. Registrar resultados y limitaciones. Depende de T05, T06 y T11.

- [x] **T13 — Documentar el funcionamiento y entregar la evidencia a revisión técnica.**

  Actualizar la documentación operativa afectada y su índice. Enlazar la
  evidencia y solicitar revisión independiente del código, las pruebas y los
  resultados. Registrar hallazgos, correcciones y seguimiento según la
  [guía](../../../docs/development/technical-review.md). Depende de T12.

- [ ] **T14 — Entregar para revisión final y registrar el cierre.**

  Presentar el recorrido y la evidencia al usuario. Registrar la aprobación
  final y actualizar roadmap y changelog al cerrar la feature. Depende de T13.

## 4. Cobertura de aceptación

| Criterio | Tareas que lo verifican |
| --- | --- |
| CA-01 — Accesos, sesión y recorrido adaptable | T11, T12 |
| CA-02 — Alta, persistencia y validación | T05, T06, T11, T12 |
| CA-03 — Próximas, zona horaria y orden en Inicio | T05, T11, T12 |
| CA-04 — Edición, retiro y actualización de Inicio | T06, T11, T12 |
| CA-05 — Aislamiento y cambio de cuenta | T06, T11, T12 |
| CA-06 — Carga fallida y recuperación del alta | T05, T06, T11 |

## 5. Aprobación e implementación — 2026-12-01

El usuario respondió «implementa» a la solicitud de aprobación de las tareas
con las precisiones del diseño y autorización para implementar y verificar.

## 6. Implementación y verificación — 2026-12-01

La ventana está disponible en `/consultas` en desarrollo, con la migración
aditiva aplicada. La [evidencia](../../../docs/evidence/FEAT-025/README.md)
registra 680 pruebas de backend en la suite completa y 33 focalizadas tras el
ajuste final de validación. Pasaron 394 pruebas de frontend, los controles y
la compilación. Chromium verificó el recorrido, la recuperación del guardado
y el cambio de sesión con datos ficticios.

## 7. Revisión técnica independiente de implementación — 2026-12-01

`technical-reviewer` contrastó los cambios sobre `dd7765d` con el SDD aprobado,
las interfaces vigentes de Salud y autenticación, las pruebas y la evidencia.

| Hallazgo | Severidad | Tratamiento |
| --- | --- | --- |
| FEAT025-C01. Un rechazo de CSRF en un reenvío podía liberar el alta inicial todavía incierta. | Alta | Conservar el UUID ante rechazos que no establecen el resultado del primer envío y consultar el comprobante antes de habilitar otro envío. Prueba con GET 404, reenvío rechazado y comprobante posterior. |
| FEAT025-C02. Retener toda escritura pendiente tras un error definitivo de campos impide corregirla. | Media | Liberar ante validación definitiva o conflicto de versión u operación. Prueba con reenvío de fecha rechazada y formulario disponible para corregir. |

El mismo revisor comprobó por lectura ambos cambios y sus pruebas el
2026-12-01. Cerró los dos hallazgos sin bloqueos técnicos pendientes. La suite
final de frontend pasó 394 pruebas, incluidas las dos regresiones.

## 8. Autorización de publicación — 2026-12-01

El usuario solicitó crear los commits de FEAT-025 y publicarlos en GitHub.
La revisión final de la feature sigue pendiente.
