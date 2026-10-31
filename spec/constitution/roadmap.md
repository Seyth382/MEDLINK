# MEDLINK — Roadmap de desarrollo

Estado del documento: Aprobado como dirección y orden de desarrollo.
Fecha de preparación: 2026-10-22.
Última actualización: 2026-10-29.
Aprobación del documento completo: Usuario, 2026-10-22.

## 1. Propósito y fuentes

Definir el orden de desarrollo de MEDLINK, sus dependencias y los resultados
esperados de cada etapa. El roadmap será la fuente del estado global de las
features; no reemplaza su preparación SDD ni autoriza a implementarlas.

Fuentes: [`mission.md`](mission.md), [`tech-stack.md`](tech-stack.md),
[`architecture.md`](architecture.md), [`conventions.md`](conventions.md)
y [`AGENTS.md`](../../AGENTS.md). Los documentos conservan sus estados propios.
Los detalles pendientes de producto se resuelven antes de implementar la
funcionalidad correspondiente, sin inventar reglas desde este roadmap.

Las etapas siguientes establecen el orden de trabajo acordado. No constituyen
fechas, asignaciones de responsables ni features con alcance ya aprobado.

## 2. Estado actual

Al actualizar este documento el 2026-10-30:

- Misión, stack, arquitectura, convenciones y roadmap cuentan con aprobación del usuario.
- FEAT-001, inicialización del frontend, tiene `spec.md` y `plan.md` aprobados
  el 2026-10-26. El usuario aprobó también las tareas y autorizó implementar
  la feature en esa fecha. La base está implementada y sus controles y recorrido
  desde copia limpia pasan en macOS con navegador integrado. El 2026-10-27
  aprobó reducir el alcance de cierre a esa inicialización técnica; la instalación
  global con instaladores específicos deja de ser requisito y Windows y la
  matriz de navegadores y teléfonos se difieren. El 2026-10-28 aprobó el resultado
  y solicitó cerrar la feature; la revisión técnica independiente de código no
  identificó hallazgos ni bloqueos en el alcance reducido.
- Las decisiones detalladas pendientes se resolverán mediante SDD antes de
  implementar el comportamiento que dependa de ellas.
- FEAT-001 está completada: criterios del alcance reducido cubiertos, evidencia
  y revisión técnica registradas, documentación actualizada y aprobación final
  del usuario del 2026-10-28.
- FEAT-002, inicialización del backend, entra a preparación SDD por solicitud
  del usuario del 2026-10-28. Su especificación quedó aprobada ese mismo día,
  incluido el entorno de cierre en macOS con Windows diferido. Cuenta también
  con el plan técnico aprobado por el usuario tras confirmar las decisiones previas.
  Las tareas derivadas exclusivamente de especificación y plan fueron aprobadas
  por el usuario el 2026-10-28, después de la revisión técnica del diseño sin
  hallazgos. La implementación está disponible y verificada en macOS, con revisión técnica
  de código y evidencia consolidada. El usuario aprobó el resultado y solicitó
  cerrar la feature el 2026-10-29; FEAT-002 está completada.
- FEAT-003, identidad y acceso, entra a preparación SDD por solicitud del usuario
  del 2026-10-29. `spec.md` quedó aprobado el 2026-10-29, incluidas sus políticas. El usuario
  respondió las consultas sobre contadores, límites y navegación y aprobó el
  plan técnico el 2026-10-29. Las tareas y la implementación fueron aprobadas el 2026-10-30, tras revisión
  del diseño por `technical-reviewer` sin hallazgos. Registro, sesiones, CSRF y
  cuotas están implementados y verificados con 68 pruebas backend, 10 frontend
  y recorridos integrados en macOS. Windows y la matriz real permanecen
  pendientes por indicación del usuario; revisión final y cierre pendientes.

Las aprobaciones de los documentos se verifican en cada fuente. La sección de
features registra su entrada a preparación formal y el avance de implementación.

## 3. Estados y entrada al flujo SDD

Asignar un identificador `FEAT-XXX` consecutivo cuando una funcionalidad entre
formalmente a preparación SDD. Las capacidades futuras todavía sin especificar
no reciben identificadores ni se presentan como features aprobadas.

