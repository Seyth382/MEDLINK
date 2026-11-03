# FEAT-005 — Configuración inicial del perfil

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación: 2026-11-02.
Última actualización: 2026-11-03.
Aprobación del documento completo: Usuario, 2026-11-02.
Autorización de implementación: Spec, plan y tareas aprobados; implementar y verificar
FEAT-005 por instrucción expresa del usuario, 2026-11-02.
Confirmaciones parciales del usuario, 2026-11-02: nombre para mostrar y
configuración que puede omitirse y completarse después.
Requisito de presentación confirmado después, 2026-11-02: todas las preguntas
deben presentarse de forma amigable.
Aceptación posterior de la propuesta de preguntas y presentación: Usuario,
2026-11-02; alcance de esta aceptación parcial en sección 8.
Separación confirmada por el usuario, 2026-11-02: el dashboard principal se
especificará en otra feature; FEAT-005 cubre cuestionario y gestión del perfil.
Reglas aceptadas después, 2026-11-02: guardado por paso, límites propuestos,
privacidad inicial y reanudación en el siguiente paso al último guardado.
Primer ingreso aclarado: ofrecimiento automático único; omitir impide repetirlo
y el recordatorio para completar perfil corresponde al futuro dashboard.

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Problema y objetivo

Después de crear una cuenta e ingresar, el usuario llega a un inicio que solo
muestra su identidad de acceso. Falta un recorrido que le permita presentarse,
ingresar sus antecedentes y retomarlos o corregirlos después.

Se configurará el perfil mediante un cuestionario breve y opcional,
con revisión de respuestas y edición posterior dentro del mismo recorrido.
El cuestionario y la edición posterior trabajan sobre los mismos datos;
no se mantiene una segunda copia de respuestas para un futuro dashboard.
Su contenido, distribución y presentación se definirán en otra feature.

## 2. Fuentes y base existente

- [Misión](../../constitution/mission.md): perfil, resumen, procedencia y control
  del titular y aclaraciones parciales de esta feature del 2026-11-02.
- [Roadmap](../../constitution/roadmap.md): permite perfil tras identidad;
  esta feature prepara el siguiente recorrido antes de documentos.
- [Arquitectura](../../constitution/architecture.md),
  [stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): frontend separado, sesiones,
  autorización en backend, persistencia, valores ausentes y protección de datos.
- [FEAT-003](../FEAT-003-identidad-acceso/spec.md): registro sin inicio automático,
  sesiones, CSRF y errores. Conserva su cierre aprobado.
- [FEAT-004](../FEAT-004-navegacion-rutas/spec.md): rutas, enlaces directos,
  retirada de datos privados y recuperación de sesión. Integrada en `main`
  mediante PR #3; revisión final y cierre aprobados el 2026-11-03.
- [Aplicación actual](../../../src/frontend/src/app/App.tsx) y
  [rutas backend](../../../src/backend/config/urls.py): solo acceso e inicio básico;
  todavía no hay perfil ni resumen implementados.
- [AGENTS.md](../../../AGENTS.md): etapas, revisiones y aprobaciones SDD.

La base se comprobó por lectura. Esta preparación no acredita ejecución ni
pruebas nuevas de la aplicación.

## 3. Alcance y recorrido

Las reglas y criterios del documento quedaron aprobados con la especificación
completa el 2026-11-02. Las confirmaciones parciales y revisiones anteriores se
conservan como antecedentes; no describen el estado de aprobación actual.

1. Crear cuenta y después iniciar sesión explícitamente, conservando FEAT-003.
2. Ofrecer automáticamente la configuración solo en el primer ingreso
   autenticado. Para las cuentas existentes, se considera su primer ingreso
   después de incorporar esta funcionalidad. El ofrecimiento queda registrado
   por cuenta y no se repite en ingresos posteriores, aunque no se guardara
   ninguna respuesta; se puede volver voluntariamente desde el acceso al perfil.
3. Recorrer nombre, nacimiento, alergias, condiciones, medicamentos/otros
   tratamientos, grupo sanguíneo y revisión. Medicamentos y otros tratamientos
   comparten un paso con preguntas y respuestas independientes.
   Cada paso permite guardar explícitamente y continuar o saltar sin responder.
