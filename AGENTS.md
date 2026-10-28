# MEDLINK — Instrucciones para agentes

## Contexto y fuentes

MEDLINK es una aplicación web de historial médico personal con colaboración
entre usuarios mediante permisos y aceptación de aportes por el titular.
La definición del producto, su alcance y las decisiones pendientes están en
[`spec/constitution/mission.md`](spec/constitution/mission.md).

- Seguir las instrucciones explícitas del usuario y los `AGENTS.md` aplicables.
- Consultar la constitución relevante en `spec/constitution/` y el `spec.md`,
  `plan.md` y `tasks.md` de la feature activa antes de implementarla.
- Respetar el estado de cada documento: un borrador o mockup no es una decisión
  aprobada. Ante conflictos relevantes, exponerlos antes de cambiar comportamiento.
- Consultar código, contratos, pruebas y decisiones existentes según la tarea.
  Los antecedentes académicos están referenciados en la misión.
- Mantener aquí reglas de trabajo; documentar producto, arquitectura, estado
  y tareas en sus fuentes correspondientes, evitando duplicarlos.

## Desarrollo mediante SDD

1. Preparar `spec.md`: problema, usuarios, alcance, reglas y criterios de aceptación.
2. Preparar `plan.md`: enfoque técnico de alto nivel derivado de la especificación.
3. Preparar `tasks.md`: tareas verificables derivadas del plan y la especificación.
4. Implementar lo aprobado, verificar resultados y entregar para revisión final.

- Revisar cada etapa antes de avanzar. No implementar una feature hasta que
  especificación, plan y tareas estén aprobados. Si el usuario autoriza varias
  etapas juntas, respetar esa autorización sin volver a pedirla.
- Registrar aprobaciones reales con fecha. Crear un documento no lo aprueba;
  preparar SDD no significa que la implementación esté en progreso.
- Organizar features en `spec/features/FEAT-XXX-nombre/`. Crear únicamente los
  documentos y directorios correspondientes a la etapa autorizada.
- Trabajar dentro del alcance activo. Resolver decisiones locales y reversibles
  de forma autónoma. Consultar cuando falte una decisión necesaria que afecte
  alcance, arquitectura, integridad o permisos; continuar el trabajo independiente.

### Revisión técnica independiente

- Delegar a `technical-reviewer` la revisión del diseño SDD (`spec.md`, `plan.md`
  y `tasks.md`) antes de solicitar la aprobación humana que habilita implementar.
  Después de implementar y ejecutar los controles pertinentes, delegar la
  revisión del código, las pruebas y su evidencia antes de la revisión final.
- El revisor devuelve un informe; no modifica archivos ni implementa soluciones.
  El agente principal registra resultados y su tratamiento en los documentos SDD
  correspondientes, corrige dentro del alcance aprobado y solicita una nueva
  revisión de los hallazgos afectados cuando corresponda.
- Resolver los hallazgos críticos o altos antes de avanzar con el trabajo
  afectado; cualquier aceptación de riesgos o decisión importante corresponde
  al usuario. La revisión técnica no sustituye aprobaciones humanas ni cierra features.
- Seguir la [guía de revisión técnica](docs/development/technical-review.md)
  para invocación, evidencia y límites de permisos. Si el cliente no permite
  seleccionar el agente configurado, informar la limitación; no presentar una
  autorrevisión como revisión independiente.

## Implementación y dependencias

- Stack definido: React, TypeScript, Vite y Tailwind CSS; Python, Django,
  Django REST Framework y PostgreSQL. No sustituirlo sin autorización.
- Concretar versiones, gestores de paquetes y herramientas en la preparación
  técnica. No heredar elecciones de otros proyectos ni añadir dependencias
  importantes fuera del plan aprobado.
- Mantener frontend y backend separados; aplicar validaciones y permisos en
  el backend. Respetar la arquitectura acordada, evitando capas especulativas.
- Priorizar código legible, TypeScript estricto y convenciones habituales de
  Python. Usar español en interfaz y documentación.
- Consultar documentación oficial compatible con las versiones utilizadas
  cuando una decisión dependa del comportamiento de una herramienta externa.

## Protección de datos e integridad

- Comprobar autorización por recurso y operación, incluida lectura, descarga
  y propuesta o aceptación de informes. No deducir permisos de una profesión
  declarada ni crear excepciones de emergencia sin especificación aprobada.
- Guardar originales en almacenamiento privado y validar archivos en el backend.
  No construir rutas a partir del nombre enviado por el usuario.
- Preservar fuentes y autoría. No incorporar aportes ajenos al historial aceptado
  sin aprobación del titular ni reemplazar confirmados silenciosamente al reprocesar.
- Distinguir guardado, procesamiento y aceptación. No informar éxito ante un fallo,
  perder originales ni inventar datos médicos ausentes.
- Usar datos ficticios y entornos aislados para desarrollo y pruebas. No incluir
  documentos personales, contenido médico real o secretos en código, fixtures,
  commits o logs. Mantener secretos en configuración externa.
- No enviar documentos a terceros ni ejecutar borrados o migraciones destructivas
  sin alcance y tratamiento de datos explícitamente autorizados.

## Validación y comandos

- Ejecutar chequeos proporcionales al cambio; priorizar permisos, aislamiento
  entre usuarios, persistencia y recuperación, procesamiento y aceptación de aportes.
- Comprobar criterios de aceptación con evidencia. No añadir pruebas para cambios
  puramente documentales ni afirmar que pasaron comprobaciones no ejecutadas.
- Consultar `README.md`, scripts y lockfiles existentes para instalar, ejecutar
  y verificar. Si todavía no están definidos, documentar los comandos reales
  cuando se inicialice el componente; no inventar comandos ni mezclas de gestores.
- Si una verificación no puede ejecutarse, explicar el motivo y la limitación.

## Git, documentación y entrega

- Revisar el estado de Git cuando exista repositorio y conservar cambios ajenos.
- Mantener `main` como rama principal y crear ramas de trabajo con prefijo
  `codex/`, siguiendo el ciclo de integración y eliminación de las
  [convenciones](spec/constitution/conventions.md#10-git-y-revisión-de-cambios).
  Usar Conventional Commits cuando se soliciten commits. No publicar,
  desplegar o integrar ramas sin autorización.
- Mantener estado en `spec/constitution/roadmap.md`, tareas en la feature y
  decisiones relevantes en `docs/decisions/` cuando esos documentos correspondan.
  Actualizar `docs/changelog.md` para cambios significativos.
- Registrar aclaraciones confirmadas en su documento de referencia sin aprobar
  por inferencia el resto del documento ni avanzar a otra etapa.
- Entregar qué cambió, qué se verificó y qué queda pendiente. Cerrar una feature
  cuando cumpla sus criterios, tenga documentación actualizada y revisión final
  del usuario; no confundir implementación disponible con cierre aprobado.
