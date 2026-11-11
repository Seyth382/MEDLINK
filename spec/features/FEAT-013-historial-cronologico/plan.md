# FEAT-013 — Plan técnico del historial cronológico

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-11.
Base: [spec.md](spec.md), aprobada el 2026-11-11.
Aprobación del plan completo: Usuario, 2026-11-11.
Autorización de implementación: Usuario, 2026-11-11.
Revisión final y cierre aprobados: Usuario, 2026-11-11.
Estado de la feature: Completada; 35/35 tareas.

## 1. Enfoque técnico

Extender `apps.health` con una consulta sobre `LaboratoryRecord` y añadir una
pantalla React `history`. PostgreSQL resolverá orden, paginación y resumen desde
los confirmados existentes, según la
[decisión previa al plan](spec.md#13-decisión-técnica-confirmada-antes-del-plan--2026-11-11).
No se añaden tablas, campos precalculados ni migraciones de datos; los comandos
de confirmación siguen siendo los de FEAT-012.

Se mantienen las versiones fijadas de Django/DRF, PostgreSQL, React, TypeScript
y React Router, y las herramientas existentes de pnpm, uv y Compose. El alcance
no requiere nuevas dependencias ni servicios. Las reglas visibles, contenido,
fechas y criterios de aceptación permanecen en la spec.

| Responsabilidad | Ubicación prevista |
|---|---|
| Consulta autorizada y proyección del listado | `apps.health`, sobre sus registros y la relación con `documents.Document`. |
| API de lectura paginada | Vistas, serializers y rutas de `apps.health`, con la base de acceso existente. |
| Pantalla, cliente tipado y paginación por URL | `src/features/history/`, integrada en `app/App.tsx` y el dashboard. |
| Resultados completos, fuente y descarga | Reutilizar `processing` y `documents`, con la sesión de `auth`. |

## 2. Hoja de ruta de implementación

### 1. Preparar la consulta de salud en PostgreSQL

Partir de `LaboratoryRecord` filtrado por `document.owner` de la sesión. Derivar
del JSONB confirmado la fecha de emisión como fecha SQL nullable, su modo y la
cantidad de filas incluidas, mediante expresiones ORM y funciones JSONB
encapsuladas en una consulta del módulo. Aplicar el orden de spec §5 con nulos
al final y sus desempates, antes de paginar en la base de datos.

Proyectar únicamente los campos del listado y los metadatos documentales
necesarios mediante la relación existente. El contenido completo y los
artefactos no se transportan para formar tarjetas ni se carga todo el historial
en Python. La consulta no llama a `processing.snapshot`, abre originales ni
reconcilia intentos; su resultado depende de PostgreSQL y los confirmados.

### 2. Exponer un recurso de lectura paginado

Añadir `GET /api/history/` mediante rutas de `apps.health` e integración en
`config/urls.py`; la sonda técnica `/api/health/` conserva su función. Reutilizar
`AccessView`, serializers explícitos y `PageNumberPagination`, con tamaño fijo
de veinte y parámetro `page` entero positivo. Responder con la estructura
existente `count`, `next`, `previous`, `results` y la proyección de spec §4.

Distinguir página inválida con HTTP 404 y código `invalid_page`, del listado
vacío en primera página y de HTTP 503 `unavailable`. Mantener las respuestas de
sesión y `no-store` existentes. Filtrar antes de contar, ordenar y serializar;
no aceptar otro titular ni permitir escrituras desde este recurso.

### 3. Integrar React con la navegación y sesión existentes

Crear `history` con cliente `fetch`, validación de la respuesta y pantalla
adaptable usando estilos y recursos vigentes. Registrar `/historial` dentro
del control de sesión de `App` y activar la entrada del dashboard en escritorio
y móvil. Reutilizar las rutas documentales para resultados y fuente, sin otra
pantalla de revisión.

Usar `location.search` como fuente de la página; los enlaces anterior/siguiente
actualizan la URL y cada lectura reemplaza el conjunto visible. Validar página
y enlaces de la API y construir destinos locales. Identificar solicitudes por
cuenta y ubicación, abortar o descartar respuestas obsoletas y retirar datos
durante incertidumbre de sesión con los mecanismos de `useAccess`.

Renderizar los grupos de fecha de la página recibida, incluyendo su continuación
entre páginas. Formatear las fechas de calendario sin convertirlas a instantes;
reutilizar el formato de fecha/hora técnica para la confirmación. Reconsultar al
volver a la ruta o reintentar, sin caché médica persistente. La disponibilidad
del original se comprueba en las consultas y descargas existentes, no por tarjeta.

### 4. Verificar el recorrido y documentar la integración

Usar pytest con PostgreSQL para la consulta, contrato, aislamiento y límites de
página; cubrir fechas y desempates en fronteras de paginación con confirmados
ficticios creados mediante las reglas existentes. Comprobar SQL/proyección y
consultas para descartar carga completa del historial y consultas por tarjeta.

Usar Vitest/Testing Library para URL, navegación, estados y respuestas tardías.
Completar un recorrido con API real, dos cuentas y más de una página; verificar
acceso a resultados/original, fuente inaccesible, confirmados previos y nueva
confirmación. Comparar los datos persistidos antes y después de las consultas.
Comprobar teclado y presentación a 360/1280 px; ejecutar los controles existentes
de los componentes afectados y regresiones de sesión, documentos y procesamiento.

Registrar evidencia y limitaciones en las futuras tareas y documentar el
funcionamiento implementado en `docs/modules/`, con sus índices y roadmap.
Antes de implementar corresponde la revisión del SDD completo; después, revisión
independiente del código y evidencia y revisión final del usuario. La preparación
de este plan no ejecuta controles del producto.

## 3. Fundamento y estado de revisión

La lectura del código existente se contrastó con fuentes oficiales el 2026-11-11:

- Django 5.2: [consultas JSONField y KT](https://docs.djangoproject.com/en/5.2/topics/db/queries/#querying-jsonfield)
  y [orden de valores nulos](https://docs.djangoproject.com/en/5.2/ref/models/expressions/#using-f-to-sort-null-values).
- PostgreSQL 17: [operadores y funciones JSONB](https://www.postgresql.org/docs/17/functions-json.html).
- DRF: [paginación por número de página](https://www.django-rest-framework.org/api-guide/pagination/#pagenumberpagination),
  ya utilizada en Documentos; se limitará al parámetro numérico previsto.

Estas capacidades sustentan el enfoque; su compatibilidad y comportamiento se
verificarán con las versiones fijadas durante la implementación. No hay
mediciones de rendimiento de la nueva consulta ni se añade indexación especulativa.
La revisión preliminar consta en sección 4. La revisión del SDD completo
corresponde cuando existan también las tareas, antes de autorizar implementación.

## 4. Revisión preliminar — 2026-11-11

`technical-reviewer` contrastó plan, spec aprobada, decisión técnica confirmada,
constitución, registros de estado y código/pruebas pertinentes de la base actual
frente a `5f74990`. Resultado: **sin hallazgos confirmados, bloqueos técnicos ni
decisiones humanas adicionales indispensables para presentar el plan**.

Confirmó la coherencia de consulta/proyección JSONB, paginación, aislamiento,
navegación y reutilización de FEAT-012. El documento conserva el nivel de hoja
de ruta: responsabilidades y cuatro etapas, con reglas y criterios remitidos a
la spec y sin desglose prematuro de tareas. No hubo correcciones necesarias.

El revisor solo inspeccionó documentos, fuentes oficiales, código y pruebas;
no modificó archivos ni ejecutó controles de producto. Los seis documentos,
214 enlaces locales, 47 anclas y `git diff --check` correctos son comprobaciones
del principal, sin pruebas de aplicación por este cambio documental. Los
permisos son heredados, sin acreditar un sandbox independiente de solo lectura.
La revisión no aprueba el plan ni sustituye la del SDD completo.

## 5. Aprobación del plan y autorización de tareas — 2026-11-11

El usuario aprueba el plan completo y solicita únicamente el desglose desde
las dos fuentes aprobadas, con tareas pequeñas, ordenadas, verificables y un
resultado observable por tarea. Si aparece una decisión necesaria sin resolver,
se detiene el desglose para consultarla; no se decide desde `tasks.md`.

Preparadas [35 tareas](tasks.md) con dependencias y cobertura de CA-01–CA-12,
sin introducir decisiones ni código. El desglose queda en borrador para revisión
y aprobación humana. La revisión independiente del SDD completo corresponde
antes de solicitar autorización para implementar; crear tareas no la concede.

## 6. Revisión del SDD completo — 2026-11-11

Se delegó a `technical-reviewer` la revisión de spec, plan y tasks frente a
`5f74990`, con los registros de estado, constitución y lectura selectiva de la
base existente. Resultado: **sin hallazgos confirmados, bloqueos técnicos ni
decisiones adicionales indispensables para completar el desglose**.

El revisor confirmó que las 35 tareas derivan de las dos fuentes aprobadas,
con resultados observables, granularidad razonable, dependencias ordenadas y
cobertura de los doce criterios. No identificó nuevas decisiones o ampliaciones
de alcance desde las tareas; no hubo hallazgos que requirieran corrección.

Solo inspeccionó archivos y Git y leyó pruebas existentes; no modificó archivos
ni ejecutó pruebas, builds, instalaciones o servicios. Los controles documentales
y la conservación por hash de los cuerpos aprobados son evidencia del principal.
Sus permisos son heredados, sin acreditar aislamiento independiente de solo
lectura. La revisión no aprueba las tareas ni autoriza implementar o cerrar
la feature; el comportamiento y rendimiento futuros siguen sin ejecutarse.

## 7. Aprobación de tareas e implementación — 2026-11-11

El usuario indica «feat013 aprobada, marcala e implementala». Se registra la
aprobación de las tareas y la autorización para implementar el SDD completo,
cuya revisión independiente previa no encontró hallazgos. Se inicia el trabajo
en `codex/FEAT-013-historial-cronologico`, conservando los cambios documentales
existentes. La autorización no implica aprobación final ni cierre de la feature.

## 8. Revisión final y cierre — 2026-11-11

El usuario solicita dejar completa la fase de historial por ahora, con posibilidad
de solicitar ajustes posteriores. Se registra la aprobación final y el cierre de
FEAT-013, con 35/35 tareas y la fase 3 — Documentos e historial — completada
en su alcance vigente. Verificación, revisión técnica y resultado final en
[tasks.md](tasks.md#14-revisión-final-y-cierre--2026-11-11). Los posibles ajustes
futuros se definirán cuando se soliciten; no hay cambios adicionales encargados.