4. Poder omitir el recorrido completo y volver al inicio básico existente.
   El avance ya guardado se conserva.
5. Consultar y editar las respuestas desde `/perfil` en cualquier momento. El
   inicio básico solo incorpora un enlace para completar o editar el perfil;
   no incorpora tarjetas de salud ni diseño de dashboard.

| Ruta de interfaz | Comportamiento |
|---|---|
| `/inicio` | Inicio básico de FEAT-004. Si aún no se registró el ofrecimiento inicial, lo coordina y dirige a `/perfil` una vez. En ingresos posteriores conserva el inicio básico y el enlace voluntario al perfil, incluso si quedó pendiente, en curso u omitido. |
| `/perfil` | Cuestionario y edición de los mismos datos, con pasos y revisión. Admite enlace directo y recarga tras comprobar sesión. |

Omitir evita volver a imponer el cuestionario en ingresos posteriores. Si se
interrumpe un recorrido iniciado, se puede volver al inicio y retomarlo desde allí.
El futuro dashboard mostrará a las cuentas que omitieron el recorrido un mensaje
para completarlo, con acceso voluntario al perfil y sin abrir el cuestionario
automáticamente. Ese mensaje se implementará en la feature del dashboard;
FEAT-005 conserva únicamente el acceso mínimo desde el inicio básico.
No se cambia el ingreso por correo ni se crea un identificador público único.
Las redirecciones automáticas sustituyen historial para evitar bucles; los
enlaces ordinarios conservan Atrás/Adelante conforme a FEAT-004.

## 4. Información y reglas

### Datos del perfil

| Información | Contenido inicial y validación |
|---|---|
| Nombre para mostrar | Opcional, de 1 a 80 caracteres después de recortar espacios externos cuando se informa; admite Unicode. Vaciarlo retira el nombre guardado. No necesita ser único ni acredita identidad legal. |
| Fecha de nacimiento | Opcional; fecha de calendario válida, sin fechas futuras. Se guarda la fecha, sin almacenar una edad fija. El cálculo y la presentación de edad en el dashboard quedan para su futura feature. Su ingreso no cambia las reglas de registro de cuentas. |
| Alergias | Estado de respuesta y, cuando corresponde, lista de descripciones declaradas. |
| Enfermedades o condiciones de salud | Estado de respuesta y lista de descripciones declaradas. No se exige diagnóstico, código ni documento de respaldo. |
| Medicamentos actuales | Estado de respuesta y lista de nombres o descripciones declaradas. Texto libre; no exige dosis o frecuencia para comenzar ni las calcula. |
| Otros tratamientos o terapias actuales | Estado de respuesta y lista de descripciones declaradas, independiente de medicamentos. No se recomiendan tratamientos ni se infiere vigencia desde otras fuentes. |
| Grupo sanguíneo | Opcional y declarado. Permite elegir A+, A−, B+, B−, AB+, AB−, O+ u O− solo si se conoce, con alternativas de desconocimiento y respuesta posterior. No se deduce de otros datos ni se presenta como verificado. |

Para cada una de las cuatro secciones con listas (alergias, condiciones,
medicamentos y otros tratamientos) se distinguen cuatro estados: **sin responder**,
**no lo sé**, **declaro no tener** e **información ingresada**. El último requiere
al menos una entrada. Se admiten hasta 20 entradas por sección, de 1 a 200
caracteres cada una tras recortar espacios externos. No se admiten estados
negativos junto con entradas; cambiar de estado con entradas requiere confirmar
que se retiran del perfil actual.

Las respuestas de medicamentos y otros tratamientos son independientes: indicar
que no se toman medicamentos no borra ni niega terapias. Para grupo sanguíneo
solo hay sin responder, desconocido o valor informado; no existe «declaro no
tener». La fecha de nacimiento puede quedar sin informar o contener una fecha
válida. Al editar se pueden retirar explícitamente fecha o grupo informado.

Saltar una pregunta sin respuesta conserva «sin responder». Saltar una pregunta
ya guardada conserva su contenido; no equivale a borrarlo. Un nombre ausente
permanece ausente y no se completa con el correo ni con un valor inventado.

