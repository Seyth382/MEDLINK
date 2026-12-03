# MEDLINK — Índice de documentación

[FEAT-030 — Administración](modules/administration.md) incluye Cuentas,
Personal, Auditoría y el procedimiento interno para habilitar el rol
Administrador. El estado de revisión se registra en las
[tareas](../spec/features/FEAT-030-panel-administracion/tasks.md).

Disponible en desarrollo: [Calendario](modules/calendar.md) reúne citas de
Consultas y el registro diario de medicamentos de
[FEAT-028](../spec/features/FEAT-028-calendario/spec.md).

Disponible en desarrollo: [FEAT-025 — Ventana de Consultas](../spec/features/FEAT-025-ventana-consultas/spec.md).
La [agenda personal](modules/appointments.md) permite anotar, editar y retirar
consultas próximas y mostrarlas en Inicio. El estado de revisión está en las
[tareas](../spec/features/FEAT-025-ventana-consultas/tasks.md).

Completada: [FEAT-024 — Medicamentos por tratamiento](../spec/features/FEAT-024-medicamentos-por-tratamiento/spec.md).
La [pantalla de Medicamentos](modules/medications.md) permite registrar, editar
y eliminar medicamentos con o sin tratamiento y consultarlos en Inicio. La
[evidencia](evidence/FEAT-024/README.md) reúne controles y el recorrido visual. El
[roadmap](../spec/constitution/roadmap.md) registra el estado de la entrega.

