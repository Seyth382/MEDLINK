# MEDLINK — Índice de documentación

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
| Cambios significativos registrados | [Changelog](changelog.md) |

Cada fuente conserva su estado de aprobación. Consultar el roadmap para el
avance global y los documentos de cada feature para especificaciones y evidencia.

## Funcionamiento desarrollado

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
se retoman con las primeras pantallas y recorridos funcionales. FEAT-001 quedó
completada el 2026-10-28 con aprobación final del usuario y revisión técnica
independiente sin hallazgos. El informe y el cierre se registran en las tareas;
el estado global se conserva en el roadmap.

[FEAT-003 — Identidad y acceso](../spec/features/FEAT-003-identidad-acceso/spec.md)
cuenta con spec y plan aprobados el 2026-10-29 y tareas e implementación
aprobadas el 2026-10-30. Incluye registro, sesiones, CSRF, cuotas PostgreSQL y
pantalla de cuenta. Su [evidencia](../spec/features/FEAT-003-identidad-acceso/tasks.md#12-evidencia-de-implementación--2026-10-30)
conserva controles, recorrido integrado y copia limpia. Windows y la matriz
completa siguen pendientes; el estado global y la revisión final están en roadmap.

Las guías de módulos de negocio se incorporarán cuando esos módulos existan.

## Organización de la documentación

Guías disponibles:

- `development/`: [base del backend](development/backend.md) y
  [revisión técnica con technical-reviewer](development/technical-review.md).

Las siguientes carpetas se crearán cuando tengan contenido real:

- `modules/`: explicación del funcionamiento implementado por módulo.
- `decisions/`: decisiones técnicas relevantes y sus motivos.
- `sessions/`: notas breves para retomar trabajo cuando sean útiles.

El changelog conserva el registro de cambios. Este índice orienta la lectura;
las guías de módulos explicarán el funcionamiento vigente y las notas de sesión
apoyarán la continuidad del trabajo.