Los datos se muestran como declarados por el usuario, con su última actualización
por sección y las del nombre y nacimiento cuando existan. No se presentan como información
verificada por MEDLINK ni como extracción de un documento. La fecha de edición
no se interpreta como fecha de diagnóstico o inicio del tratamiento.

### Guardado, avance y edición

El usuario aceptó la propuesta de guardado por paso, conservación de avances,
cambios pendientes y finalización, junto con el ajuste de reanudación, el
2026-11-02. Los mecanismos técnicos se concretarán en el plan.

- Todos los campos pueden quedar sin responder, incluido el nombre. Finalizar
  significa terminar el recorrido, no declarar que la información esté completa.
- El avance distingue pendiente, en curso, omitida y completada; es independiente
  del contenido de salud. El primer guardado de cualquier paso registra el inicio; omitir o
  finalizar registra la elección correspondiente de forma persistente.
- El registro del ofrecimiento inicial es independiente de las respuestas y
  del avance. Se conserva aunque se abandone antes de guardar u omitir; en ese
  caso no se vuelve a abrir automáticamente. Registrar ese ofrecimiento no
  crea respuestas médicas ni marca el recorrido como completado.
- El plan coordinará el ofrecimiento único con una operación explícita,
  autenticada, protegida por CSRF e idempotente por cuenta. Las consultas de
  lectura no modifican este estado. Si no se puede comprobar o registrar,
  se informa la incertidumbre y se permite reintentar; no se comunica éxito
  ni se entra en bucles de redirección. No se guarda contenido médico en esa
  operación ni se reenvían escrituras automáticamente.
- Cada paso tiene guardado explícito. Los datos de ese paso y el avance asociado
  se confirman juntos; no se comunica éxito ni se avanza como guardado ante fallo.
  Las respuestas guardadas ya forman parte del perfil; la revisión final permite
  corregirlas y terminar el recorrido, sin una segunda aceptación clínica.
- «Guardar y continuar» valida y guarda únicamente el paso actual antes de
  avanzar; escribir por sí solo no guarda. Durante el envío se evita el doble
  envío y se informa que el guardado está pendiente.
- «Responder después» salta el paso sin modificar respuestas ya guardadas. Si
  hay cambios locales, se ofrece guardarlos, descartarlos o seguir editando
  antes de salir; descartar conserva la versión previamente guardada.
- «Omitir por ahora» interrumpe el recorrido y registra la omisión si todavía
  no estaba completado, conservando todos los pasos guardados. Si quedan cambios locales se aplica
  la misma decisión explícita. No se trata como un borrado del perfil.
- Al editar un perfil ya completado, salir u omitir una pregunta conserva el
  estado completado y los datos previamente guardados.
- «Finalizar» registra el fin del recorrido y vuelve al inicio básico existente,
  incluso con campos sin responder. Cualquier cambio pendiente debe guardarse
  o descartarse explícitamente antes; no equivale a guardar todos los pasos
  sin revisar ni a declarar ausencia de antecedentes.
- Los pasos guardados sobreviven a recarga, salida e ingreso posterior. Los
  cambios sin guardar se identifican como tales; la navegación ofrecida por la
  aplicación permite guardarlos, descartarlos explícitamente o seguir editando.
  No se promete conservar borradores locales después de cerrar el navegador.
- Al retomar se recuperan las respuestas confirmadas y se continúa en el
  siguiente paso al último guardado del recorrido, permitiendo revisar los
  anteriores. Si el último paso de preguntas ya se guardó, se abre la revisión;
  si no hay ninguno guardado, se empieza por el primero. Los saltos sin guardado
  no modifican esta posición; nunca se vuelve a enviar una escritura al retomar.
  En un perfil completado se abre la revisión con acceso a la pregunta elegida.
- No hay reenvíos automáticos de escrituras. Ante respuesta incierta, consultar
  el estado persistido antes de permitir repetir o continuar como guardado.
- Desde `/perfil` se puede agregar, corregir o retirar entradas del perfil
  actual y cambiar su estado de respuesta de forma explícita. No se modifica
  por ello un documento, un informe aceptado ni el historial de otras features.
