# FEAT-020 — Avatar de perfil elegible

Estado: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-17.
Aprobación del documento completo: Usuario, 2026-11-17; sección 8.
Revisión final y cierre aprobados por el usuario el 2026-11-23; tasks.md §14.

## 1. Problema y objetivo

El acceso a «Mi perfil» en la cabecera del dashboard utiliza una silueta fija.
El usuario solicita una personita que pueda elegir entre cuatro variantes:
hombre, mujer, doctor y doctora.

Permitir personalizar ese acceso con una elección reconocible y conservada
por cuenta. Continúa el pulido previo a Soporte y Administración; no implica
el cierre de FEAT-019 ni reabre features completadas.

## 2. Fuentes y base inspeccionada

- [Misión](../../constitution/mission.md),
  [arquitectura](../../constitution/architecture.md) y
  [convenciones](../../constitution/conventions.md).
- [FEAT-019](../FEAT-019-busqueda-header/spec.md), su plan y sus tareas:
  búsqueda y pulido del header ya disponibles; cierre aprobado el 2026-11-23.
- [Funcionamiento de perfiles](../../../docs/modules/profiles.md).
- [DashboardPage.tsx](../../../src/frontend/src/features/dashboard/DashboardPage.tsx):
  `ProfileIcon` dibuja cabeza y hombros mediante SVG; el enlace circular
  conserva el destino `/perfil` y el nombre accesible «Mi perfil».
- [Modelo de perfiles](../../../src/backend/apps/profiles/models.py):
  no existe preferencia de avatar. Profesión es información declarada
  independiente y no concede permisos.

Inspección por lectura; no se ejecutaron pruebas de aplicación en esta etapa.

## 3. Solicitud confirmada

El 2026-11-17 el usuario solicita poder elegir una personita para el icono de
perfil del header, con variantes hombre, mujer, doctor y doctora.
La ubicación del selector, persistencia y reglas siguientes se propusieron
después; su aprobación completa se registra en la sección 8.

## 4. Alcance y reglas propuestas

- Ofrecer cuatro ilustraciones coherentes entre sí, etiquetadas «Hombre»,
  «Mujer», «Doctor» y «Doctora», distinguibles al tamaño del acceso circular.
  Doctor y doctora incorporan indumentaria médica reconocible.
- Añadir en «Mi perfil» un selector con vista previa, elección única,
  acción explícita de guardar y posibilidad de cancelar. El acceso del header
  sigue abriendo «Mi perfil».
- Guardar la elección como preferencia de la cuenta en el backend para
  recuperarla al recargar, volver a entrar o usar otro navegador. No deducirla
  del nombre, nacimiento, profesión ni de otro dato personal.
- Mantener la silueta neutra actual mientras no haya elección y permitir
  restablecerla mediante «Usar icono predeterminado». No asignar una variante
  de hombre o mujer automáticamente a cuentas nuevas o existentes.
- Cualquier titular puede elegir cualquiera de las cuatro variantes. Es una
  preferencia visual: no registra género, cambia profesión ni acredita
  credenciales; tampoco modifica roles, visibilidad o permisos. Presentar junto
  al selector una ayuda breve que explique su carácter visual.
- Solo la cuenta autenticada puede consultar y modificar su preferencia privada;
  el backend valida la opción y la titularidad. No aceptar archivos subidos,
  enlaces externos ni valores fuera del catálogo.
- La previsualización puede cambiar antes de guardar; el header muestra la
  elección confirmada. Un fallo no se anuncia como éxito. Ante resultado
  incierto, consultar el estado guardado antes de permitir otro envío; no
  reenviar automáticamente. Un cambio concurrente se informa y permite revisar
  la elección vigente antes de volver a guardar.
- El selector distingue carga, datos disponibles, guardado y error recuperable.
  Una lectura fallida no se representa como ausencia de elección guardada.
- Los cambios sin guardar siguen el recorrido existente de guardar, descartar
  o seguir editando. Cambio de cuenta, cierre de sesión y respuestas tardías
  no trasladan elección ni borrador a otra persona.
- Mantener uso con teclado, etiquetas, selección anunciada y foco visible.
  En el header el dibujo es decorativo dentro del enlace «Mi perfil», también
  durante los bloqueos existentes; no sustituye su nombre accesible.
- Verificar selector y header a 360 y 1280 px sin desbordamiento ni pérdida de
  acceso a búsqueda, menú y cierre de sesión.

## 5. Fuera de alcance

Fotografías, editor de personajes, variantes adicionales, elección automática
por datos personales, avatares de perfiles ajenos o resultados de búsqueda,
nuevo paso obligatorio en registro/cuestionario, acreditación profesional,
cambios médicos o de permisos, Soporte y Administración y despliegue.
Los contratos, almacenamiento concreto y recursos gráficos se resolverán en
el plan posterior a la aprobación de esta especificación.

## 6. Criterios de aceptación propuestos

| ID | Resultado verificable |
|---|---|
| CA-01 | «Mi perfil» permite previsualizar y elegir Hombre, Mujer, Doctor o Doctora, guardar o cancelar y restablecer el icono predeterminado. |
| CA-02 | Guardar correctamente cambia el dibujo del header; recargar o volver a entrar recupera la elección de la misma cuenta. Sin elección se conserva la silueta neutra. |
| CA-03 | La elección es independiente de profesión y datos personales, no modifica permisos y se explica como preferencia visual sin acreditación. |
| CA-04 | El backend rechaza opciones inválidas, escrituras sin sesión/CSRF y modificación de otra cuenta; consultar no cambia el perfil ni el avance del cuestionario. |
| CA-05 | Cancelación, cambios sin guardar, fallos, respuesta incierta y conflicto concurrente conservan estados veraces y recuperación explícita, sin sobrescritura silenciosa ni reenvío automático. |
| CA-06 | Cambiar de cuenta o cerrar sesión retira el estado anterior; respuestas tardías no restauran su avatar o borrador en la nueva cuenta. |
| CA-07 | Selector y acceso conservan etiquetas, teclado y foco; a 360 y 1280 px las cuatro opciones se reconocen y los controles del header permanecen utilizables. |

## 7. Siguiente etapa

La especificación, el [plan técnico](plan.md) y las [16 tareas](tasks.md) están
aprobados, con revisión independiente del SDD completo sin hallazgos.
Implementación y verificaciones completadas; evidencia y revisión técnica en
tasks.md. Revisión final y cierre aprobados por el usuario el 2026-11-23,
con 16/16 tareas completadas; registro en tasks.md §14.

## 8. Aprobación y autorización del plan — 2026-11-17

El usuario responde «si» a la pregunta «¿Apruebas esta propuesta para continuar
con el plan?», después de recibir el enlace y resumen de la especificación.
Se registra aprobación completa, incluidas las reglas y los siete criterios,
y autorización exclusiva para preparar `plan.md`. Los títulos que mencionan
propuestas conservan el contexto de preparación. No se aprueban por inferencia
el plan posterior, las tareas ni la implementación.