Completada: [FEAT-023 — Medicamentos y otros tratamientos por separado](../spec/features/FEAT-023-medicamentos-otros-tratamientos/spec.md).
Separa el cuestionario, los editores de Mi perfil y las categorías del resumen de Inicio.
El [funcionamiento](modules/profiles.md#recorrido-y-datos) y la
[evidencia](evidence/FEAT-023/README.md) describen la conservación de datos
anteriores. Las [17 tareas](../spec/features/FEAT-023-medicamentos-otros-tratamientos/tasks.md)
se completaron con revisión final y cierre aprobados el 2026-11-28.

Completada: [FEAT-022 — Ventana de Exámenes](../spec/features/FEAT-022-ventana-examenes/spec.md).
SDD y tareas aprobados el 2026-11-23, con implementación autorizada.
[Funcionamiento de Exámenes](modules/exams.md): selección propia, tratamientos,
paginación, fuentes privadas y recuperación. Verificación y revisión final
registradas en las [tareas](../spec/features/FEAT-022-ventana-examenes/tasks.md).
18/18 tareas completadas, revisión técnica sin hallazgos y
[evidencia](evidence/FEAT-022/README.md). Cierre aprobado el 2026-11-28.

Completada: [FEAT-021 — Historial por tratamientos](../spec/features/FEAT-021-historial-tratamientos/spec.md).
SDD aprobado el 2026-11-23 e implementación disponible. El
[historial](modules/history.md) explica tratamientos, color de tarjetas, pertenencia,
«Sin tratamiento», cronología y contratos privados. El estado del trabajo
y la [evidencia](evidence/FEAT-021/README.md) se registran en las
[tareas](../spec/features/FEAT-021-historial-tratamientos/tasks.md).
La revisión técnica concluyó sin hallazgos pendientes. La revisión final del
usuario quedó registrada el 2026-11-23.

Completada: [FEAT-020 — Avatar de perfil elegible](../spec/features/FEAT-020-avatar-perfil/spec.md).
Spec, plan y [16 tareas](../spec/features/FEAT-020-avatar-perfil/tasks.md) aprobados el
2026-11-17; implementación autorizada. [Funcionamiento](modules/profiles.md#avatar-privado-de-la-cuenta)
y [evidencia](evidence/FEAT-020/README.md) de la preferencia privada y el selector.
618 pruebas backend y 321 frontend, controles/build y revisión técnica sin
hallazgos; 16/16 tareas. Revisión final y cierre aprobados por el usuario
el 2026-11-23.

Completada: [FEAT-019 — Búsqueda de usuarios desde el header](../spec/features/FEAT-019-busqueda-header/spec.md).
Spec, plan y [18 tareas](../spec/features/FEAT-019-busqueda-header/tasks.md) aprobados
el 2026-11-16, con implementación autorizada. [Funcionamiento del buscador](modules/dashboard.md)
y [evidencia](evidence/FEAT-019/README.md). Revisión final y cierre aprobados
por el usuario el 2026-11-23: 18/18 tareas. Soporte y Administración conserva
su preparación pendiente.

Este índice permite recuperar el contexto del proyecto y encontrar la explicación
del funcionamiento desarrollado. Las reglas de documentación están en las
[convenciones](../spec/constitution/conventions.md#11-documentación-y-estado-sdd).

## Guía de lectura

| Para conocer | Fuente |
|---|---|
| Instalar, ejecutar y verificar frontend, backend y Compose | [README del proyecto](../README.md) |
| Propósito, alcance y reglas del producto | [Misión](../spec/constitution/mission.md) |
| Tecnologías y versiones acordadas | [Stack tecnológico](../spec/constitution/tech-stack.md) |
| Organización, responsabilidades e integración previstas | [Arquitectura](../spec/constitution/architecture.md) |
| Orden de desarrollo y estado global | [Roadmap](../spec/constitution/roadmap.md) |
| Convenciones de código, pruebas y documentación | [Convenciones](../spec/constitution/conventions.md) |
| Flujo SDD y reglas de actuación de agentes | [AGENTS.md](../AGENTS.md) |
| Invocación y límites del revisor técnico independiente | [Guía de revisión técnica](development/technical-review.md) |
| Decisión de navegación por rutas y alcance de su confirmación | [ADR-001](decisions/ADR-001-navegacion-por-rutas.md) |
| Cambios significativos registrados | [Changelog](changelog.md) |

Cada fuente conserva su estado de aprobación. Consultar el roadmap para el
avance global y los documentos de cada feature para especificaciones y evidencia.

Completada: [FEAT-018 — Aportes de informes y aceptación del titular](../spec/features/FEAT-018-aportes-informes/spec.md).
SDD completo y tareas aprobados por el usuario el 2026-11-12. Aporte adicional
por documento, borradores privados, envío inmutable, decisiones del titular,
retirada y correcciones vinculadas; aceptados en el historial mixto.
[Funcionamiento](modules/reports.md) y [evidencia](evidence/FEAT-018/README.md).
Pasaron 551 pruebas backend y 270 frontend, controles y build; migraciones
aditivas aplicadas localmente. Revisión técnica y seguimiento sin hallazgos
pendientes tras corregir dos observaciones medias. Revisión final y cierre
aprobados por el usuario el 2026-11-12: 72/72 tareas completadas.

Completada: [FEAT-017 — Compartición selectiva de documentos](../spec/features/FEAT-017-comparticion-documentos/spec.md).
SDD completo aprobado e implementación autorizada el 2026-11-12. Compartir un
original con una cuenta, gestionar/revocar accesos y consultar recibidos ya está
implementado con API separada, recuperación y permisos en backend. Ver
[funcionamiento](modules/sharing.md) y
[evidencia](evidence/FEAT-017/README.md).
Revisión técnica independiente sin hallazgos pendientes. Pasan 496 pruebas
backend y 241 frontend, controles y build. Revisión final y cierre aprobados
por el usuario el 2026-11-12: 60/60 tareas completadas.

Completada: [FEAT-016 — Búsqueda y consulta de perfiles](../spec/features/FEAT-016-busqueda-perfiles/spec.md).
SDD e implementación aprobados por el usuario el 2026-11-12. Mi perfil permite
el manejo del usuario y sus reservas; Inicio enlaza a búsqueda por usuario o
nombre y consulta de identidad permitida y salud visible. Pasan 445 pruebas
backend y 217 frontend, controles y build; [evidencia](evidence/FEAT-016/README.md).
Revisión técnica y seguimiento sin hallazgos pendientes; revisión final y cierre
aprobados por el usuario el 2026-11-12. FEAT-016 completada, 50/50 tareas.

Disponible: [FEAT-015 — Visibilidad del resumen de salud](../spec/features/FEAT-015-visibilidad-resumen-salud/spec.md).
SDD aprobado e implementación autorizada por el usuario el 2026-11-11.
Mi perfil permite configurar cinco secciones y consultar su vista previa filtrada
en backend, con persistencia y recuperación. Pasan 362 pruebas backend y 195
frontend, controles y build; [evidencia](evidence/FEAT-015/README.md).
Revisión técnica independiente sin hallazgos; revisión final y cierre aprobados
por el usuario el 2026-11-12. FEAT-015 completada, 42/42 tareas.
Estado global en el [roadmap](../spec/constitution/roadmap.md).

## Funcionamiento desarrollado

[Aportes de informes](modules/reports.md): permisos, ciclo privado/propuesto/aceptado,
contratos, recuperación y coordinación con [Compartición](modules/sharing.md)
y [Historial](modules/history.md).


La base de backend de FEAT-002 incluye Django/DRF, usuario por correo,
PostgreSQL e integración Compose. La [guía del backend](development/backend.md)
explica identidad, contrato HTTP, configuración y aislamiento; el
[README](../README.md#desarrollo-integrado-con-docker-compose) contiene los comandos.
La evidencia y la revisión de implementación se mantienen en las
[tareas](../spec/features/FEAT-002-inicializacion-backend/tasks.md).
FEAT-002 quedó completada el 2026-10-29 con aprobación final del usuario;
el cierre y las limitaciones conservadas están en las tareas.

La base del frontend de FEAT-001 está implementada en `src/frontend/`.
El [README](../README.md#funcionamiento-de-la-base) explica su entrada,
configuración, estilos y pruebas, y documenta los comandos y las limitaciones
de verificación. La evidencia está en las
[tareas de la feature](../spec/features/FEAT-001-inicializacion-frontend/tasks.md#7-evidencia-de-implementación).
Los criterios del alcance reducido, aprobado el 2026-10-27, están cubiertos por
la evidencia registrada. Windows y la matriz completa de navegadores y teléfonos
quedan como validación diferida fuera de los requisitos de cierre y avance,
por ajuste aprobado el 2026-10-31; se retoman cuando se acuerde y haya equipos.
FEAT-001 quedó
completada el 2026-10-28 con aprobación final del usuario y revisión técnica
independiente sin hallazgos. El informe y el cierre se registran en las tareas;
el estado global se conserva en el roadmap.

[FEAT-003 — Identidad y acceso](../spec/features/FEAT-003-identidad-acceso/spec.md)
cuenta con spec y plan aprobados el 2026-10-29 y tareas e implementación
aprobadas el 2026-10-30. Incluye registro, sesiones, CSRF, cuotas PostgreSQL y
pantalla de cuenta. Su [evidencia](../spec/features/FEAT-003-identidad-acceso/tasks.md#12-evidencia-de-implementación--2026-10-30)
conserva controles, recorrido integrado y copia limpia. El ajuste aprobado el
2026-10-31 difiere Windows y la matriz completa fuera del cierre y avance,
manteniendo el diseño adaptable. El usuario aprobó el resultado y cerró la feature
el 2026-10-31; el [cierre](../spec/features/FEAT-003-identidad-acceso/tasks.md#16-revisión-final-y-cierre--2026-10-31)
conserva la evidencia. El seguimiento de la validación diferida está en roadmap.

[FEAT-004 — Navegación por rutas](../spec/features/FEAT-004-navegacion-rutas/spec.md)
tiene spec, [plan](../spec/features/FEAT-004-navegacion-rutas/plan.md) y
[tareas](../spec/features/FEAT-004-navegacion-rutas/tasks.md) aprobados el 2026-11-01.
La implementación y sus controles están disponibles; revisión final y cierre
aprobados por el usuario el 2026-11-03, con registro en la sección 15 de tareas.
La [guía de navegación](development/frontend-navigation.md) explica
rutas, coordinación persistente, recuperación de página y separación HTTP.
Las tareas conservan evidencia y límites de las pruebas y de la copia limpia.

[FEAT-009 — Documentos personales](../spec/features/FEAT-009-documentos-personales/spec.md)
tiene especificación aprobada por el usuario el 2026-11-07.
Cubre carga, listado, detalle y descarga privada, retomando los acuerdos de
formatos, tamaño y metadatos de la misión. El usuario confirmó reutilizar el
documento ante el mismo archivo y dejar edición y eliminación para después.
El [plan técnico de alto nivel](../spec/features/FEAT-009-documentos-personales/plan.md)
quedó aprobado el mismo día tras confirmar validación local con Pillow/pypdf,
límites y recuperación bajo demanda. Las
[52 tareas](../spec/features/FEAT-009-documentos-personales/tasks.md) fueron
completadas; revisión final y cierre aprobados por el usuario el 2026-11-07,
con registro en [tareas, sección 16](../spec/features/FEAT-009-documentos-personales/tasks.md#16-revisión-final-y-cierre--2026-11-07). El [módulo documental](modules/documents.md) describe el
recorrido y la API; la [guía operativa](development/documents.md), diagnóstico y
reconciliación sin borrado. El borrador anterior se retiró
el 2026-11-01 y
no se considera una especificación aprobada de esta feature.

[FEAT-005 — Configuración inicial del perfil](../spec/features/FEAT-005-perfil-resumen-inicial/spec.md)
tiene spec, [plan](../spec/features/FEAT-005-perfil-resumen-inicial/plan.md) y
[tareas](../spec/features/FEAT-005-perfil-resumen-inicial/tasks.md) aprobados el
2026-11-02, con implementación y verificación autorizadas. El
[perfil implementado](modules/profiles.md) permite cuestionario, revisión y
edición privada. Revisión final y cierre aprobados por el usuario el 2026-11-03,
con registro en la sección 15 de tareas. Su resumen y recorrido se integran con
el dashboard de FEAT-006. FEAT-004 está integrada en `main` mediante PR #3.

## Evaluación de extracción preparada

[FEAT-010 — Preparación de la evaluación de extracción](../spec/features/FEAT-010-evaluacion-extraccion/spec.md):
especificación aprobada el 2026-11-07 para casos ficticios de laboratorio,
referencias con procedencia y reglas de evaluación antes de motor e integración.
Su [plan técnico](../spec/features/FEAT-010-evaluacion-extraccion/plan.md)
también está aprobado. Las
[39 tareas](../spec/features/FEAT-010-evaluacion-extraccion/tasks.md) derivan
exclusivamente de spec y plan, con dependencias y resultados verificables;
fueron aprobadas con implementación el 2026-11-08. Disponible el
[conjunto de laboratorio](evaluation/laboratory/README.md), con doce archivos,
referencias, revisión visual, catálogo, guía y plantilla. Verificador y 13 pruebas
correctos; generaciones idénticas byte a byte. Revisión técnica independiente sin
hallazgos. Revisión final y cierre aprobados por el usuario el 2026-11-08;
39 tareas completadas, con registro en
[tareas, sección 15](../spec/features/FEAT-010-evaluacion-extraccion/tasks.md#15-revisión-final-y-cierre--2026-11-08).
El conjunto no incluye ejecución ni selección de un motor de extracción.

## Evaluación local completada

[FEAT-011 — Evaluación local de herramientas de extracción de laboratorio](../spec/features/FEAT-011-evaluacion-motores-extraccion/spec.md)
tiene especificación aprobada por el usuario el 2026-11-08: dos alternativas
locales, tres pasadas de los doce casos, coincidencia estricta y máximo de 30
segundos por documento para recomendar una futura integración; también admite
concluir que ninguna cumple. Sin envío de archivos a terceros. Confirmó
Tesseract frente a RapidOCR, lectura directa
de PDF con texto, proyecto uv e imagen Docker separados y 2 CPU/4 GiB por
ejecución. El [plan](../spec/features/FEAT-011-evaluacion-motores-extraccion/plan.md)
quedó aprobado el mismo día, con autorización exclusiva para preparar las
[49 tareas](../spec/features/FEAT-011-evaluacion-motores-extraccion/tasks.md)
desde spec y plan. El usuario aprobó las tareas y autorizó implementar el
2026-11-09; revisión humana y aprobación final confirmadas ese mismo día;
revisión técnica independiente del SDD completo sin hallazgos, bloqueos ni
decisiones adicionales necesarias, registrada en el plan, sección 7.
Disponibles [guía](evaluation/extraction/README.md),
[informe final](evaluation/extraction/report.md), 72 intentos reales y
34 pruebas con Ruff correctos. Recalculados seis informes tras confirmación
humana; conservados originales, predicciones y evidencia provisional.
[Evidencia compactada](evaluation/extraction/evidence/README.md) con informes
accesibles y restauración completa verificada. FEAT-011 cerrada el 2026-11-09, 49/49 tareas. Integración del motor pendiente de
una feature posterior; [cierre](../spec/features/FEAT-011-evaluacion-motores-extraccion/tasks.md#17-revisión-humana-informes-finales-y-cierre--2026-11-09).

## Extracción de laboratorio implementada

[FEAT-012 — Extracción de laboratorio y revisión del titular](../spec/features/FEAT-012-extraccion-revision-laboratorio/spec.md)
tiene SDD completo aprobado e implementación autorizada el 2026-11-09.
Disponible extracción manual local, revisión/correcciones y confirmado inmutable
por documento. El [módulo](modules/processing.md) explica estados y contrato;
la [guía operativa](development/processing.md), preparación y diagnóstico.
Evidencia y revisiones en las [tareas](../spec/features/FEAT-012-extraccion-revision-laboratorio/tasks.md).
Implementación y revisión técnica completadas, con hallazgos resueltos y
seguimiento sin pendientes. Revisión final y cierre aprobados por el usuario
el 2026-11-10; FEAT-012 completada, 60/60 tareas. El pulido visual posterior
está implementado/verificado, revisado técnicamente y aprobado visualmente por
el usuario el 2026-11-10, con registro separado en tareas §17.

## Historial cronológico

[Funcionamiento y API del historial](modules/history.md): consulta propia de
laboratorios confirmados, orden por emisión revisada, paginación por URL y
acceso a resultados/documento. SDD e implementación autorizados el 2026-11-11;
[evidencia y tareas](../spec/features/FEAT-013-historial-cronologico/tasks.md).
Implementación verificada: 248 pruebas backend y 152 frontend, controles y build
correctos; revisión técnica y seguimiento sin hallazgos. Revisión final y cierre
aprobados por el usuario el 2026-11-11: 35/35 tareas, fase 3 completada.
Posibles ajustes posteriores se definirán cuando se soliciten.

## Dashboard de inicio completado

[FEAT-006 — Dashboard de inicio](../spec/features/FEAT-006-dashboard-inicio/spec.md)
tiene especificación, [plan técnico](../spec/features/FEAT-006-dashboard-inicio/plan.md)
y [tareas](../spec/features/FEAT-006-dashboard-inicio/tasks.md) aprobados el
2026-11-03. El [dashboard implementado](modules/dashboard.md) integra resumen
propio, estados, procedencia, recordatorio y edición mediante perfil, con
recursos originales y navegación móvil modal. Controles: 83 pruebas frontend,
114 backend y copia limpia; evidencia y límites en tareas, sección 12.
Revisión técnica independiente sin hallazgos. Revisión final y cierre aprobados
por el usuario el 2026-11-03; registro en la sección 15 de tareas. El conjunto
de evaluación de extracción está preparado en FEAT-010; el trabajo futuro
se sigue en el roadmap.

## Ampliación del perfil personal

[FEAT-014](../spec/features/FEAT-014-ampliacion-perfil-personal/spec.md) tiene
especificación, plan y tareas aprobados e implementación autorizada el 2026-11-11.
Disponible la vista general en `/perfil`, editores por sección con profesión
declarada y cuestionario separado. El [módulo de perfiles](modules/profiles.md)
explica datos, API, recuperación y privacidad; [evidencia](evidence/FEAT-014/README.md)
y [tareas](../spec/features/FEAT-014-ampliacion-perfil-personal/tasks.md) registran
274 pruebas backend, 172 frontend, migración, controles, capturas y límites.
Revisión independiente sin hallazgos pendientes; revisión final y cierre
aprobados por el usuario el 2026-11-11. FEAT-014 completada, 44/44 tareas.

## Organización de la documentación

Guías disponibles:

- `development/`: [base del backend](development/backend.md),
  [navegación y sesión](development/frontend-navigation.md) y
  [revisión técnica con technical-reviewer](development/technical-review.md).
- `decisions/`: [navegación por rutas](decisions/ADR-001-navegacion-por-rutas.md),
  con contexto, decisión confirmada y consecuencias para la preparación.

Las siguientes carpetas se crearán cuando tengan contenido real:

- `modules/`: explicación del funcionamiento implementado por módulo.
- `sessions/`: notas breves para retomar trabajo cuando sean útiles.

El changelog conserva el registro de cambios. Este índice orienta la lectura;
las guías de módulos explicarán el funcionamiento vigente y las notas de sesión
apoyarán la continuidad del trabajo.

## Perfil personal

[Funcionamiento y API del perfil](modules/profiles.md): cuestionario opcional,
persistencia privada por paso, concurrencia y recuperación de operaciones de
FEAT-005, implementada desde la autorización del 2026-11-02 y cerrada con
aprobación final del usuario el 2026-11-03.

## Diseños de acceso completados

[FEAT-007 — Diseño visual del login](../spec/features/FEAT-007-diseno-login/spec.md):
SDD e implementación autorizados el 2026-11-04. Presentación adaptable disponible
y verificada, con recursos compartidos y acceso existente. Funcionamiento en la
[guía de navegación](development/frontend-navigation.md#presentación-del-login);
[evidencia y tareas](../spec/features/FEAT-007-diseno-login/tasks.md). Revisión
técnica sin hallazgos. Revisión final y cierre aprobados por el usuario el
2026-11-04; feature completada.

[FEAT-008 — Diseño visual de creación de cuenta](../spec/features/FEAT-008-diseno-registro/spec.md):
SDD e implementación autorizados el 2026-11-04. Registro adaptable y contenedor
compartido con ingreso, conservando el recorrido existente. Funcionamiento en la
[guía de navegación](development/frontend-navigation.md#presentación-del-login);
[controles y evidencia](../spec/features/FEAT-008-diseno-registro/tasks.md).
Implementación verificada y revisada, sin hallazgos pendientes. Revisión final
y cierre aprobados por el usuario el 2026-11-04; feature completada.