- Dos vistas con ediciones concurrentes no deben sobrescribir cambios sin aviso.
  La vista desactualizada ofrece recuperar el estado vigente antes de guardar;
  el mecanismo y contrato se concretarán en el plan.

### Consulta del perfil, privacidad y sesión

- La revisión dentro de `/perfil` permite consultar las respuestas guardadas,
  procedencia y última actualización, diferenciando estados ausentes,
  desconocidos y negativos. También permite volver al paso que se quiera editar.
- `/inicio` conserva identidad, cierre de sesión y comportamiento básico de
  FEAT-004, con el enlace necesario para completar o editar el perfil. El
  dashboard y sus tarjetas se prepararán en otra feature, sin identificador
  asignado hasta su entrada formal a SDD.
  Su recordatorio de perfil omitido será un mensaje con enlace, sin redirección
  ni obligación de completar datos; deja de corresponder al finalizar el recorrido,
  aunque se hayan dejado respuestas pendientes.
- Nombre y salud son privados para el titular en este alcance. El backend
  autoriza lectura y escritura por sesión y titularidad; no confía en un titular
  enviado por el cliente. Otra cuenta, Soporte o Administrador no obtiene acceso
  clínico por su función ni por conocer un identificador.
- No se incluye contenido privado en URL, logs, almacenamiento persistente del
  navegador o respuestas públicas. El backend aplica las validaciones; la UI
  no sustituye la protección. Se conservan CSRF, sesiones y cuotas existentes.
- Durante comprobación de sesión y al cerrar, vencer o cambiar de cuenta se
  retiran nombre, datos de salud y formularios anteriores. Las respuestas
  obsoletas no restauran datos ni mezclan cuentas. Un fallo de lectura muestra
  error recuperable y no se presenta como perfil vacío.
- Formularios en español, etiquetas, navegación por teclado, títulos y foco
  pertinentes; diseño adaptable comprobable a 360 y 1280 px.

### Presentación amigable del cuestionario

El usuario confirmó que todas las preguntas deben presentarse de forma amigable
y aceptó las preguntas, ayudas y presentación siguientes. Posteriormente aprobó
la especificación completa; las aceptaciones parciales se conservan en sección 8.

| Tema | Pregunta aceptada | Ayuda breve aceptada |
|---|---|---|
| Nombre | ¿Cómo te gustaría que te llamemos? | Puede ser tu nombre o el nombre que prefieras usar. |
| Alergias | ¿Tienes alguna alergia que conozcas? | Por ejemplo, a medicamentos, alimentos o látex. |
| Condiciones | ¿Tienes alguna enfermedad o condición de salud que quieras registrar? | Puedes escribirla con tus propias palabras. |
| Medicamentos | ¿Tomas algún medicamento actualmente? | Puedes empezar por su nombre y completar los detalles después. |
| Otros tratamientos | ¿Sigues algún otro tratamiento o terapia? | Por ejemplo, fisioterapia. |
| Grupo sanguíneo | ¿Conoces tu grupo sanguíneo? | Si no lo sabes, puedes dejarlo pendiente. |
| Nacimiento | ¿Cuál es tu fecha de nacimiento? | Nos permitiría mostrar tu edad actualizada en el resumen. |

Bienvenida aceptada: «Preparemos tu espacio en MEDLINK. Cuéntanos un poco sobre
ti para empezar tu resumen de salud. Puedes responder lo que sepas y completar
el resto después».

Un tema por pantalla, espacio y texto fácil de leer; los detalles aparecen
cuando corresponden. Medicamentos y otros tratamientos pueden compartir un paso
con preguntas separadas. Acciones claras para volver, guardar y continuar u
omitir por ahora, sin respuestas preseleccionadas ni mensajes de culpa.
Para preguntas con listas, opciones como «Sí», «No que yo sepa», «No estoy seguro»
y «Responder después» conservan estados distintos; se adaptan al tipo de dato,
sin ofrecer respuestas negativas inaplicables a nombre, nacimiento o sangre.
Errores con lenguaje concreto, como «No pudimos guardar este paso. Tus respuestas
anteriores siguen guardadas», cuando ese sea el estado comprobado.

