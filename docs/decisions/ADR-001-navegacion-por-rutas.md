# ADR-001 — Navegación por rutas

Fecha: 2026-11-01.
Estado: Decisión confirmada; implementada en FEAT-004, pendiente de revisión final humana.

## Contexto

FEAT-003 quedó cerrada con registro, ingreso y cuenta alternados mediante estado
React en una misma URL. El usuario quiere ordenar el desarrollo conforme al
recorrido real de la aplicación y solicita definir navegación por rutas.

## Decisión y alcance de la confirmación

La aplicación tendrá navegación por rutas: las pantallas navegables tendrán su
propia URL y se podrán recorrer mediante enlaces, apertura directa y los
controles Atrás/Adelante del navegador. La URL identificará la pantalla; su
acceso continuará sujeto a la sesión y a los permisos verificados por el backend.

La confirmación inicial definió la dirección de navegación sin aprobar por
anticipación catálogo de URLs, contenido, biblioteca o implementación.
Posteriormente, el 2026-11-01, el usuario aprobó la especificación completa de
[FEAT-004](../../spec/features/FEAT-004-navegacion-rutas/spec.md) y autorizó preparar
su plan técnico. El mismo día aprobó también el
[plan](../../spec/features/FEAT-004-navegacion-rutas/plan.md), incluida la selección
del router, y autorizó preparar tareas. Posteriormente aprobó las tareas y
solicitó implementar la feature el 2026-11-01. La implementación y evidencia
están disponibles; su revisión final y cierre siguen pendientes.

## Consecuencias

- Por solicitud del usuario del 2026-11-01, navegación queda como FEAT-004 y
  documentos se planificará cuando corresponda. Se retira el borrador previo de
  documentos; sus confirmaciones parciales se conservan en la misión, sin nuevo
  identificador ni planificación activa para esa capacidad.
- Cada nueva pantalla se integrará con la navegación y sus estados de sesión.
  Las funciones futuras se habilitarán al disponer de comportamiento implementado.
- Comprobar enlaces directos, recarga e historial en desarrollo y preview. La
  configuración para desplegar deberá contemplar la apertura directa de rutas;
  el alojamiento sigue pendiente y esta decisión no autoriza desplegar.
- El mecanismo y la dependencia de navegación se definieron en el plan aprobado,
  con documentación oficial compatible con las versiones fijadas. Su incorporación
  efectiva quedó autorizada con las tareas el 2026-11-01 y está registrada en
  la evidencia de FEAT-004.
- FEAT-003 conserva su cierre y evidencia histórica. La migración de navegación
  constituye trabajo nuevo y debe preservar registro, sesiones, CSRF y permisos.

La [arquitectura](../../spec/constitution/architecture.md#5-frontend-y-api)
recoge la dirección vigente y el [roadmap](../../spec/constitution/roadmap.md)
mantiene el orden y estado de las features.
