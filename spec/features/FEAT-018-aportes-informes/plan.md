# FEAT-018 — Plan técnico de aportes y aceptación de informes

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-12.
Base: [spec.md](spec.md), aprobada íntegramente por el usuario el 2026-11-12.
Aprobación del plan completo: Usuario, 2026-11-12; sección 5.
Autorización actual: Revisión final y cierre aprobados; commit y publicación de la rama en GitHub autorizados el 2026-11-12.

## 1. Enfoque

Extender Compartición e incorporar `apps.reports` y `features/reports` al monolito
modular y al frontend existentes. Las
[decisiones T01–T03](spec.md#16-decisiones-técnicas-confirmadas-antes-del-plan--2026-11-12)
establecen un permiso ampliado, un registro por informe y un historial obtenido
por consultas, sin copias entre etapas. Conservar stack, versiones, lockfiles,
servicios y almacenamiento actuales; no se prevén dependencias nuevas.

El alcance, los campos, los estados y CA-01–CA-18 permanecen en la spec. Esta hoja
de ruta fija responsabilidades, secuencia y mecanismos; su desglose verificable
corresponderá a unas tareas posteriores expresamente autorizadas.

## 2. Hoja de ruta técnica

### 1. Preparar persistencia de permisos e informes

Ampliar `DocumentAccess` con la facultad de aporte y sus referencias/fechas de
habilitación; conservar las referencias de consulta separadas. Usar su versión
conjunta y ampliar `AccessOperation` para habilitar/retirar aporte sin alterar
eventos anteriores. La migración deja la facultad deshabilitada en todos los
accesos existentes y refuerza que un acceso revocado no pueda conservarla activa.

Crear `Report` con UUID estable, vínculos a documento, autor, acceso habilitante
y corrección anterior, contenido, estado, versión y constancias de envío/decisión.
El titular se deriva del documento. Añadir `ReportOperation` por actor/UUID de
operación, con huella, informe, acción, versiones y resultado recuperable. La
primera creación también registra su operación, evitando duplicados si se pierde
la respuesta antes de conocer el UUID del informe.

Aplicar migraciones aditivas, relaciones `PROTECT`, restricciones de estados,
versiones y coherencia de fechas/decisiones e índices para las listas propias y
recibidas. No convertir laboratorios ni copiar originales o contenido aceptado.

### 2. Coordinar comandos, autorización y recuperación

Separar el bloqueo ordenado de cuentas de la exigencia de actividad mediante un
auxiliar de Cuentas. Cada caso de uso exige actividad a las partes que le
corresponden; el auxiliar actual de Compartición rechaza si cualquiera de las
dos está inactiva y requiere adaptación. Mantener orden compatible con Perfiles:
cuentas por ID, documento, acceso y finalmente informes por ID si se bloquean varios.
Usar transacciones cortas, sin E/S de originales dentro de ellas.

Compartición coordina selección vigente y habilitación/retirada de aporte;
amplía la selección existente y revalida los usuarios mostrados. Revocar consulta
limpia la facultad en la misma escritura; conceder de nuevo no la restaura.
Informes coordina crear/guardar, enviar, retirar y decidir, con políticas propias
para borradores, autor y titular; validar pertenencia de los vínculos de corrección
y mantener documento/autor fijos. Consultar o decidir informes no depende del
permiso documental actual ni abre el archivo. Para enviar, revalidar el acceso
y copiar las referencias históricas de su habilitación efectiva; no resolver
nuevamente perfiles ni exigir un usuario que pudo retirarse después.

Cada escritura usa versión esperada y UUID de operación. Guardar estado y evento
juntos; una repetición idéntica recupera el resultado y estado actual, mientras
reutilizar el UUID con otra solicitud o una versión obsoleta informa conflicto.
La recuperación autoriza al actor sin volver a exigir acceso al documento.
El envío valida y fija el contenido mostrado con la versión esperada; desde
entonces solo cambian estado y constancias. Aceptar marca el mismo informe y
registra su constancia: el historial lo incorpora sin otra escritura ni sincronización.
Capturar errores de integridad después del rollback del bloque afectado.

### 3. Exponer API por contexto y proyecciones limitadas

Mantener `AccessView`, sesión/CSRF, `no-store`, serializers explícitos y el formato
de errores existente. Separar las consultas del autor y del titular antes de
contar o serializar; no devolver texto completo en listados o tarjetas.

| Grupo | Responsabilidad técnica |
|---|---|
| `/api/sharing/accesses/{id}/contribution/grant/` y `revoke/` | Nuevos comandos sobre el acceso estable; reutilizar selección, versión y recuperación de operaciones de Compartición. Ampliar proyecciones propias/recibidas solo con la facultad permitida en cada contexto. |
| `/api/reports/own/` y `/api/reports/own/{id}/` | Lista/detalle del autor; creación por guardado o envío explícito y comandos `save/`, `submit/`, `withdraw/`. |
| `/api/reports/received/` y `/api/reports/received/{id}/` | Lista/detalle del titular sin borradores; comandos `accept/` y `reject/`. Permitir consulta por documento propio como contexto de la gestión. |
| `/api/reports/operations/{operation_id}/` | Recuperación de una escritura del actor, sin ejecutarla otra vez. |

Paginar listas en PostgreSQL con el orden de la spec. Devolver 404 uniforme para
recursos no autorizados/inexistentes, 409 para conflictos y errores recuperables
de disponibilidad. Los vínculos documentales conservan sus endpoints y permisos;
la respuesta del informe no incorpora metadatos actuales de un documento revocado.

### 4. Integrar la consulta del historial

Informes expone una proyección de aceptados del titular; Salud la combina con la
proyección de `LaboratoryRecord`, sin que Informes dependa del historial. Preparar
filtros, anotaciones y columnas con tipos compatibles en cada rama antes de
`union(all=True)`, sin orden o límites parciales. Aplicar orden global, recuento
y paginación sobre la unión, sin cargar textos ni mezclar listas en Python.

Extender `/api/history/` con tipo e identidad compuesta tipo/UUID, suficientes
para distinguir varios informes del mismo documento y colisiones entre fuentes.
Conservar el sobre paginado y los campos del laboratorio; serializar los campos
de cada tipo explícitamente. Actualizar en conjunto el contrato TypeScript,
parser y tarjetas, sin forzar campos de analitos en informes ni cambiar las
consultas existentes de resultados y originales.

### 5. Incorporar pantallas y coordinación de React

Añadir `/informes/propios`, `/informes/recibidos` y sus detalles `/:reportId`;
`/informes/nuevo` inicia redacción con referencia de acceso o corrección. Crear
datos solo por guardado/envío explícito, nunca al consultar una ruta. Incorporar
«Informes» a la navegación de escritorio/móvil y enlazar desde gestión, recibidos
e historial. Mantener contexto documental y página en URL mediante identificadores.

Crear cliente y controlador de Informes sobre `fetch` y `useAccess.privateWrite`.
Reutilizar patrones de formulario, paginación y navegación existentes; ampliar
cliente/gestión de Compartición para el permiso conjunto. Ante incertidumbre,
consultar la operación y recuperar el informe/acceso antes de habilitar cambios;
la falta de recibo no prueba que falló. Conservar el intento solo en memoria,
advertir cambios locales sin guardar e invalidar respuestas al cambiar cuenta,
ruta o ciclo de página conforme al coordinador de sesión actual.

### 6. Verificar integración y documentar

Con pytest/PostgreSQL aislados, comprobar migraciones sin concesiones implícitas,
restricciones, rollback, recuperación y carreras reales entre revocación/envío,
decisiones/retirada, edición de borrador y operaciones repetidas. Cubrir cuentas
inactivas, usuarios retirados, proyecciones, separación de borradores e historial
mixto con fechas, empates y límites entre páginas; preservar regresiones previas.

Con Vitest/Testing Library y recorridos reales de desarrollo/preview, verificar
edición/envío/decisión, rutas, conflictos, respuestas inciertas y obsoletas,
sesión/CSRF reales, persistencia y presentación conforme a la spec. Ejecutar los
controles del README y registrar evidencia por CA en las futuras tareas.
Documentar Informes y actualizar Compartición, Historial, navegación, contratos,
índices, roadmap y changelog. Obtener las revisiones de AGENTS.md sin atribuir
cierre o implementación a la preparación documental.

## 3. Fundamento y estado de preparación

Se contrastaron los mecanismos con documentación oficial de Django 5.2 sobre
[uniones](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#union),
[bloqueo de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update)
y [transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/),
y de PostgreSQL 17 sobre
[compatibilidad de consultas y `UNION ALL`](https://www.postgresql.org/docs/17/queries-union.html).
La unión admite orden, conteo y límites posteriores; el filtrado y la preparación
de columnas se resuelven antes de combinar. Es fundamento documental, no una
prueba ejecutada del futuro historial.

El plan desarrolla las tres decisiones confirmadas, sin reproducir el catálogo
de campos, estados o criterios de la spec. No se identifican otras decisiones
técnicas relevantes pendientes. Su aprobación completa sigue pendiente; no se
crean tareas, código, migraciones o dependencias ni se ejecutan suites de aplicación.
La revisión obligatoria del SDD completo se realizará cuando existan los tres
documentos autorizados, antes de habilitar implementación.

Comprobación del principal: seis Markdown en UTF-8/LF, 300 enlaces locales y
53 anclas válidos; cuerpo aprobado de spec §§1–12 conservado por SHA-256,
dieciocho criterios intactos, seis etapas del plan y carpeta limitada a spec/plan.
`git diff --check` correcto. Son controles documentales, sin ejecución de la aplicación.

## 4. Revisión preliminar independiente — 2026-11-12

Se delegó una revisión nueva al rol configurado `technical-reviewer`, con contexto
independiente y alcance limitado al plan. Contrastó directamente spec/plan,
constitución, AGENTS.md y guía de revisión con modelos, servicios, API y pruebas
de Compartición/Historial, identidades de Perfiles, Cuentas y coordinación React.
Base de código: `1cb345e`; los cambios anteriores de especificación se conservaron.

Resultado: **sin hallazgos confirmados, bloqueos demostrables ni decisiones
técnicas indispensables pendientes**. Consideró coherentes actividad por
operación, referencias históricas, revocación sin restauración implícita,
creación recuperable, bloqueos y aceptación sobre el mismo registro, unión global
y adaptación conjunta del contrato de historial. Confirmó un nivel de hoja de
ruta proporcionado, sin redundancia sustancial con la spec ni necesidad de
ampliarlo a un diseño exhaustivo. No hubo hallazgos que tratar ni mejoras
opcionales propuestas para esta entrega.

Límites: leyó pruebas y evidencia documental del principal, sin reproducir
controles ni ejecutar suites, builds, migraciones, instalaciones o servicios.
No modificó archivos. Heredó sandbox/aprobaciones, sin aislamiento propio de
solo lectura; la restricción de inspección fue de comportamiento. La revisión
no garantiza ausencia de defectos ni aprueba el plan; no sustituye la revisión
obligatoria del SDD completo cuando se autoricen y preparen las tareas.

Comprobación final tras registrar el informe: seis Markdown, 300 enlaces locales
y 53 anclas válidos; spec aprobada conservada y cambios limitados a los seis
documentos de esta preparación. Sin tareas, código ni suites de aplicación.

## 5. Aprobación del plan y autorización de tareas — 2026-11-12

El usuario indica «Plan.md queda aprobado» y solicita crear exclusivamente
[tasks.md](tasks.md), derivado de la spec y este plan aprobados, con tareas pequeñas,
ordenadas, verificables y con resultado observable. No se autorizan código ni
decisiones nuevas; si falta una decisión necesaria se detiene el trabajo y se
consulta. La preparación del desglose no aprueba tareas ni inicia implementación.

Los estados de borrador y comprobaciones anteriores se conservan como
antecedentes de preparación. La revisión independiente del SDD completo se
realizará sobre spec, plan y tareas antes de la aprobación que permita implementar.

## 6. Revisión independiente del diseño SDD completo — 2026-11-12

Se delegó una revisión nueva al rol configurado `technical-reviewer`, con contexto
independiente. Inspeccionó directamente spec, plan y las 72 tareas, constitución,
AGENTS.md, guía/configuración y dependencias existentes de Compartición,
Historial, Perfiles, Cuentas y React, incluidas pruebas por lectura. Base de código
`1cb345e`; los cambios documentales previos se conservaron. No se atribuyen al
desglose las decisiones ya aprobadas de spec y plan.

Resultado: **sin hallazgos confirmados, contradicciones demostrables,
ampliaciones de alcance ni decisiones indispensables pendientes**. Consideró
fiel el desglose y proporcionada su granularidad. Contrastó permisos/actividad
por operación, referencias de habilitación, creación recuperable sin UUID conocido,
estados y correcciones, concurrencia, unión global y adaptación conjunta de
contratos, privacidad, navegación y evidencia. No hubo hallazgos que tratar ni
mejoras opcionales propuestas.

Su inspección estructural independiente confirmó 72 tareas pendientes y
consecutivas, resultado observable en todas, 161 dependencias anteriores sin
ciclos, presencia de todas en la matriz de dieciocho CA y convergencia a T72.
Los controles de enlaces, formato, diff y hashes fueron aportados por el principal;
el revisor no reprodujo esas comprobaciones.

Límites: no ejecutó suites, builds, instalaciones, migraciones, servicios ni
recorridos. Leyó pruebas existentes, sin acreditar implementación, rendimiento,
accesibilidad efectiva o suficiencia de pruebas futuras. No modificó archivos.
Heredó sandbox y aprobaciones con capacidad de escritura; la restricción de
inspección fue de comportamiento, sin aislamiento propio de solo lectura.
La revisión no garantiza ausencia de defectos, no aprueba tareas, no autoriza
implementación y no cierra la feature.

## 7. Aprobación e implementación autorizada — 2026-11-12

El usuario indica «feat018 aprobada, marcala e implementala». Quedan aprobadas
las tareas y autorizada la implementación conforme a spec y plan aprobados y a
la revisión independiente del SDD completo ya registrada. La revisión final
y el cierre de la feature siguen pendientes; no se autoriza publicar ni integrar.

## 8. Revisión final y cierre aprobados — 2026-11-12

El usuario indica «cierra la feat y haz commit a github», tras recibir la entrega
verificada de FEAT-018. Se registra su aprobación final del resultado y el cierre
de la feature, y su autorización para crear el commit y publicar la rama de trabajo
en GitHub. FEAT-018 queda completada: **72/72 tareas**.

Se conserva la evidencia de 551 pruebas backend, 270 frontend, migración
fortalecida 1/1, controles/build y ensayos aislados. La revisión técnica y su
seguimiento no tienen hallazgos pendientes. Este cierre documental no cambia
código ni repite suites; la compatibilidad diferida conserva su seguimiento.

Las referencias anteriores a pendientes/autorizaciones describen etapas previas.
La publicación se realizará desde `codex/FEAT-018-aportes-informes`; la integración
en `main` y el despliegue conservan su autorización separada.