La disposición final, el orden exacto y los controles accesibles se concretarán
sin convertir estas preguntas en campos obligatorios.

## 5. Fuera de alcance

- Dashboard principal, tarjetas, distribución visual, indicadores y presentación
  de edad o resumen de salud en `/inicio`. Se especificarán en otra feature por
  decisión expresa del usuario, incluido el mensaje para completar un perfil
  omitido; solo se integra aquí el enlace mínimo al perfil.
- Inicio de sesión automático después del registro, cambios de credenciales o
  recuperación de cuenta; nombre único, avatar y acreditación profesional.
- Cirugías, contacto de emergencia, profesión, antecedentes familiares y otros
  campos no incluidos en el catálogo inicial; permanecen para posterior alcance.
- Búsqueda o consulta de perfiles ajenos, visibilidad pública y compartición.
- Documentos, extracción automática, historial clínico cronológico, informes
  ajenos, aceptación de aportes y combinación automática de fuentes futuras.
- Historia completa de versiones de cada respuesta, eliminación de cuenta,
  políticas de retención, despliegue y nuevas herramientas o servicios externos.
- Verificación real en Windows y matriz de navegadores/teléfonos, diferida por
  la decisión vigente del roadmap; se conserva la comprobación adaptable local.

## 6. Criterios de aceptación

| ID | Resultado comprobable |
|---|---|
| CA-01 | Después del registro se inicia sesión explícitamente. Una cuenta nueva recibe el ofrecimiento automático solo en su primer ingreso; una existente, en el primero tras incorporar la funcionalidad. Se registra por cuenta de forma independiente de sus respuestas. Abandonar sin guardar, omitir, recargar o volver a ingresar no repite el ofrecimiento ya registrado ni crea datos médicos. Las lecturas no modifican estado y los fallos del registro se recuperan sin falso éxito ni bucles. |
| CA-02 | El nombre es para mostrar, opcional, admite los límites previstos y puede repetirse entre cuentas. Sin nombre no se inventa un valor ni se utiliza el correo como nombre. |
| CA-03 | Se puede omitir todo el cuestionario, volver al inicio básico y retomarlo desde su enlace o `/perfil`, incluso tras cerrar e ingresar. Omitir no borra avances guardados ni vuelve a imponer el recorrido en cada ingreso. |
| CA-04 | Las cuatro secciones con listas distinguen sin responder, desconocido, declaración negativa y entradas. Medicamentos y otras terapias conservan respuestas independientes. Se validan estados, límites y textos en backend; saltar no produce negativos ni borra respuestas. |
| CA-05 | Guardar un paso confirma únicamente sus datos y avance de forma coherente, impide envíos dobles y persiste tras recarga y reingreso. Al retomar se abre el siguiente paso al último guardado, la revisión si se guardó el último o el primero si no hay ninguno; se pueden revisar los anteriores y completar el recorrido sin aportar salud. |
| CA-06 | La revisión dentro de `/perfil` muestra respuestas guardadas, procedencia declarada y actualización. Agregar, corregir o retirar una entrada se refleja tras guardar y recargar. `/inicio` conserva la base existente y solo añade acceso al perfil, sin dashboard ni tarjetas de salud. |
| CA-07 | Cambios sin guardar se identifican; antes de salir, saltar, omitir o finalizar se permite guardarlos, descartarlos o seguir editando. Descartar mantiene la versión guardada. Fallos y respuestas inciertas no producen éxito falso, reenvíos automáticos ni pérdida de datos guardados; un fallo de lectura no aparenta un perfil vacío. |
| CA-08 | Ante ediciones concurrentes se evita sobrescritura silenciosa y se puede recuperar la versión vigente. Las respuestas antiguas no mezclan pasos, cuentas o ubicaciones. |
| CA-09 | Lectura y escritura requieren sesión y titularidad, con CSRF en escrituras. Dos cuentas ficticias no acceden ni modifican datos ajenos, tampoco alterando identificadores; se comprueba ausencia de cambios y exposición. |
| CA-10 | Enlaces directos, recarga, Atrás/Adelante, omisión y finalización funcionan sin bucles. Vencimiento, cierre y cambio de cuenta retiran datos privados y permiten recuperación coherente con FEAT-004. |
| CA-11 | Las preguntas se presentan de forma amigable, con lenguaje cotidiano y ayudas breves. Cuestionario, revisión y acceso desde el inicio básico funcionan en español por teclado, con etiquetas, foco y títulos pertinentes, sin desbordamiento a 360 y 1280 px, incluidos errores y contenido dentro de los límites. |
| CA-12 | Controles pertinentes, persistencia PostgreSQL y regresiones de acceso se verifican con datos ficticios aislados. Documentación y evidencia se actualizan, con revisión técnica independiente y revisión final humana antes del cierre. |
| CA-13 | Nacimiento es opcional; se aceptan fechas de calendario válidas, incluido el 29 de febrero de un año bisiesto, y se rechazan fechas imposibles o futuras sin perder el valor anterior. Se puede consultar, corregir o retirar la fecha; no se almacena ni se presenta una edad calculada en esta feature. |
| CA-14 | Grupo sanguíneo distingue no respondido, desconocido y uno de los ocho valores admitidos. Se puede guardar, corregir o retirar; la revisión del perfil conserva procedencia declarada, sin respuestas negativas ni inferencias de otros campos. |

