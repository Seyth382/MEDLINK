# FEAT-023 — Medicamentos y otros tratamientos por separado

Estado del documento: Especificación aprobada.
Fecha de preparación y solicitud del usuario: 2026-11-28.
Aprobación de la especificación: Usuario, 2026-11-28. Véase sección 6.
Revisión final y cierre: Usuario, 2026-11-28. [Registro](tasks.md#9-revisión-final-y-cierre--2026-11-28).

## 1. Problema y objetivo

El cuestionario presenta Medicamentos y Otros tratamientos dentro de un solo
paso. Mi perfil los agrupa en una fila con un único editor y la tarjeta de
Medicamentos de Inicio abre ese editor conjunto. Las dos listas ya almacenan
respuestas distintas. El usuario solicita que esa separación también se vea
al responder el cuestionario, consultar y editar el perfil y navegar desde Inicio.

Cada titular podrá encontrar, responder y editar cada tema en su propio lugar.
La captura adjunta muestra la agrupación que motivó la solicitud.

## 2. Alcance

| Superficie | Comportamiento |
| --- | --- |
| Cuestionario de configuración | Dos pasos consecutivos con preguntas propias. «¿Tomas algún medicamento actualmente?» va antes de «¿Sigues algún otro tratamiento o terapia?». Cada paso ofrece sus propias opciones de guardar o responder después. |
| Revisión del cuestionario | Dos filas con la respuesta guardada y un acceso para corregir cada una. |
| Mi perfil | Dos filas en Antecedentes de salud. «Editar medicamentos» y «Editar otros tratamientos» abren sus editores respectivos. |
| Inicio | La tarjeta completa de Medicamentos abre su editor y toma el color de su icono al pasar el cursor o recibir foco. Su recuento corresponde a esa categoría. Otros tratamientos aparece en el Resumen de salud, que muestra ambas listas por separado. |
| Visibilidad y consulta de perfiles | Las etiquetas identifican las dos categorías. Cada categoría se muestra a otras cuentas únicamente cuando el titular habilita su visibilidad. |

Los tratamientos declarados individualmente se consultan en el perfil. Las
agrupaciones de documentos por tratamiento se administran en Historial.

## 3. Guardado, continuidad y permisos

- Cada categoría tiene una lista y un estado propios. Se distinguen sin
  responder, desconocido, declaración de ausencia y entradas informadas. Las
  respuestas son declaradas por el titular.
- Guardar, omitir o descartar cambios de una categoría afecta únicamente a esa
  categoría. El avance del cuestionario se confirma al guardar el paso. Los
  errores permiten recuperar o reintentar con las reglas vigentes de perfiles.
- Los datos existentes conservan su categoría, estado, entradas, orden,
  procedencia, marcas de actualización y preferencias de visibilidad. Editar
  una categoría actualiza la información y la revisión de esa categoría.
- Un cuestionario en curso se retoma después del último paso guardado. Si el
  último paso guardado pertenece al cuestionario anterior y era el paso
  combinado, el punto de reanudación es Grupo sanguíneo. El titular puede volver
  a cualquiera de los dos pasos. Si ya guardó Grupo sanguíneo, retoma en la
  revisión. Una configuración completada conserva su estado y el titular
  puede editar desde Mi perfil. El ofrecimiento inicial sigue siendo único por
  cuenta.
- Dos editores de Mi perfil abiertos para categorías diferentes pueden guardar
  ambas respuestas. Si editan la misma categoría, el editor desactualizado debe
  recuperar el estado vigente antes de guardar. La escritura requiere sesión del
  titular.

## 4. Criterios de aceptación

| ID | Resultado verificable |
| --- | --- |
| CA-01 | El cuestionario presenta Medicamentos y Otros tratamientos como pasos consecutivos. Guardar Medicamentos y responder después Otros tratamientos conserva la primera respuesta y el estado previo de la segunda. Al retomar tras guardar Medicamentos, se abre Otros tratamientos. |
| CA-02 | Mi perfil y la revisión del cuestionario muestran dos filas. Cada editor abre solo su categoría y guardar modifica solo su respuesta, entradas y metadatos. |
| CA-03 | Inicio tiene cuatro tarjetas superiores. Medicamentos abre su editor con cursor, teclado o toque y usa el color de su icono en cursor y foco. Otros tratamientos aparece únicamente en el Resumen de salud de Inicio, donde ambas listas se identifican por separado. Se verifica la presentación en escritorio y móvil sin desbordamiento horizontal. |
| CA-04 | Un perfil anterior puede consultar y editar ambas respuestas con sus datos y procedencia. El cuestionario anterior en curso retoma en el punto previsto, incluso si ya había guardado el paso combinado. Una cuenta que completó la configuración puede editar ambas filas desde el perfil. |
| CA-05 | Con dos cuentas ficticias se comprueba que la segunda ve solo la categoría que el titular habilitó, en ambas combinaciones, y carece de acceso a los editores privados de la primera. |
| CA-06 | Dos ediciones concurrentes de categorías distintas conservan ambas respuestas. Dos ediciones de la misma categoría detectan el conflicto y conservan el último guardado confirmado. |

## 5. Referencias

- [Misión](../../constitution/mission.md), [arquitectura](../../constitution/architecture.md)
  y [convenciones](../../constitution/conventions.md).
- [FEAT-005 — Configuración inicial del perfil](../FEAT-005-perfil-resumen-inicial/spec.md)
  y su [plan](../FEAT-005-perfil-resumen-inicial/plan.md), donde se define el
  paso conjunto y el guardado por paso.
- [Perfil y visibilidad](../../../docs/modules/profiles.md) y [dashboard](../../../docs/modules/dashboard.md).
- [Tarjetas navegables de Inicio](../FEAT-022-ventana-examenes/tasks.md#9-tarjetas-navegables-de-inicio--2026-11-28).

## 6. Aprobación de la especificación — 2026-11-28

El usuario respondió «continua» tras recibir el borrador y la indicación de
que su aprobación habilitaba preparar el plan técnico. Se registra la aprobación
de la especificación y el avance a la [preparación del plan](plan.md).

## 7. Ajuste de Inicio — 2026-11-28

En la revisión de la implementación, el usuario solicitó retirar Otros
tratamientos de las tarjetas superiores y conservarlo en el Resumen de salud.
La sección 2 y CA-03 incorporan esa indicación.