| Estado de feature | Significado |
|---|---|
| `[ ]` Pendiente | Registrada para SDD; todavía no comienza su implementación. |
| `[~]` En progreso | Especificación, plan y tareas aprobados, con implementación iniciada. |
| `[x]` Completada | Criterios comprobados, documentación actualizada y revisión final del usuario. |

En cada registro se enlazarán los documentos y se indicará la situación de su
revisión. Un borrador SDD no convierte la feature en `En progreso`. Que el código
esté disponible o las tareas estén marcadas no sustituye la revisión final.
La publicación o integración tampoco se deduce del estado de implementación.

El roadmap conserva el estado global. Las aprobaciones documentales y evidencias
detalladas quedan en la feature; `tasks.md` conserva el avance individual.

## 4. Etapas acordadas

| Etapa | Trabajo previsto | Resultado comprobable | Dependencia principal |
|---|---|---|---|
| 0. Definición | Revisar la constitución y acordar el orden de desarrollo. | Fuentes coherentes, decisiones confirmadas y pendientes identificados. | Documentación y aclaraciones del usuario. |
| 1. Fundación técnica | Inicializar frontend y backend, PostgreSQL, Compose y controles de calidad. | El equipo puede instalar, ejecutar y comprobar una base reproducible. | Stack y arquitectura aprobados; SDD de cada inicialización. |
| 2. Identidad y acceso | Registro, sesiones, estado de cuenta y base de roles/permisos. | Un usuario entra y sale de su cuenta; las operaciones quedan protegidas. | Fundación técnica y modelo de usuario definido. |
| 3. Documentos e historial | Carga privada, consulta, procesamiento acotado, revisión e historial trazable. | El titular conserva originales, revisa datos y consulta antecedentes confirmados. | Identidad, permisos y almacenamiento disponible. |
| 4. Resumen y perfiles | Perfil con profesión declarada, resumen de salud, visibilidad y búsqueda. | El titular consulta su resumen; otros usuarios solo ven los campos permitidos. | Identidad y definición de la procedencia de los datos del resumen. |
| 5. Colaboración | Compartición de documentos, permisos de aporte y aceptación de informes. | Dos cuentas colaboran sin conceder acceso general ni incorporar aportes sin aceptación. | Documentos, identidad, localización de destinatarios e historial. |
| 6. Soporte y administración | Atención de incidencias, gestión de cuentas/roles y vistas administrativas. | Los tres roles tienen acciones diferenciadas y límites comprobados. | Roles, estados técnicos y auditoría de las funciones implementadas. |
| 7. Integración y entrega | Verificación de recorridos, demostración, documentación y entorno de entrega. | MVP demostrable con resultados de pruebas y limitaciones documentadas. | Capacidades anteriores requeridas para el MVP. |

La seguridad, las pruebas y la documentación se trabajan desde la primera
feature pertinente. La etapa final integra esa evidencia; no posterga los
controles de acceso o la integridad hasta el cierre del proyecto.

## 5. Secuencia dentro de las etapas

### Fundación técnica

Preparar primero la inicialización del frontend. Después, la del backend y la
integración de PostgreSQL y Docker Compose; la preparación documental puede
avanzar en paralelo cuando no dependa de decisiones pendientes.

El backend debe definir el usuario personalizado antes de sus primeras
migraciones, conforme a la arquitectura. La feature de inicialización debe
resolver los campos de identidad mínimos necesarios sin anticipar pantallas
de autenticación o reglas de negocio completas.

Incorporar los chequeos mínimos de cada inicialización y completar la base de
pruebas y calidad antes de las features de negocio. Fijar versiones y lockfiles,
comprobar frontend/backend/base de datos y documentar comandos reales.

### Compatibilidad diferida de FEAT-001

Por aprobación del usuario del 2026-10-27, la inicialización del frontend no
requiere instalación global mediante instaladores específicos ni verificación
completa en todos los equipos. Conserva la evidencia de macOS con versiones
fijadas en entorno temporal y navegador integrado. Las comprobaciones no
ejecutadas no se consideran exitosas.

Al preparar las primeras pantallas y recorridos funcionales, incorporar a sus
criterios y tareas la repetición desde copia limpia en Windows/PowerShell y la
matriz objetivo: Chrome, Edge, Firefox y Safari en macOS; Chrome, Edge y Firefox
en Windows; Chrome en Android y Safari en iPhone. Registrar versiones y entornos
reales, desarrollo y previsualización, contenido, estilos, consola y desbordamiento
a 360 y 1280 px en escritorio y al ancho nativo en teléfonos. Los procedimientos
de referencia se conservan como T16–T20 diferidas en las
[tareas de FEAT-001](../features/FEAT-001-inicializacion-frontend/tasks.md).
La preparación de futuros entornos comprobará las versiones requeridas sin
imponer un instalador específico como criterio de aceptación de la aplicación.