## 7. Enfoque y siguientes etapas

Se conserva el stack y la separación de perfil, resumen, acceso y autorización
de arquitectura. El plan, después de aprobar la especificación, concretará
modelos, contratos de API, protección de concurrencia, rutas, estado de sesión,
guardado y recuperación, migraciones aditivas y comprobaciones. No se seleccionan
nuevas dependencias en este borrador.
El ofrecimiento único deberá concretarse también ante dos pestañas simultáneas
y pérdida de respuesta después de persistir el registro, sin repetir aperturas
ni aplicar redirecciones obsoletas.

La futura feature del dashboard precisará el cálculo de edad, su fecha de
referencia y el cumpleaños de una persona nacida el 29 de febrero en años no
bisiestos. FEAT-005 solo valida y conserva la fecha de nacimiento.

La especificación completa fue aprobada por el usuario el 2026-11-02. El
dashboard conserva su separación y el recordatorio como requisito futuro.
El plan de alto nivel fue preparado tras las consultas técnicas y aprobado por
el usuario el 2026-11-02. Se preparan las tareas exclusivamente desde ambos
documentos; no se introduce diseño nuevo ni se implementa código.

Después corresponden plan y tareas, cada uno con su aprobación, y revisión
independiente del SDD completo antes de autorizar implementación. La preparación
de esta feature no cierra FEAT-004 ni autoriza integrar, publicar o desplegar.

## 8. Registro de decisiones y revisión

