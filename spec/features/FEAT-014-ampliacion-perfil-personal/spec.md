# FEAT-014 — Ampliación del perfil personal

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación y última actualización: 2026-11-11.
Autorización actual: Implementación autorizada por el usuario el 2026-11-11.
Aprobación del documento completo: Usuario, 2026-11-11; sección 11.
Decisiones de alcance confirmadas por el usuario: 2026-11-11; sección 9.

## 1. Problema y objetivo

MEDLINK permite guardar y editar el nombre para mostrar, nacimiento y
antecedentes declarados. El acceso a `/perfil` utiliza todavía el cuestionario
y su revisión: si el recorrido está incompleto, abre el siguiente paso pendiente.
La profesión declarada prevista en la misión aún no está disponible y la
presentación del perfil mantiene el estilo anterior al dashboard.

Ampliar el perfil propio con la profesión declarada y una vista general coherente
con el dashboard, desde la que se pueda consultar y editar cada sección.
Conservar los datos y el cuestionario opcional existentes, con acceso separado
para retomarlo. La profesión se gestiona solo desde Mi perfil.

## 2. Fuentes y comprobación de la base

- [Misión](../../constitution/mission.md#3-cuenta-perfil-y-participación): cuenta
  común, profesión declarada y control del titular.
- [Roadmap, fase 4](../../constitution/roadmap.md#fase-4--resumen-y-perfiles):
  perfil, resumen y capacidades pendientes de identificación, búsqueda y visibilidad.
- [Arquitectura](../../constitution/architecture.md),
  [stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): responsabilidades,
  referencia visual, privacidad y contratos existentes.
- [FEAT-004](../FEAT-004-navegacion-rutas/spec.md): navegación, sesión y enlaces directos.
- [FEAT-005](../FEAT-005-perfil-resumen-inicial/spec.md), su
  [plan](../FEAT-005-perfil-resumen-inicial/plan.md) y sus
  [tareas y cierre](../FEAT-005-perfil-resumen-inicial/tasks.md#15-revisión-final-y-cierre--2026-11-03):
  cuestionario opcional, edición, validaciones, guardado y recuperación.
- [FEAT-006](../FEAT-006-dashboard-inicio/spec.md): resumen propio, acceso al
  perfil, recordatorio y referencia visual. La extensión del estilo directamente
  en el proyecto está acordada en el [stack](../../constitution/tech-stack.md#2-frontend).
- [Funcionamiento del perfil](../../../docs/modules/profiles.md) y del
  [dashboard](../../../docs/modules/dashboard.md).
- [AGENTS.md](../../../AGENTS.md) y
  [guía de revisión técnica](../../../docs/development/technical-review.md):
  preparación, revisión y aprobaciones.

La inspección del código actual confirma lo siguiente:

| Base inspeccionada | Comportamiento existente relevante |
|---|---|
| [Pantalla del perfil](../../../src/frontend/src/features/profile/ProfilePage.tsx), [cliente](../../../src/frontend/src/features/profile/api.ts) y [coordinación](../../../src/frontend/src/features/profile/useProfile.ts) | Seis pasos y revisión; reanudación por avance; edición desde la revisión. No hay profesión. |
| [Navegación](../../../src/frontend/src/app/App.tsx) y [dashboard](../../../src/frontend/src/features/dashboard/DashboardPage.tsx) | `/perfil` tiene un contenedor distinto del dashboard; enlaces al perfil y ofrecimiento inicial coordinados con la sesión. |
| [Modelos](../../../src/backend/apps/profiles/models.py), [validación](../../../src/backend/apps/profiles/serializers.py), [servicios](../../../src/backend/apps/profiles/services.py) y [vistas](../../../src/backend/apps/profiles/views.py) | Perfil exclusivamente propio, guardado por paso, control de conflictos y avance. La profesión no forma parte de los datos persistidos ni del contrato. |
| [Pruebas backend](../../../src/backend/apps/profiles/tests/test_profile.py) y [frontend](../../../src/frontend/src/features/profile/ProfilePage.test.tsx) | Casos existentes de datos opcionales, guardado, reanudación, conflictos, ofrecimiento, sesión y aislamiento. Se consultaron como base; no se ejecutaron en esta preparación. |

## 3. Usuarios y alcance

El usuario de esta feature es el titular autenticado que consulta o modifica su
propio perfil, tanto si completó el cuestionario como si lo omitió o interrumpió.

El alcance incorpora:

- Mi perfil como vista general privada en `/perfil`, con edición por sección.
- Profesión como único dato nuevo, opcional y de texto libre.
- Presentación coherente con el dashboard implementado.
- Acceso separado al cuestionario existente, conservando preguntas, ofrecimiento
  único, omisión y reanudación.
- Ajuste de los accesos actuales al perfil desde el dashboard para distinguir
  consulta habitual y configuración pendiente.

Las decisiones de la sección 9 y las reglas y criterios del documento quedaron
aprobados con la especificación completa el 2026-11-11. Las confirmaciones
parciales conservan su registro; la aprobación completa está en la sección 11.

## 4. Información del perfil

### Datos existentes

Mi perfil muestra nombre para mostrar, nacimiento, alergias, condiciones,
medicamentos, otras terapias y grupo sanguíneo desde los mismos datos que
FEAT-005/006. Sus estados, límites, validaciones, procedencia y fechas conservan
las [reglas aprobadas de FEAT-005](../FEAT-005-perfil-resumen-inicial/spec.md#4-información-y-reglas).
El nombre sigue siendo opcional y no único. No se introducen otros datos
personales ni se exige completar los ausentes.

La vista general permite leer todas las entradas guardadas de cada sección;
el límite de tres entradas del dashboard no se traslada al perfil completo.
Se distinguen sin responder, desconocimiento y declaración negativa según el
tipo de dato. Se conserva la procedencia declarada y la última actualización
disponible, sin convertirla en fecha de diagnóstico ni verificación clínica.

### Profesión declarada

La profesión es opcional, de texto libre y se agrega, corrige o retira desde
Mi perfil. No se exige catálogo, respaldo documental ni verificación profesional,
y declarar una profesión no cambia roles ni permisos, conforme a la misión.

La validación del nuevo campo, aprobada con la especificación, establece:

- Un texto de hasta 100 caracteres después de recortar espacios externos,
  admitiendo Unicode. Se presenta como texto, sin formato enriquecido.
- Dejarlo vacío retira el valor; una cuenta existente comienza sin profesión
  informada. No se infiere desde el correo, documentos o antecedentes.
- Mostrar el valor guardado bajo «Profesión declarada» y su ausencia como
  «Sin informar». Conservar su procedencia y última actualización para consulta
  del titular, sin presentar el texto como acreditación.

El límite y los textos anteriores se aprobaron con la especificación completa;
no se atribuyen a las respuestas parciales anteriores del usuario.

## 5. Consulta, edición y configuración inicial

### Entrada y consulta

| Acceso | Comportamiento aprobado |
|---|---|
| `/perfil`, enlace directo, recarga o acceso habitual desde el dashboard | Abrir la vista general de lo guardado, independientemente del estado del cuestionario. No abrir automáticamente el siguiente paso pendiente. |
| «Ver perfil completo» y acceso habitual «Mi perfil» | Llevar a la vista general; presentar los datos y estados disponibles con acceso a edición. |
| Recordatorio del dashboard y acción de configurar o retomar desde Mi perfil | Abrir voluntariamente el cuestionario, con la reanudación aprobada en FEAT-005. |
| Ofrecimiento automático que todavía corresponda en el primer ingreso | Presentar el cuestionario existente una vez, conservando su registro explícito y las garantías vigentes. |

La vista general se ofrece también sin respuestas, con sus estados ausentes y
acciones para editar o iniciar la configuración. Consultarla no guarda datos,
no finaliza el cuestionario ni consume su ofrecimiento inicial. La presentación
del cuestionario y su registro se coordinan en su acceso separado.

Este último comportamiento adapta la entrada directa anterior: FEAT-005
registraba el ofrecimiento al abrir `/perfil` porque esa ruta presentaba el
cuestionario. Con la separación elegida, abrir la vista general no equivale a
haber recibido ese ofrecimiento. Las marcas ya guardadas se conservan.

### Edición por sección

- Cada sección ofrece una acción identificable para editar sus datos guardados.
  Nombre, nacimiento, profesión, alergias, condiciones y sangre se editan por
  separado. Medicamentos y otras terapias conservan sus respuestas independientes
  y su guardado conjunto existente.
- Editar una sección no obliga a recorrer otras preguntas. Guardar explícitamente
  confirma solo los datos de esa sección y vuelve a la vista general; cancelar
  regresa sin modificar lo guardado. No se introduce un guardado global del perfil.
- Si hay cambios pendientes al cancelar o navegar mediante la aplicación,
  conservar la elección entre guardarlos, descartarlos o seguir editando.
- Los guardados de datos ya incluidos en el cuestionario conservan sus reglas de
  avance de FEAT-005. Una edición no reabre un recorrido completado. Guardar o
  retirar profesión no cambia el estado ni el siguiente paso del cuestionario,
  porque ese campo no pertenece a su secuencia.
- Se preservan las garantías existentes de guardado, conflictos y recuperación.
  El éxito solo se comunica con confirmación; ante incertidumbre se consulta
  antes de permitir repetir. No se sobrescriben cambios concurrentes sin aviso.
- Los datos guardados se conservan tras recargar y volver a ingresar. Los
  borradores siguen las reglas existentes; no se promete recuperarlos después
  de cerrar el navegador.

### Cuestionario y dashboard

El cuestionario conserva sus seis pasos, preguntas amigables, guardado explícito,
omisión, finalización y reanudación. Profesión no se añade a sus preguntas.
El acceso separado debe admitir enlaces directos, recarga y navegación según
FEAT-004; su ruta concreta se definirá al preparar el plan.

Una cuenta pendiente, en curso u omitida tiene acceso a configurar o retomar.
Una cuenta completada mantiene edición desde Mi perfil sin exigir repetir el
recorrido. Consultar la vista general no altera el recordatorio del dashboard;
el recordatorio sigue dependiendo del estado del recorrido y no de haber
informado profesión o todos los datos opcionales.

El dashboard conserva sus antecedentes y comportamiento aprobados. Sus enlaces
distinguen la vista general del acceso a completar o retomar; no se añade
profesión a sus tarjetas ni una segunda copia editable del perfil.

## 6. Privacidad, fallos y presentación

- La lectura y escritura se autorizan en backend por sesión y titularidad. El
  carácter privado de los datos se mantiene también para profesión; otra cuenta
  o una profesión declarada no concede acceso adicional.
- Se conservan las garantías de sesión, CSRF, retirada de datos y descarte de
  respuestas obsoletas de FEAT-004/005. Un fallo de lectura muestra recuperación
  explícita y no se representa como perfil vacío.
- Editar el perfil no modifica documentos, extracciones ni resultados confirmados
  del historial; la procedencia declarada no se convierte en documental.
- No incluir información privada en URL, logs o almacenamiento persistente del
  navegador. No incorporar datos reales en la futura evidencia de desarrollo.
- Extender al perfil la referencia visual del dashboard según el stack aprobado,
  con títulos, controles y estados en español. La composición concreta se
  resolverá en diseño técnico e implementación autorizados.
- Mantener lectura completa de textos, adaptación a 360 y 1280 px, etiquetas,
  foco y navegación por teclado; diferenciar carga, ausencia, fallo y guardado.
  La validación de otros entornos conserva el diferimiento del roadmap.

## 7. Fuera de alcance

- Búsqueda, identificación de resultados y consulta de perfiles ajenos,
  configuración de visibilidad y vista previa ajena.
- Compartición de documentos, permisos de aporte y aceptación de informes.
- Integración de extracciones con el resumen, nuevos campos clínicos o inferencias médicas.
- Avatar, biografía, ubicación, nuevos identificadores personales y cálculo de edad.
- Cambios al registro, identidad de acceso, roles o acreditación profesional.
- Nuevas preguntas del cuestionario o reformulación del dashboard, documentos e historial.
- Despliegue, eliminación de cuentas o documentos y migraciones destructivas.

## 8. Criterios de aceptación

| ID | Resultado comprobable aprobado |
|---|---|
| CA-01 | El titular abre `/perfil` desde el dashboard, por enlace directo o tras recargar y obtiene la vista general para un recorrido pendiente, en curso, omitido o completado. Se conserva el control de sesión y la navegación de FEAT-004. |
| CA-02 | La vista general presenta todos los datos y entradas guardados, con sus estados, procedencia y actualización disponibles; no pierde ni inventa respuestas. Consultar conserva las respuestas, el avance y el ofrecimiento inicial. |
| CA-03 | El titular puede agregar, corregir y retirar profesión como texto libre opcional. Se admiten Unicode y hasta 100 caracteres tras recortar espacios externos; el exceso se rechaza sin modificar lo guardado. La profesión permanece como dato declarado sin acreditación ni privilegios y no se deduce de otras fuentes. |
| CA-04 | La edición por sección permite guardar y volver a la vista general sin recorrer las otras preguntas; cancelar conserva lo guardado y los cambios pendientes exigen decisión explícita. Tratamientos mantiene el guardado conjunto y las respuestas independientes existentes. |
| CA-05 | Profesión solo se ofrece desde Mi perfil y no altera el estado o posición del cuestionario. Los guardados de secciones existentes conservan las reglas de avance previas y nunca reabren un recorrido completado. |
| CA-06 | El cuestionario mantiene los seis pasos y sus reglas. El primer ofrecimiento se presenta una sola vez y las cuentas ya ofrecidas no lo reciben de nuevo. Desde el recordatorio y Mi perfil se puede iniciar o retomar voluntariamente por el acceso separado. |
| CA-07 | Las cuentas existentes conservan respuestas, avance y marcas de ofrecimiento; comienzan sin profesión y no necesitan rellenarla ni repetir la configuración. Los datos guardados sobreviven a recarga y nuevo ingreso. |
| CA-08 | Un fallo de guardado no produce un mensaje de éxito ni cambios parciales. Las respuestas inciertas y conflictos se recuperan conforme a las garantías existentes sin reenvío automático ni sobrescritura silenciosa. |
| CA-09 | El backend limita lectura y escritura al titular y aplica las validaciones. Se conservan sesión y CSRF, aislamiento entre cuentas y retirada de datos ante cierre, vencimiento o cambio de cuenta, incluidas respuestas tardías. |
| CA-10 | El dashboard sigue mostrando los mismos antecedentes guardados y su recordatorio depende del estado del recorrido. Los enlaces distinguen consultar perfil de configurar o retomar; profesión no añade tarjetas ni exigencias de completar. No se modifican documentos, extracciones o historial. |
| CA-11 | Vista general, edición y cuestionario presentan estilo coherente con el dashboard, estados de carga y fallo comprensibles, textos largos legibles y uso por teclado, sin desbordamiento a 360 y 1280 px en el entorno disponible. |
| CA-12 | Documentación y evidencia de una futura implementación describen el funcionamiento y sus límites. Antes de implementar se completan las etapas SDD y su revisión independiente; el cierre exige verificación y revisión final del usuario. |

Los criterios quedaron aprobados con la especificación completa. La evidencia
de la implementación posterior se registra en las tareas, sección 12.

## 9. Decisiones confirmadas — 2026-11-11

Las cuatro consultas se presentaron con alternativas, consecuencias y recomendación.
El usuario respondió expresamente:

| ID | Decisión | Respuesta del usuario |
|---|---|---|
| Q01 | Profesión es el único dato nuevo de esta ampliación. Los datos para distinguir resultados de búsqueda se resolverán en su feature. | «Solo profesión (recomendado)». |
| Q02 | Profesión de texto libre y opcional, sin catálogo cerrado. | «Texto libre opcional (recomendado)». |
| Q03 | Mi perfil abre una vista general con edición por sección; conserva una acción separada para retomar el cuestionario pendiente. | «Vista general y edición por sección (recomendado)». |
| Q04 | Profesión se gestiona solo desde Mi perfil y no se añade a la configuración inicial. | «Solo desde Mi perfil (recomendado)». |

Se incorporaron como confirmaciones parciales de alcance, sin aprobar por sí
solas el documento completo ni etapas posteriores. La aprobación posterior del
documento se registra en la sección 11.

No se ha identificado una tecnología o herramienta nueva necesaria para definir
esta capacidad. Rutas concretas del cuestionario, contratos, persistencia,
dependencias y mecanismos se tratarán en el plan posterior, cuando esté autorizado.

## 10. Registro de preparación y siguientes etapas

El usuario solicita trabajar en la primera feature de la división propuesta y
autoriza exclusivamente preparar `spec.md`, revisar fuentes y hacer las preguntas
necesarias. Se asigna FEAT-014 al entrar formalmente en SDD. Las respuestas
posteriores se incorporan a alcance, recorrido, reglas y criterios sin aprobar
por inferencia el resto del documento.

La revisión realizada en esta etapa es lectura de constitución, SDD previos,
documentación, código y pruebas existentes; no representa una ejecución de la
aplicación ni una revisión técnica independiente.

La preparación inicial se limitó a `spec.md`, sin plan ni tareas. La revisión
técnica independiente del SDD completo se realizará cuando existan los tres
documentos y antes de solicitar aprobación humana para implementar, conforme
a la guía del proyecto.

Comprobación documental del 2026-11-11: cinco Markdown en UTF-8/LF y sin espacios
finales, 228 enlaces locales y 51 anclas válidos; doce criterios consecutivos,
cuatro decisiones registradas y solo `spec.md` en la nueva carpeta. Se revisaron
el diff y la coherencia de los estados; `git diff --check` correcto. No se
ejecutaron pruebas de aplicación por este cambio exclusivamente documental.

## 11. Aprobación y preparación del plan — 2026-11-11

El usuario indica «Spec.md queda aprobado. Ahora prepara plan.md». Se registra
la aprobación expresa de la especificación completa, incluidas las reglas del
nuevo campo y CA-01–CA-12. Autoriza preparar únicamente una hoja de ruta técnica
de alto nivel, previa consulta de decisiones técnicas relevantes todavía no
definidas y revisión de redundancia con esta especificación.

No autoriza generar `tasks.md` ni implementar código. La aprobación no acredita
ejecución ni cumplimiento de los criterios y no aprueba anticipadamente el plan.

## 12. Decisión técnica confirmada antes del plan — 2026-11-11

Antes de redactar el plan se consultó dónde persistir profesión y cómo darle
control de conflictos sin convertirla en paso del cuestionario. Se comparó
ampliar el perfil y reutilizar las versiones por sección con crear un modelo
exclusivo de profesión y su control propio. Se explicó que la versión compara
el estado leído antes de guardar para evitar sobrescrituras entre vistas y que
ambas alternativas requieren una migración que conserve los datos existentes.

El usuario eligió «Ampliar el perfil y reutilizar versiones por sección
(recomendado)». Se confirma añadir el dato al perfil actual y reutilizar su
control de versiones, separando las secciones editables de los seis pasos del
cuestionario. Los detalles de esta decisión se desarrollan en el
[plan técnico](plan.md), aprobado posteriormente el mismo día.
La confirmación no cambia el alcance funcional aprobado ni autoriza tareas o
implementación.

## 13. Plan aprobado y preparación de tareas — 2026-11-11

El usuario indica «Plan.md queda aprobado. Ahora crea tasks.md a partir
exclusivamente de spec.md y plan.md». Aprueba el plan completo y autoriza solo
el desglose de implementación en tareas pequeñas, ordenadas, verificables y con
resultado observable, sin decisiones nuevas. Si se descubre una decisión
necesaria ausente, corresponde detenerse y consultarla.

Se preparan las [tareas](tasks.md) desde las dos fuentes aprobadas. La solicitud
no aprueba el desglose por anticipado ni autoriza implementar código.

Preparadas 44 tareas pendientes con resultados observables, dependencias y
cobertura de los doce criterios. La revisión independiente del SDD completo
no encontró hallazgos ni decisiones necesarias ausentes; informe en el plan,
sección 6. Las tareas siguen en borrador para aprobación humana.

## 14. Aprobación de tareas e implementación — 2026-11-11

El usuario indica «feat014 aprobada, marcala e implemetnala». Aprueba las tareas
y autoriza implementar el SDD completo, después de su revisión independiente sin
hallazgos. La implementación y evidencia se registran en [tasks.md](tasks.md),
sin atribuir a esta autorización una aprobación final ni cierre de la feature.

## Cierre aprobado — 2026-11-11

El usuario solicita marcar la feature y crear los commits después de su entrega.
Revisión final y cierre de FEAT-014 aprobados; 44/44 tareas completadas, con
verificación y revisión independiente registradas en [tasks.md](tasks.md#15-revisión-final-y-cierre--2026-11-11).
Se autoriza crear commits locales; publicación e integración requieren su autorización.