### Documentos e historial

Comenzar por cargar, listar y recuperar originales privados con titularidad y
estados de guardado correctos. Este recorrido puede funcionar antes de disponer
de extracción automática.

Al especificar documentos, elegir tempranamente un conjunto ficticio de prueba
y los resultados esperados para evaluar extracción. Esa evaluación precede a
la elección de motor, formatos procesables y modo inmediato o en segundo plano.
Las decisiones que impliquen un proveedor externo requieren revisión de su
tratamiento de datos antes de utilizarlo.

Después, integrar intentos de extracción, borradores revisables y consulta del
historial confirmado, sin confundir guardado, procesamiento y revisión.

### Resumen, perfiles y colaboración

El perfil básico puede avanzar tras identidad. El resumen requiere acordar
campos, procedencia, actualización y visibilidad inicial. Si se alimenta de
extracciones, depende de ese recorrido; si admite ingreso manual, esa capacidad
debe aprobarse en su especificación antes de implementarla.

La consulta para emergencias utiliza el panel propio y los campos visibles del
perfil entre cuentas autenticadas. No requiere una ruta que eluda los permisos.

Desarrollar primero los permisos de consulta compartida y después los aportes,
incluyendo la aceptación por el titular. Los informes aceptados deben integrarse
en el historial preservando autor y contenido aceptado. Antes de implementar,
resolver revocación, propuestas pendientes, cambios y solicitudes repetidas.

### Personal de la plataforma

La base de roles se define en identidad. Las funciones sensibles deben generar
los registros técnicos y de auditoría que necesiten desde su implementación.
Los paneles de Soporte y Administrador se incorporan cuando existan datos y
operaciones reales para gestionarlos.

El catálogo de acciones debe mantener diferenciados los tres roles. Las cuentas
del personal no obtienen por su función acceso general a documentos privados
ni permiso para aceptar informes en nombre del titular.

## 6. Decisiones a resolver por área

| Antes de implementar | Decisiones necesarias |
|---|---|
| Inicialización backend | Modelo de usuario, identidad de acceso y primeras migraciones. |
| Cuentas y acceso | Registro, estado de cuenta, sesiones, asignación de roles y recuperación según alcance. |
| Documentos | Formatos, límites, metadatos y tratamiento de guardados incompletos o repetidos. |
| Procesamiento | Documentos de prueba, campos, motor, evaluación, duración, fallos y reprocesamiento. |
| Resumen y perfil | Procedencia de datos, campos visibles, valores ausentes, identificación y búsqueda. |
| Compartición | Selección de recursos, operaciones, vigencia, revocación y descubrimiento del destinatario. |
| Informes | Contenido, presentación, aceptación, rechazo, corrección y efecto de cambios de permisos. |
| Soporte y administración | Operaciones concretas, información técnica consultable y registro de actuaciones. |
| Eliminación | Retención, tratamiento de originales y referencias, y trazabilidad. |
| Entrega desplegada | Alojamiento, HTTPS, almacenamiento privado, secretos, respaldos y restauración. |

No es necesario resolver ahora cada fila. Una decisión pendiente impide
implementar el comportamiento que dependa de ella, sin detener trabajo
independiente ya autorizado.

## 7. Recorridos de demostración del MVP

La entrega debe permitir comprobar, con cuentas y documentos ficticios:

1. Registro e inicio/cierre de sesión, sin acceso a recursos privados ajenos.
2. Carga y recuperación de un original, incluidos errores de almacenamiento.
3. Procesamiento de los casos seleccionados, revisión de datos y trazabilidad
   desde el historial al documento original.
4. Resumen de salud propio y consulta de campos visibles desde otra cuenta,
   comprobando que no se entregan campos o documentos privados.
5. Compartición selectiva, cambios de permisos y consulta limitada al alcance.
6. Propuesta de informe, aceptación del titular e incorporación con autoría,
   evitando duplicados y manteniendo pendientes fuera del historial aceptado.
