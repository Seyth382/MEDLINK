# FEAT-023 — Tareas de medicamentos y otros tratamientos por separado

Estado del documento: Completada. 17/17 tareas y revisión final aprobada por el usuario.
Fecha de preparación: 2026-11-28.
Aprobación de tareas e implementación: Usuario, 2026-11-28. Véase sección 5.
Fuentes: [especificación](spec.md) y [plan técnico](plan.md), aprobados el 2026-11-28.
Autorización de preparación: [plan, sección 6](plan.md#6-aprobación-del-plan--2026-11-28).
Revisión de diseño: [plan, sección 7](plan.md#7-revisión-independiente-del-diseño-sdd--2026-11-28).

## 1. Persistencia y API privada

- [x] **T01 — Ampliar las restricciones de Profile y StepRevision.**

  Dependencias: ninguna.

  Resultado verificable. Una migración transaccional posterior a `profiles.0005`
  admite `medications` y `therapies` en las dos restricciones acordadas y
  conserva `treatments` como valor histórico. Se reutilizan las tablas,
  secciones y filas de datos existentes.

- [x] **T02 — Proyectar cada categoría y sus metadatos.**

  Dependencias: T01.

  Resultado verificable. El perfil privado presenta `steps.medications` y
  `steps.therapies`. Cada categoría usa su revisión propia si existe. En su
  ausencia conserva fecha y procedencia de la revisión conjunta cuando
  corresponde, con versión `0` y operación nula. La vista previa y el perfil
  visible aplican el mismo origen de metadatos y sus preferencias por categoría.
  El marcador histórico del recorrido sigue disponible y la lectura no crea filas.

- [x] **T03 — Guardar una categoría de forma transaccional.**

  Dependencias: T01 y T02.

  Resultado verificable. El servicio reutiliza el bloqueo de titular y revisión,
  valida la versión y guarda solo la sección elegida con su revisión. Una
  escritura desde el cuestionario confirma también el avance. Una edición desde
  Mi perfil conserva el estado y la posición del cuestionario. Repetir operación,
  versión y contenido en el mismo recorrido devuelve el resultado confirmado.
  Cambiar el propósito o el contenido de la operación produce conflicto.

- [x] **T04 — Exponer guardado por paso y por editor.**

  Dependencias: T03.

  Resultado verificable. `POST /api/profile/steps/<step>/` y
  `POST /api/profile/sections/<section>/` guardan las categorías previstas según
  el recorrido. Ambos validan versión, operación y la respuesta con
  `SectionSerializer`, exigen sesión y CSRF y derivan el titular de la sesión.
  Las vistas que devuelven el perfil completo requieren la cabecera de contrato
  del plan. El cliente anterior recibe 409 `profile_refresh_required` antes
  de obtener el perfil o guardar cambios. El guardado conjunto devuelve ese
  error también con la cabecera nueva. Las respuestas conservan `no-store`.

- [x] **T05 — Verificar la actualización desde el esquema anterior.**

  Dependencias: T02 y T04.

  Resultado verificable. En PostgreSQL aislado, aplicar la migración sobre
  perfiles ficticios que incluyen un cuestionario en curso con marcador
  `treatments` y un perfil completado. La comparación de lecturas y filas
  confirma estados, UUID, orden, fecha, procedencia y preferencias. Después del
  primer guardado separado, la otra categoría conserva su contenido y
  metadatos anteriores. Una solicitud con el contrato anterior al guardado
  conjunto o al de un paso conservado devuelve 409 y deja intactos datos,
  revisiones y recorrido. Las vistas que guardan y devuelven el perfil completo
  aplican ese rechazo antes de escribir.

- [x] **T06 — Verificar concurrencia, repetición y recuperación.**

  Dependencias: T04.

  Resultado verificable. Pruebas con conexiones separadas a PostgreSQL
  muestran dos guardados exitosos en categorías distintas usando las versiones
  de partida, y un solo guardado exitoso cuando dos editores parten de la
  misma versión de una categoría. La repetición de una operación confirmada
  no vuelve a modificar respuestas ni avance. Una operación que cambia de
  recorrido o contenido se rechaza sin aplicar cambios.

- [x] **T07 — Verificar permisos y proyección visible.**

  Dependencias: T02 y T04.

  Resultado verificable. Con dos cuentas ficticias y sesiones comprobadas, las
  lecturas y escrituras de cada editor se limitan a su titular. Comprobar sesión
  ausente, CSRF, titularidad y validación de cuerpos. La vista previa y la
  consulta por otra cuenta muestran únicamente la categoría autorizada para
  cada combinación, usando la fecha y procedencia que corresponden.

## 2. Cuestionario, perfil e Inicio

- [x] **T08 — Adaptar el contrato y el coordinador de perfil en frontend.**

  Dependencias: T02 y T04.

  Resultado verificable. El adaptador envía la cabecera de contrato del plan,
  valida las dos categorías con sus revisiones y distingue el marcador
  histórico de los pasos editables. Una sola secuencia define el progreso y
  la reanudación. `useProfile` selecciona
  el destino de escritura según el recorrido y, ante respuesta incierta,
  consulta versión y operación de la categoría antes de habilitar otro intento.
  El control existente retira borradores y datos de la cuenta al perder la sesión.

- [x] **T09 — Separar las preguntas y la revisión del cuestionario.**

  Dependencias: T08.

  Resultado verificable. Medicamentos y Otros tratamientos son pasos
  consecutivos con sus preguntas, respuestas, guardado y salto propios.
  La revisión presenta dos filas con acceso a cada pregunta. Los controles de
  cambios pendientes, estado del envío y foco se aplican a cada paso.

- [x] **T10 — Separar las filas y los editores de Mi perfil.**

  Dependencias: T08.

  Resultado verificable. Antecedentes de salud muestra dos filas con accesos
  de edición identificables. `/perfil/editar/medications` y
  `/perfil/editar/therapies` cargan solo el formulario correspondiente. El
  enlace anterior `/perfil/editar/treatments` vuelve a Mi perfil, donde están
  disponibles las dos filas. Cada guardado conserva el otro dato y el progreso.

- [x] **T11 — Actualizar accesos de Inicio y etiquetas de visibilidad.**

  Dependencias: T10.

  Resultado verificable. Medicamentos abre su editor y toma el color de su
  icono con cursor o foco. La cuadrícula aloja las cuatro tarjetas superiores
  en escritorio y se adapta al ancho. El resumen muestra ambas listas y es la
  ubicación de Otros tratamientos dentro de Inicio. Las etiquetas coinciden en
  Inicio, Mi perfil, preferencias, vista previa y perfil visible.

- [x] **T12 — Probar navegación, estado y recuperación en frontend.**

  Dependencias: T09, T10 y T11.

  Resultado verificable. Las pruebas cubren guardado de Medicamentos seguido
  por salto de Otros tratamientos, reanudación después de Medicamentos, del
  marcador antiguo y de Grupo sanguíneo, y edición de un perfil completado.
  Verifican rutas de las tarjetas, compatibilidad del enlace anterior, guardado
  aislado, sesión, conflictos y reconciliación de una respuesta incierta usando
  la categoría escrita. Verifican que la respuesta de contrato anterior muestra
  la indicación de recargar sin conciliación de conflicto. Incluyen las
  regresiones afectadas de visibilidad.

## 3. Verificación y entrega

- [x] **T13 — Ejecutar los controles integrados.**

  Dependencias: T05, T06, T07 y T12.

  Resultado verificable. Se registran comandos y resultados de Django check,
  verificación de migraciones, Ruff y pruebas de perfiles y visibilidad en
  PostgreSQL aislado. Frontend registra formato, lint, tipos, Vitest y build.
  Usar los [comandos del repositorio](../../../README.md#controles-integrados).

- [x] **T14 — Comprobar los recorridos en Chromium.**

  Dependencias: T13.

  Resultado verificable. Con datos ficticios y anchos de 360 y 1280 px, se
  recorren Inicio, los dos editores, Mi perfil y el cuestionario. Se verifica
  el acceso a Medicamentos con cursor, foco y toque, y que Otros tratamientos
  aparece en el Resumen de salud de Inicio. Se comprueba reanudación y retorno
  al perfil sin desbordamiento horizontal.

- [x] **T15 — Documentar funcionamiento, resultados y límites.**

  Dependencias: T13 y T14.

  Resultado verificable. La documentación de perfil, visibilidad e Inicio
  explica las secciones y el comportamiento implementado. Roadmap y changelog
  registran el estado con enlaces a comprobaciones y límites.

- [x] **T16 — Obtener revisión técnica independiente del código.**

  Dependencias: T15.

  Resultado verificable. `technical-reviewer` revisa código, pruebas y evidencia
  contra el SDD aprobado. El informe y el tratamiento de hallazgos quedan
  registrados en estas tareas. Se corrigen los hallazgos críticos o altos y se
  comprueban y revisan de nuevo los cambios afectados.

- [x] **T17 — Presentar la feature para revisión final.**

  Dependencias: T16.

  Resultado verificable. El usuario recibe el resultado, la evidencia y los
  pendientes. Se registra con fecha su aprobación cuando la conceda y se cierra
  la feature con criterios comprobados y documentación vigente.

## 4. Cobertura de aceptación

| Criterio | Tareas que lo verifican |
| --- | --- |
| CA-01 | T08, T09, T12 y T14. |
| CA-02 | T03, T04, T05, T09, T10, T12 y T14. |
| CA-03 | T11, T12 y T14. |
| CA-04 | T01, T02, T05, T08, T10 y T12. |
| CA-05 | T02, T04, T07, T11 y T12. |
| CA-06 | T03, T04, T06 y T12. |

## 5. Aprobación de tareas e implementación — 2026-11-28

El usuario indicó «apruebo, marca e implementa». Se registra la aprobación de
las 17 tareas y la autorización para implementar y verificar FEAT-023. La
revisión final corresponde a T17.

## 6. Implementación y evidencia — 2026-11-28

El cuestionario, Mi perfil y las tarjetas de Inicio usan los guardados
individuales. La migración `profiles.0006` amplía las claves válidas sin
reescribir las filas anteriores. El contrato de perfil requiere la cabecera
actual para leer o escribir el perfil completo.

La [evidencia](../../../docs/evidence/FEAT-023/README.md) registra 318 pruebas
de perfiles en PostgreSQL, 7 pruebas específicas repetidas sobre el backend
final, los controles del backend y 359 pruebas frontend con build. Incluye
las capturas y el recorrido integrado con dos cuentas ficticias en Chromium
a 360 y 1280 px, con reanudación y editores separados. Se aplicó `profiles.0006`
en el entorno de desarrollo local. `migrate --check`, la ruta de Inicio y la
consulta de estado de sesión respondieron correctamente.

## 7. Revisión independiente de código y evidencia — 2026-11-28

`technical-reviewer` revisó la implementación frente al SDD con base
`36703f1` y distinguió el trabajo previo de FEAT-022. Contrastó la migración,
las rutas y servicios privados, el guardado y la reanudación del cuestionario,
los editores, Inicio y las proyecciones visibles. Leyó las pruebas de migración,
concurrencia, recuperación y privacidad e inspeccionó las cuatro capturas.

Informe: **sin hallazgos accionables ni bloqueos**. La revisión fue de lectura
y usó la evidencia de ejecución aportada por el implementador. T17 corresponde
a la revisión final del usuario.

## 8. Ajuste de Inicio — 2026-11-28

El usuario solicitó presentar Otros tratamientos solo en el Resumen de salud
de Inicio. Se retiró su tarjeta superior y la cuadrícula volvió a cuatro
tarjetas. T11 y T14 incorporan la aclaración. Pasaron 94 pruebas de frontend,
controles y build. Chromium comprobó el ajuste a 360 y 1280 px con datos
ficticios. [Evidencia](../../../docs/evidence/FEAT-023/README.md#ajuste-de-inicio).

`technical-reviewer` revisó el ajuste sin hallazgos de código. Indicó distinguir
la evidencia anterior de cinco tarjetas. El registro identifica ambas versiones
y enlaza la captura vigente.

## 9. Revisión final y cierre — 2026-11-28

El usuario solicitó cerrar las features y publicar sus cambios en GitHub.
Se registra la aprobación final de FEAT-023 y se completa T17. El cierre
incluye los pasos y editores separados, la conservación de las respuestas
anteriores y la ubicación de Otros tratamientos en el Resumen de salud de
Inicio. El usuario autorizó los commits y la publicación en la rama de
trabajo. [Evidencia](../../../docs/evidence/FEAT-023/README.md).