| Tema | Estado y procedencia |
|---|---|
| Nombre para mostrar, sin identificador único. | Confirmado expresamente por el usuario, 2026-11-02. |
| Configuración que puede omitirse y completarse después. | Confirmado expresamente por el usuario, 2026-11-02. |
| Presentación amigable de todas las preguntas. | Requisito confirmado expresamente por el usuario, 2026-11-02; propuesta de preguntas y presentación aceptada después ese día e incorporada en sección 4. |
| Propuesta de preguntas y ayudas: nombre, alergias, condiciones, medicamentos, otras terapias, grupo sanguíneo y nacimiento. | Aceptada por el usuario con «me gusta», 2026-11-02, en respuesta a esta propuesta concreta. Nacimiento y grupo sanguíneo opcionales; medicamentos y otras terapias con preguntas independientes. No equivale a aprobación de la spec completa. |
| Presentación de la propuesta: bienvenida, un tema por pantalla, detalles cuando correspondan, respuestas sin preselección y acciones claras para volver, guardar u omitir. | Incluida en la aceptación parcial del usuario del 2026-11-02; redacción incorporada en sección 4. |
| Cirugías y contacto de emergencia. | Se mantienen para completar el perfil más adelante, fuera de esta feature, conforme a la propuesta aceptada. |
| Dashboard principal. | El usuario confirma el 2026-11-02 que su contenido y presentación se trabajarán en otra feature. Se retiran de FEAT-005 tarjetas y cálculo/presentación de edad; se conserva revisión del cuestionario y acceso mínimo desde el inicio existente. |
| Guardado explícito por paso, avances, cambios pendientes y finalización. | Propuesta aceptada por el usuario el 2026-11-02 al responder «me gustan las propuestas». Se conserva el perfil guardado al saltar u omitir y se puede finalizar con campos sin responder. |
| Formato y límites. | Aceptados el 2026-11-02: nombre hasta 80 caracteres, hasta 20 entradas por sección de 200 caracteres y texto con palabras propias; no se añade catálogo clínico obligatorio. |
| Primer ingreso y omisión. | Aclaración del usuario del 2026-11-02: cuestionario automático en primer ingreso; tras omitir no vuelve a abrirse y solo habrá un mensaje para completar el perfil en el futuro dashboard. El ofrecimiento se registra una vez por cuenta, independiente de las respuestas. Sustituye la propuesta anterior de volver a ofrecer hasta guardar u omitir. |
| Privacidad inicial. | Propuesta aceptada el 2026-11-02: respuestas consultables y editables solo por su titular. Visibilidad entre cuentas fuera de alcance. |
| Reanudación. | Aceptado el ajuste propuesto el 2026-11-02: continuar en el siguiente paso al último guardado, con acceso a los anteriores; la revisión sigue al último paso de preguntas. |
| Recorrido inicial e ingreso manual de antecedentes antes de documentos. | Aprobado con la especificación completa por el usuario, 2026-11-02. |
| Detalles restantes de validación, estados, edición y rutas. | Aprobados con la especificación completa por el usuario, 2026-11-02. |
| Especificación completa y siguientes etapas. | Spec y plan aprobados el 2026-11-02. Autorizado preparar tareas exclusivamente desde ambos documentos; sin implementación autorizada. |

## 9. Revisión acotada del borrador — 2026-11-02

Revisión independiente por el agente configurado `technical-reviewer`, seleccionado
mediante `agent_type="technical-reviewer"`. Inspeccionó esta especificación y los
cambios de misión, roadmap, README, índice y changelog frente a `main` (`e8dccdd`),
contrastados con AGENTS, guía de revisión, constitución, FEAT-004 y código de
acceso/navegación. Plan y tareas todavía no existen por la etapa autorizada.

Informe inicial: sin hallazgos críticos o altos; **R-01 (Baja)** señaló que
«dirigir una vez» no definía el caso de abandonar antes de guardar u omitir.
Se corrigieron tabla de rutas, estados y CA-01: abrir no modifica el estado;
si se abandona antes de guardar, omitir o finalizar, sigue pendiente y se vuelve
a ofrecer desde `/inicio`. Omitir permite entrar al panel sin respuestas.

Nueva revisión independiente del alcance corregido: **R-01 resuelta, sin
hallazgos pendientes en el alcance revisado**. Confirmó la coherencia de rutas,
transiciones y CA-01; ejecutó únicamente inspección y `git diff --check`.

El revisor ejecutó solo inspecciones y `git diff --check`; no ejecutó pruebas,
builds, servicios ni escrituras. Sandbox heredado con restricción de escritura
de comportamiento, sin aislamiento independiente de solo lectura acreditado.
La revisión no aprueba la especificación ni sustituye la futura revisión SDD
completa antes de solicitar autorización para implementar.

Verificación documental del principal: seis documentos UTF-8/LF con salto final,
84 enlaces locales y anclas válidos, doce criterios consecutivos y únicamente
`spec.md` en la carpeta de FEAT-005. Sin pruebas de aplicación por tratarse de
preparación documental; no se acreditan comportamientos implementados.

Aclaración posterior del mismo día: registrado el requisito de presentación
amigable y sus propuestas de redacción, sin ampliar el catálogo de salud. Esta
adición no formó parte de la revisión acotada anterior; deberá incluirse en la
revisión posterior del SDD completo.