7. Atención de una incidencia por Soporte y acciones de Administrador con
   permisos diferenciados, sin acceso clínico administrativo implícito.

Los casos y criterios detallados se mantendrán en sus features. La evidencia
debe distinguir resultados comprobados, pruebas manuales y limitaciones.

## 8. Features registradas y siguiente preparación

| Feature | Estado global | Revisión documental |
|---|---|---|
| [FEAT-001 — Inicialización del frontend](../features/FEAT-001-inicializacion-frontend/spec.md) | `[x]` Completada el 2026-10-28, con aprobación final del usuario. | `spec.md`, [plan técnico](../features/FEAT-001-inicializacion-frontend/plan.md) y [tareas](../features/FEAT-001-inicializacion-frontend/tasks.md) aprobados el 2026-10-26 y ajustados por reducción de alcance aprobada el 2026-10-27. Revisión técnica de código del 2026-10-28 sin hallazgos; informe y cierre registrados en las tareas. Evidencia de macOS con navegador integrado conservada; Windows y matriz completa diferidos. |
| [FEAT-002 — Inicialización del backend](../features/FEAT-002-inicializacion-backend/spec.md) | `[x]` Completada el 2026-10-29, con aprobación final del usuario. | `spec.md` y [plan técnico](../features/FEAT-002-inicializacion-backend/plan.md) aprobados el 2026-10-28. [Tareas](../features/FEAT-002-inicializacion-backend/tasks.md) aprobadas el 2026-10-28; diseño SDD completo revisado por `technical-reviewer` sin hallazgos. Implementación y controles disponibles en macOS, incluido recorrido desde copia limpia; evidencia en las tareas. Revisión técnica sin bloqueos; revisión final y cierre aprobados por el usuario el 2026-10-29. |
| [FEAT-003 — Identidad y acceso](../features/FEAT-003-identidad-acceso/spec.md) | `[~]` En progreso: tareas aprobadas e implementación autorizada el 2026-10-30. | `spec.md` aprobado el 2026-10-29. [Plan técnico](../features/FEAT-003-identidad-acceso/plan.md) aprobado el 2026-10-29. [Tareas](../features/FEAT-003-identidad-acceso/tasks.md) aprobadas el 2026-10-30. Implementación disponible, controles y evidencia en las tareas; revisión técnica de código sin hallazgos el 2026-10-30. Matriz de equipos y revisión final pendientes. Diseño SDD completo revisado por `technical-reviewer` sin hallazgos demostrables; informe en el plan. Implementación autorizada por el usuario el 2026-10-30. |

La primera feature busca una base técnica verificable con React, TypeScript,
Vite, Tailwind y pnpm según el stack aprobado. Su alcance no incluye
autenticación, historial ni pantallas de negocio definitivas por anticipación.
El alcance aprobado está implementado y cerrado.

FEAT-002 está completada con aprobación final del usuario del 2026-10-29.
Las tareas conservan evidencia de controles, copia limpia y revisión técnica
independiente, con su observación corregida.

FEAT-003 está implementada con revisión técnica independiente sin hallazgos
y disponible para revisión final del usuario. El siguiente
paso vigente es revisar el resultado y completar las comprobaciones de Windows,
navegadores y teléfonos cuando estén disponibles. Su ausencia permanece explícita;
no se cierra la feature ni se acredita la matriz por inferencia.

La aprobación de este roadmap acuerda la dirección y el orden de trabajo, sin
aprobar automáticamente futuras especificaciones ni iniciar implementación.

## 9. Calendario y evolución

No se asignan semanas, fechas de entrega ni responsables sin acordar el plazo
vigente y la disponibilidad del equipo. Este orden técnico debe trasladarse al
cronograma académico cuando se confirmen esos datos.

Actualizar el roadmap al registrar una feature, iniciar implementación o cerrar
su revisión final. Si cambia el alcance, actualizar primero sus documentos SDD
y reflejar el impacto en dependencias y orden. Conservar las decisiones y la
evidencia necesarias, evitando duplicar el historial completo del chat.


Actualización 2026-10-30: FEAT-003 aprobada para implementar. El usuario confirma
dejar pendientes las pruebas en equipos no disponibles, sin acreditarlas ni
cerrar la feature. La implementación y su revisión técnica están disponibles;
el siguiente paso es la revisión final y completar compatibilidad pendiente.
