# FEAT-006 — Dashboard de inicio

Estado del documento: Aprobado como especificación de la feature.
Fecha de preparación y última actualización: 2026-11-03.
Autorización de implementación: Spec, plan y tareas aprobados; implementación y
verificación autorizadas por el usuario el 2026-11-03, conservando sus prerrequisitos.
Aprobación del documento completo: Usuario, 2026-11-03.
Aclaraciones de contenido e interacción aceptadas por el usuario: 2026-11-03;
seis propuestas y alcance de su aceptación en la sección 9.

Revisión final y cierre: Aprobados por el usuario, 2026-11-03;
registro en [tareas, sección 15](tasks.md#15-revisión-final-y-cierre--2026-11-03).

## 1. Problema y objetivo

El inicio autenticado actual muestra la cuenta y un acceso al perfil. Los
antecedentes guardados en FEAT-005 solo se consultan al entrar al cuestionario
y su revisión. Falta una pantalla principal que permita reconocer rápidamente
la información propia y acceder a su edición.

Reemplazar ese inicio básico por un dashboard privado en `/inicio`, siguiendo
el diseño de Figma compartido. Mostrar los datos reales disponibles y conservar
las secciones futuras como «Próximamente», sin simular capacidades ni resultados.

## 2. Fuentes y referencia visual

- [Misión](../../constitution/mission.md): resumen propio, procedencia y privacidad.
- [Roadmap](../../constitution/roadmap.md#fase-4--resumen-y-perfiles): dashboard
  separado del cuestionario y cierre de FEAT-004/005.
- [Arquitectura](../../constitution/architecture.md),
  [stack](../../constitution/tech-stack.md) y
  [convenciones](../../constitution/conventions.md): interfaz separada de la API,
  autorización del backend, datos ausentes y verificación proporcional.
- [FEAT-004](../FEAT-004-navegacion-rutas/spec.md): rutas, sesión, historial,
  retirada de datos y recuperación de página.
- [FEAT-005](../FEAT-005-perfil-resumen-inicial/spec.md) y
  [funcionamiento del perfil](../../../docs/modules/profiles.md): datos propios,
  ofrecimiento inicial, estados de respuesta y acceso a edición.
- [AGENTS.md](../../../AGENTS.md): etapas y aprobaciones SDD.
- [Figma — MacBook Air - 1](https://www.figma.com/design/ZtrY86i5XJSVOcBGZxWzWC/Untitled?node-id=1-3):
  archivo `ZtrY86i5XJSVOcBGZxWzWC`, página `0:1`, frame `1:3`.

Referencia inspeccionada en navegador el 2026-11-03, en modo lectura. El frame
tiene 1280 × 1170 px. Se observan cabecera blanca con marca, búsqueda y cuenta;
menú lateral azul; fondo gris claro; tarjetas blancas redondeadas; indicadores
superiores y paneles inferiores distribuidos en dos columnas.

La conexión Figma rechazó la extracción de contexto por permisos de edición.
La revisión visual del navegador no acredita medidas internas, tipografías,
tokens ni exportación de recursos. Antes de implementar deberá obtenerse el
contexto detallado y los recursos originales necesarios. No se modificó Figma.

El usuario confirmó conservar las secciones futuras como «Próximamente» y
reproducir la apariencia con la mayor fidelidad posible, adaptando únicamente
contenido y tamaño de pantalla. Esas aclaraciones fueron parciales; la aprobación
posterior del documento completo se registra en la sección 11.

## 3. Alcance

La feature cubre el inicio propio y su estructura visual: cabecera, navegación
lateral, tarjetas y paneles. Establece una referencia visual para integrar
futuras pantallas, sin rediseñar en esta entrega registro, ingreso ni cuestionario.

| Zona | Comportamiento |
|---|---|
| Cabecera | Marca MEDLINK, saludo personalizado y acceso a la cuenta/perfil y al cierre de sesión. Búsqueda, ayuda y notificaciones futuras identificadas como «Próximamente». |
| Navegación lateral | Inicio activo y acceso al perfil existente. Conservar las entradas del diseño para capacidades futuras, identificadas y sin navegación disponible. |
| Indicadores | Conservar la disposición de Documentos, Exámenes, Medicamentos y Próxima consulta. Solo medicamentos puede mostrar un recuento real, con las reglas de la sección 4; las otras tarjetas indican «Próximamente». |
| Resumen de salud | Mostrar los antecedentes propios guardados y acceso al perfil para revisar o editar. Corregir la segunda etiqueta «Condiciones» del mockup a «Alergias» según su contenido. |
| Exámenes recientes | Panel «Próximamente», sin filas, resultados ni enlaces ficticios. |
| Próximas consultas | Panel «Próximamente», sin citas, profesionales, centros ni calendario funcional. |
| Actividad reciente | Panel «Próximamente», sin inventar eventos a partir de fechas técnicas del perfil. |
| Perfil incompleto | Mensaje con acceso voluntario para completar o retomar el perfil, sin repetir automáticamente el cuestionario. |

El contenido del resumen puede adaptar los textos y la distribución interna de
las tarjetas para representar los campos disponibles, conservando la composición,
jerarquía, colores y estilo de la referencia. Las cantidades, nombres, estados
clínicos y citas del mockup no se incorporan como datos de la aplicación.

## 4. Datos y reglas de presentación

### Identidad y resumen propio

- Usar el nombre para mostrar guardado. Si está ausente, presentar un saludo
  neutro; no sustituirlo por el correo ni por el nombre de ejemplo de Figma.
- Mostrar alergias, condiciones, medicamentos, otras terapias y grupo sanguíneo
  desde los mismos datos de FEAT-005, sin una segunda copia editable del resumen.
- Presentar los antecedentes como declarados por el usuario. No añadir estados
  como «controlada», «normal» o «bajo», ni inferir diagnósticos o eficacia.
- Conservar la diferencia entre sin responder, desconocido, declaración de no
  tener y datos informados. No interpretar ausencia de respuesta como negativa.
- Grupo sanguíneo desconocido o sin responder se presenta con su estado, sin
  inventar un valor. La fecha de nacimiento y el cálculo de edad quedan fuera
  de esta primera versión del dashboard, por aceptación del usuario.
- Para listas, mostrar un máximo de tres entradas por sección en la vista
  inicial, indicar cuántas más hay y ofrecer «Ver perfil completo» hacia `/perfil`.
  Conservar el orden guardado y permitir leer los textos sin truncamiento ambiguo.
- Mostrar la última actualización disponible del paso, identificada como fecha
  de actualización del dato declarado, sin presentarla como fecha de diagnóstico.

### Indicador de medicamentos

Si hay entradas informadas, contar las entradas declaradas del usuario y
etiquetarlas como tales, sin afirmar validación clínica ni usar «activos» como
estado evaluado por la aplicación. La declaración de no tomar medicamentos
muestra cero; sin responder o desconocido muestra su estado, sin cero.
No deduplicar nombres ni calcular dosis, frecuencia o duración.

### Completar el perfil

Mostrar «Completa tu perfil» o «Retoma tu perfil» cuando el recorrido esté
pendiente, en curso u omitido. El enlace abre `/perfil` con la reanudación ya
definida. Un recorrido completado conserva acceso a edición aunque haya campos
opcionales sin responder; no se le impone una nueva configuración.

El ofrecimiento automático único de FEAT-005 se mantiene. El primer ingreso
todavía puede dirigir al cuestionario; después de omitirlo o finalizarlo se
llega al dashboard. Las cuentas a las que ya se ofreció no lo reciben otra vez.

### Funciones futuras

«Próximamente» significa función aún no disponible, no una lista vacía ni cero
registros del usuario. Sus controles no reciben escrituras, no cambian la URL
y no aparentan un resultado. No añadir contadores de avisos, citas o archivos.
La búsqueda visual no admite texto hasta que se implemente su funcionalidad.

Las entradas de navegación sin destino disponible no son enlaces activos.
Su condición se comunica con texto y semántica accesible, además del estilo.
Consultas, calendario y notificaciones presentes en la referencia no quedan
aprobados como futuras capacidades del producto por aparecer en esta pantalla.

## 5. Navegación, privacidad y fallos

- Conservar `/inicio`, la entrada `/`, `/perfil` y las reglas de acceso y cierre
  de sesión. Esta feature no crea rutas para secciones pendientes.
- Solo el titular autenticado consulta el dashboard propio. No se incorpora
  búsqueda ni visualización de perfiles ajenos ni configuración de visibilidad.
- Apertura directa, recarga, Atrás/Adelante y recuperación de foco respetan la
  coordinación de sesión existente y retiran datos privados al perderla.
- Durante carga o revalidación, no mostrar datos de otra cuenta ni convertir
  la incertidumbre en un perfil vacío. El error de lectura incluye recuperación
  explícita y no se presenta como ausencia de antecedentes.
- La consulta del dashboard no modifica respuestas ni finaliza el cuestionario.
  El registro de ofrecimiento inicial conserva su operación explícita de FEAT-005.
- El cierre de sesión mantiene confirmación, manejo de errores y bloqueo de
  operaciones vigentes. Datos médicos no se incorporan a URL o historial ni se
  persisten en almacenamiento del navegador para sostener el dashboard.

## 6. Adaptación y accesibilidad

Mantener la composición de escritorio de Figma como referencia visual. En
pantallas estrechas, reorganizar tarjetas y navegación sin ocultar información
disponible ni exigir desplazamiento horizontal. La solución móvil concreta se
documentará en el plan porque la referencia inspeccionada solo tiene escritorio.

Conservar textos en español, estructura semántica, foco visible y recorrido por
teclado. Cualquier menú adaptable debe comunicar apertura/cierre y permitir volver
al contenido. Controles y textos no dependen solo del color ni de iconos sin nombre.
Probar contenido largo y listas máximas, incluidos los estados incompletos.

## 7. Fuera de alcance

- Carga de documentos, resultados de exámenes, historial clínico, agenda,
  calendario, búsqueda, notificaciones, incidencias y actividad persistida.
- Extracción, compartición, permisos de aporte y aceptación de informes.
- Publicación de perfiles o cambios de visibilidad entre cuentas.
- Edición directa de antecedentes desde tarjetas; se reutiliza `/perfil`.
- Avatar o subida de imágenes, nuevos campos de salud y cálculo de edad.
- Rediseño completo de acceso y cuestionario, cambios al archivo Figma,
  biblioteca de componentes en Figma y despliegue de producción.

## 8. Criterios de aceptación

| ID | Resultado comprobable |
|---|---|
| CA-01 | `/inicio` presenta el dashboard propio con cabecera, menú, indicadores y paneles de la referencia; apertura directa, recarga y enlaces mantienen las reglas de sesión. |
| CA-02 | El saludo usa el nombre real guardado o un texto neutro; no usa identidades del mockup ni inventa datos personales. |
| CA-03 | El resumen representa los datos y estados de FEAT-005, su procedencia y actualización, con listas legibles y acceso a la revisión completa. |
| CA-04 | Medicamentos cuenta entradas declaradas solo cuando hay datos; cero requiere declaración negativa y los estados desconocido/sin responder permanecen distintos. |
| CA-05 | El recordatorio permite completar o retomar un perfil pendiente, en curso u omitido; el recorrido completado mantiene edición sin volver a imponerse. |
| CA-06 | El ofrecimiento automático inicial sigue ocurriendo una sola vez por cuenta; omitir o finalizar permite acceder al dashboard sin reaperturas automáticas. |
| CA-07 | Las capacidades futuras se conservan visualmente con «Próximamente», sin datos, contadores, solicitudes, rutas o acciones ficticias. |
| CA-08 | Carga, error, reintento, vencimiento y cambio de cuenta mantienen incertidumbre explícita y retirada de datos privados; backend no permite acceso a información ajena. |
| CA-09 | La comparación visual de escritorio conserva composición, tipografía, colores, iconos y geometría de la referencia, con las adaptaciones de contenido aprobadas y recursos originales identificados. |
| CA-10 | A 360 y 1280 px, con contenido largo y listas máximas, no hay desbordamiento horizontal; navegación, menús y acciones son utilizables por teclado con foco visible y nombres accesibles. |
| CA-11 | Controles pertinentes y regresiones de acceso/perfil pasan con datos ficticios aislados; evidencia visual, recorrido integrado y límites de compatibilidad quedan documentados. |
| CA-12 | Documentación actualizada, revisión técnica independiente sin bloqueos pendientes y aprobación final humana antes del cierre. |

Windows y la matriz real de navegadores/teléfonos conservan el tratamiento
diferido vigente; esta especificación no acredita verificaciones aún no realizadas.

## 9. Confirmaciones y revisión

| Fecha | Confirmación del usuario | Alcance |
|---|---|---|
| 2026-11-03 | Solicita trabajar la primera pantalla de inicio/dashboard y comparte su Figma. | Preparar la siguiente feature y usar el diseño como referencia. |
| 2026-11-03 | «Conservarlas en el diseño como “Próximamente”, sin datos ni acciones ficticias». | Tratamiento de secciones cuyas funciones aún no existen. |
| 2026-11-03 | «Reproducir su apariencia lo más fielmente posible, adaptando únicamente el contenido y el tamaño de pantalla». | Fidelidad visual y adaptación de contenido/tamaño. |
| 2026-11-03 | «ok me parece», en respuesta a la tabla de seis propuestas de contenido e interacción. | Acepta esas seis propuestas, detalladas a continuación; no aprueba por inferencia el documento completo ni autoriza la siguiente etapa. |

Propuestas aceptadas con esa última respuesta:

| Punto | Acuerdo confirmado |
|---|---|
| Contenido del resumen | Alergias, condiciones, medicamentos, otras terapias y grupo sanguíneo. Nacimiento y edad quedan fuera de esta primera versión. |
| Listas largas | Hasta tres entradas por sección, cantidad adicional indicada y acceso «Ver perfil completo». |
| Indicador de medicamentos | Recuento de entradas declaradas; cero solo ante declaración de no tomar medicamentos. Desconocido y sin responder se distinguen. |
| Edición | Consulta desde el dashboard y edición mediante `/perfil`, reutilizando el recorrido existente. |
| Recordatorio del perfil | Se muestra con recorrido pendiente, en curso u omitido; el completado conserva acceso a edición. |
| Alcance visual | Aplicar el diseño al dashboard; el rediseño de ingreso, registro y cuestionario queda para sus etapas correspondientes. |

Estos acuerdos quedaron confirmados sin tener que consultarlos nuevamente.
El usuario aprobó después la especificación completa y autorizó preparar el
plan, según la sección 11. Los registros previos describen su alcance histórico.
La revisión independiente del SDD completo se realizará antes de la aprobación
que habilite implementación, según AGENTS.md.

## 10. Verificación de preparación — 2026-11-03

Comprobados 16 documentos nuevos o modificados en UTF-8/LF con salto final y
197 enlaces locales/anclas, doce criterios consecutivos y únicamente `spec.md`
en esta feature. `git diff --check` sin incidencias. No se ejecutaron pruebas
de aplicación, builds, migraciones ni servicios por esta preparación documental.
La revisión técnica del SDD completo y las aprobaciones posteriores siguen
pendientes; la inspección de Figma conserva los límites de la sección 2.

## 11. Aprobación y preparación técnica — 2026-11-03

El usuario indicó «Spec.md queda aprobado. Ahora prepara plan.md». Se registra
la aprobación de todas las reglas y los doce criterios de esta especificación.
Autoriza preparar exclusivamente una hoja de ruta técnica de alto nivel,
directa y sin redundancia con la spec, respetando AGENTS.md y la constitución.
Solicita consultar decisiones técnicas relevantes pendientes antes de redactarla.
No autoriza implementar código ni generar tasks.md.

Tras revisar la base existente, se consultaron y confirmaron antes de redactar
el plan dos elecciones: reutilizar la API del perfil sin endpoint nuevo ni
cambios de base de datos, y navegación móvil con panel lateral superpuesto,
abierto mediante «Menú», con cierre y manejo de foco por teclado. El mecanismo
y la secuencia técnica se desarrollan en [plan.md](plan.md), preparado como
borrador para revisión en ese momento. Los registros previos de borrador no revocan esta aprobación.

## 12. Plan aprobado y preparación de tareas — 2026-11-03

El usuario indicó «Plan.md queda aprobado. Ahora crea tasks.md». Se registra
la aprobación del plan completo y la autorización exclusiva para preparar
[tasks.md](tasks.md) desde esta spec y el plan, con tareas pequeñas, ordenadas,
verificables y resultados observables. Si falta una decisión, debe consultarse
sin incorporarla al desglose. No se autoriza implementar código; la creación
de tareas no las aprueba ni cambia el estado de implementación de la feature.

## 13. Aprobación de tareas e implementación — 2026-11-03

El usuario indicó «feat006 aprobada, marcala e implementala». Se registra la
aprobación de las tareas y la autorización para implementar y verificar esta
feature desde el SDD aprobado. La revisión independiente del diseño completo
ya está registrada en el plan, sección 7, sin hallazgos pendientes.

Esta aprobación conserva el alcance, los prerrequisitos visuales y los criterios
de aceptación. No constituye aprobación final del resultado ni cierre de la
feature. El intento de obtener la referencia detallada y su impedimento se
registran en las tareas, sección 11.

## 14. Referencia obtenida e implementación — 2026-11-03

El usuario informó que el acceso de Figma ya estaba disponible. El conector
permitió obtener contexto de alta fidelidad, captura del frame y recursos
originales; el impedimento anterior queda resuelto. Los límites de la inspección
inicial de la sección 2 se conservan como antecedente, sin describir el acceso
actual. Implementación, pruebas, capturas, adaptación de contenido y revisión
posterior se registran en [las tareas, sección 12](tasks.md#12-implementación-y-controles--2026-11-03).
El alcance y los criterios aprobados no cambian. El usuario aprobó después
el resultado y cerró la feature el 2026-11-03; registro en tareas, sección 15.