Revisión independiente adicional después de aceptar la propuesta de preguntas:
el mismo agente configurado inspeccionó catálogo, presentación, nacimiento,
grupo sanguíneo, separación de medicamentos/terapias, CA-13/14 y fuentes
relacionadas. **Sin hallazgos pendientes ni bloqueos en el alcance adicional
revisado**; R-01 permanece resuelta. Señaló concretar en el plan fecha de
referencia y cumpleaños del 29 de febrero, ya registrado en sección 7, sin
considerarlo bloqueo del borrador. Solo inspecciones y `git diff --check`, sin
pruebas de aplicación ni escrituras; conserva los límites de revisión anteriores.

Repetida la verificación documental del principal tras este ajuste: seis
documentos UTF-8/LF con salto final, 84 enlaces locales/anclas, catorce criterios
consecutivos y solo `spec.md` en la feature. Sin pruebas de aplicación por
tratarse de documentación; la especificación completa sigue sin aprobar.

Nueva revisión independiente tras separar el dashboard y precisar la propuesta
de guardado: **sin hallazgos pendientes en el alcance revisado**. El revisor
confirmó alcance limitado a cuestionario/revisión/edición, acceso mínimo desde
el inicio existente, exclusión de tarjetas y edad calculada, y coherencia de
saltos, omisión, cambios pendientes, finalización y posición de reanudación.
R-01 permanece resuelta. La observación de edad se traslada a la futura feature
del dashboard. Solo inspecciones y `git diff --check`, sin pruebas ni escrituras;
se conservan los límites anteriores. Guardado y especificación completa siguen
pendientes de aprobación humana. Verificación del principal repetida sobre seis
documentos, 84 enlaces/anclas y catorce criterios, sin errores documentales.

Revisión independiente adicional tras aceptar guardado/límites/privacidad y
aclarar el primer ingreso: **sin hallazgos pendientes en el alcance actual**.
El revisor confirmó registro de ofrecimiento separado de respuestas y avance,
lecturas sin escritura, tratamiento de incertidumbre, reanudación en el siguiente
paso y recordatorio fuera de alcance hasta el dashboard. Recomendó concretar en
el plan dos pestañas y respuesta perdida del registro, ya recogido en sección 7.
La conclusión histórica R-01 evaluaba la propuesta anterior: su repetición hasta
guardar u omitir queda sustituida por la aclaración humana actual, sin borrar
el antecedente. Solo inspecciones y `git diff --check`; se conservan límites
anteriores y ausencia de pruebas de aplicación. Verificación documental del
principal repetida: seis documentos, 84 enlaces/anclas y catorce criterios,
sin incidencias. No aprueba la spec completa ni sustituye la futura revisión SDD.

## 10. Aprobación y preparación técnica — 2026-11-02

El usuario indicó «Spec.md queda aprobado. Ahora prepara plan.md». Aprueba esta
especificación completa y autoriza preparar exclusivamente una hoja de ruta
técnica de alto nivel, directa y sin redundancia con la spec, respetando AGENTS
y constitución. Solicita preguntas previas sobre decisiones técnicas relevantes
no definidas. Se registra la aprobación y se revisa la base antes de redactar
el plan. Antes de redactarlo se consultaron almacenamiento de listas y alcance
del control de versiones. El usuario confirmó registros relacionados en
PostgreSQL y control de versiones por paso; decisiones recogidas en
[plan.md](plan.md), preparado como borrador de alto nivel para revisión.
No se generan tareas ni código. Los estados pendientes de las revisiones
anteriores son antecedentes fechados y no revocan esta aprobación.

## 11. Plan aprobado y desglose de tareas — 2026-11-02

El usuario aprueba el plan completo y solicita preparar [tasks.md](tasks.md)
exclusivamente desde spec y plan, con tareas pequeñas, ordenadas, verificables
y resultado observable, sin decisiones nuevas. Se conserva su instrucción de
consultar si falta una decisión necesaria y de no implementar código. El
desglose está en borrador y no recibe aprobación por su creación.

## Aprobación de tareas e implementación — 2026-11-02

El usuario indicó «feat005 aprobada, marcala e implemntala». Se registra la
aprobación de las tareas y la autorización para implementar y verificar el
alcance de spec y plan aprobados. El diseño SDD completo ya tiene revisión
independiente sin bloqueos (plan §6). No equivale a revisión final ni cierre,
ni autoriza publicar, integrar o desplegar.
