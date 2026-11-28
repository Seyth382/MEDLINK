# FEAT-022 — Plan técnico de la ventana de Exámenes

Estado: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-23.
Base: [especificación aprobada el 2026-11-23](spec.md#9-aprobación-de-la-especificación-y-autorización-del-plan--2026-11-23).
Preparación del plan autorizada por el usuario: 2026-11-23.
Aprobación completa: Usuario, 2026-11-23; sección 7.

Implementación autorizada el 2026-11-23: [aprobación de tareas](tasks.md#6-aprobación-de-tareas-e-implementación--2026-11-23).

## 1. Enfoque y límites

Añadir una consulta de Salud personal que combine documentos propios guardados
de categoría `examen`, estados de procesamiento y tratamientos asociados. La
nueva pantalla consumirá esa proyección y enlazará a los recorridos privados
existentes de Documentos, resultados y Historial.

Reutilizar `Document`, `HistoryTreatment` y `TreatmentDocument`; no se necesitan
modelos, migraciones, almacenamiento adicional ni duplicación de originales.
Los módulos actuales conservan la responsabilidad sobre cargas, extracción,
confirmación, descarga, tratamientos y aceptación de aportes.

Se mantienen las versiones fijadas: Python 3.13.18, uv 0.13.6, Django 5.2.18,
DRF 3.18.3 y PostgreSQL 17.11; Node 24.22.1, pnpm 12.15.0, React 19.3.1,
React Router 8.5.1, TypeScript 6.0.3, Vite 8.3.3 y Tailwind 4.3.3. Usar los
manifiestos, lockfiles y Compose existentes, sin nuevas dependencias ni cambios
de configuración de servicios para esta feature.

## 2. Consulta, autorización y consistencia

La consulta vivirá en `apps.health.exams`, con su vista en
`apps.health.exams_views` y registro en `apps.health.urls`. No se modifica el
contrato de `/api/documents/` ni el de tratamientos para habilitar esta vista.

Construir el conjunto a partir de `saved_documents(request.user)` de
`apps.health.treatments`, filtrado en SQL por `category="examen"`. La identidad
siempre proviene de la sesión; ningún parámetro permite elegir otro titular,
incluir recibidos o cambiar categorías. Los permisos de compartición no amplían
esta consulta propia.

Reutilizar `document_summaries()` para los estados de procesamiento, sin leer
originales, invocar reconciliación, iniciar extracción ni modificar datos. La
precedencia actual se conserva: laboratorio confirmado, intento en curso,
borrador pendiente o descartado y resultado del último intento; un intento
vencido se presenta sin finalizar. No se carga el contenido médico completo.
Sobrescribir el orden solo en la nueva consulta a `-uploaded_at`, `-id`, tal
como exige la especificación; Historial conserva su orden por fecha documental.

Anotar cada documento con una lista de tratamientos mediante una subconsulta
correlacionada sobre `eligible_links(request.user)`, que comprueba tanto el
titular del documento como el del tratamiento. Proyectar únicamente `id` y
`name` del tratamiento, ordenados por `name_key` e ID. El vínculo único
tratamiento/documento impide repetir la misma asociación. Usar `JSONObject`
y `ArraySubquery` de Django 5.2 para producir la lista dentro del SELECT
principal, sin agrupar ni multiplicar sus filas.
[Expresiones de PostgreSQL en Django 5.2](https://docs.djangoproject.com/en/5.2/ref/contrib/postgres/expressions/)
y [JSONObject](https://docs.djangoproject.com/en/5.2/ref/models/database-functions/#jsonobject),
consultados el 2026-11-23.

Reutilizar `paginated()` de `treatment_views`, que obtiene filas y recuento con
`Window(Count("*"))` en una consulta. Los estados, las asociaciones completas,
los nombres y el recuento se evalúan en la misma instantánea SQL. Evitar una
consulta por examen y lecturas separadas de nombres o vínculos. Una lista sin
asociaciones devuelve `treatments: []`; un fallo de la consulta falla la página
completa y nunca se convierte en esa lista vacía.
[Funciones de ventana de Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/expressions/#window-functions)
y [aislamiento Read Committed de PostgreSQL 17](https://www.postgresql.org/docs/17/transaction-iso.html#XACT-READ-COMMITTED),
consultados el 2026-11-23. No se añaden bloqueos de escritura ni cambios al nivel
de aislamiento.

Cada petición refleja un estado coherente, pero navegar a otra página o volver
a consultar puede reflejar cambios ya confirmados. No se mantiene una instantánea
persistente de toda la navegación. Una nueva carga puede desplazar elementos
entre páginas; las asociaciones no alteran el conjunto ni el orden de exámenes.

## 3. Contrato de API privada

`GET /api/history/exams/?page=N` requiere sesión activa. La vista reutilizará
el control de acceso y errores de `TreatmentView`, restringiendo sus métodos
a GET, HEAD y OPTIONS. No acepta comandos de modificación. Mantener respuestas
JSON y `Cache-Control: no-store` de `AccessView`.

Respuesta 200 con `count`, `next`, `previous` y `results`, de veinte documentos
como máximo. Los enlaces corresponden exclusivamente al endpoint de Exámenes.
Cada elemento extiende la proyección de `DocumentSummarySerializer`:

| Campo | Contenido |
|---|---|
| `id`, `title`, `category` | UUID y título del documento; categoría siempre `examen`. |
| `document_date` | Fecha sin hora `YYYY-MM-DD` o `null`; no se rellena con la carga. |
| `confirmed`, `draft_state`, `attempt_state`, `attempt_content` | Resumen actual utilizado por Historial para calcular la etiqueta de procesamiento. |
| `accepted_report_count` | Recuento existente de informes aceptados; conserva la proyección documental reutilizada y no representa resultados de laboratorio. |
| `treatments` | Lista completa de objetos `{id, name}` de tratamientos propios asociados, o `[]`. |

No devolver nombres de archivos, claves de almacenamiento, contenido extraído,
autoría innecesaria, datos de terceros ni el resto de documentos del tratamiento.
Los enlaces de interfaz se construyen localmente con UUID validados.

Reutilizar `HistoryPagination` y el límite de enteros seguros de `paginated()`.
Página ausente equivale a 1; cero, negativos, valores no numéricos, repetidos,
fuera del rango seguro o páginas inexistentes devuelven 404 `invalid_page`.
La primera página vacía devuelve 200 con `count: 0`, `results: []` y enlaces
nulos. Parámetros adicionales no cambian el titular, conjunto, orden o tamaño.

La sesión no válida devuelve 403 `session_required`; una caída de base,
503 `unavailable`. Los métodos de escritura no están habilitados. No transformar
errores de consultas o serialización en una respuesta 200 parcial. Los destinos
de documentos, resultados y tratamientos mantienen su autorización independiente.

## 4. Navegación, interfaz y estado del cliente

Crear `features/exams/ExamsPage.tsx`, su adaptador `api.ts` y estilos acotados.
Registrar `/examenes` dentro del control de sesión de `App`, con clave por
ubicación y cuenta como las vistas de Historial. Incorporar la ruta a la
selección de composición privada de `App`, para mantener el diseño de pantalla
completa y los estados de acceso coherentes.

Activar «Exámenes» en el menú lateral y la tarjeta de Inicio con un enlace a
`/examenes` y texto «Ver exámenes», respetando el bloqueo vigente durante
escrituras. No añadir un recuento nuevo al dashboard ni cambiar el panel
«Exámenes recientes».

El [ajuste del 2026-11-28](tasks.md#9-tarjetas-navegables-de-inicio--2026-11-28)
convierte toda la tarjeta en el enlace y sustituye el texto «Ver exámenes».

Usar `?pagina=N` en la interfaz y `?page=N` en la API, como las listas de
tratamientos. Reutilizar `collectionPage`, `pageUrl` y `useTreatmentCollection`
para lectura, cancelación y reintento. Para páginas inválidas, tanto por URL
como por respuesta del servidor, mostrar un aviso y el enlace «Volver a la
primera página». No hacer bucles de recuperación automática ni presentar una
página fuera de rango como lista vacía. La primera página se vuelve a consultar
al seguir el enlace.

El adaptador validará el estado HTTP, paginación, UUID, fechas y proyección de
estados; exigirá `category === "examen"`, un array `treatments` presente con
nombres de 1–100 caracteres y UUID únicos, y documentos sin duplicados en la
página. Los datos incompletos o inválidos producen un error de interpretación,
sin sustituir tratamientos por `[]`. Reutilizar el parser documental, etiquetas
y validación de paginación de `treatmentsApi` mediante exportaciones acotadas,
sin cambiar el contrato de sus consumidores existentes. Validar los enlaces de
paginación contra `/api/history/exams/`; construir la navegación local desde
la página y la ruta conocidas.

Presentación coherente con Documentos e Historial: cabecera con marca, enlace
a Inicio, título «Exámenes» y navegación a Documentos y Tratamientos. Una lista
semántica de tarjetas muestra título, fecha documental o «Sin fecha del
documento», estado de procesamiento y todos los nombres de tratamientos en
enlaces que pueden ocupar varias líneas. Solo una lista comprobada vacía
muestra «Sin tratamiento». No se incorpora un editor de asociaciones.

Cada tarjeta ofrece «Ver documento y descarga» a `/documentos/:id` y, solo
cuando `confirmed` sea verdadero, «Ver resultados» a
`/documentos/:id/revision`. Los tratamientos enlazan a
`/historial/tratamientos/:id`. El color no es necesario para identificar la
asociación; se mantiene la presentación textual. El detalle documental sigue
siendo el lugar que comprueba y entrega el original privado.

Montar la consulta únicamente con sesión comprobada. Cancelar al abandonar la
vista, retirar datos en carga o error y descartar respuestas tardías incluso
si el transporte no cancela efectivamente. Reutilizar la comprobación de sesión
de `useAccess` ante foco, recuperación de página o cambio de ubicación; un
`session_required` solicita su revalidación. No se añaden cachés médicas ni
persistencia en almacenamiento web.

En carga, mostrar «Consultando exámenes…»; en vacío comprobado, «Todavía no tienes
exámenes cargados» con enlace a Documentos. Los errores ofrecen «Consultar de
nuevo». Dar foco al encabezado al entrar o cambiar de página, mantener foco
utilizable tras un reintento y anunciar carga y errores con los patrones
accesibles existentes. Los enlaces y la paginación funcionan con teclado;
los títulos y nombres largos se ajustan sin cortar información a 360/1280 px.

## 5. Verificación prevista y cobertura

| Criterios | Evidencia prevista durante implementación autorizada |
|---|---|
| CA-01 | Rutas protegidas, tarjeta y menú activos, enlace directo y cuenta con perfil incompleto. |
| CA-02 y CA-03 | Pruebas en PostgreSQL con todas las categorías y estados de guardado/procesamiento; exámenes sin resultados, confirmados, extracción fallida y fecha ausente. Recibidos excluidos. |
| CA-04 y CA-05 | Cero, uno y varios tratamientos, nombres vigentes, asociación/desasociación y último vínculo; una fila y un recuento por examen. Recarga y nueva sesión sin duplicación de originales o relaciones. |
| CA-06 | Enlaces al documento, resultados confirmados y tratamiento; lectura sin abrir originales ni iniciar procesamiento. Fallo de almacenamiento al descargar sin perder el listado. |
| CA-07 | Más de veinte exámenes, fechas de carga iguales, orden por UUID, paginación completa sin duplicados en un conjunto estable, parámetros inválidos y recuperación a primera página. Verificar la consulta de colección sin consultas por fila. |
| CA-08 | Dos cuentas con sesión real, recursos compartidos e intentos de seleccionar otra cuenta o ampliar categoría; respuesta y recuentos privados. Vínculos cruzados inválidos creados solo en la base aislada no exponen tratamientos ajenos. Métodos de escritura rechazados y ausencia de cambios de negocio al listar. |
| CA-09 y CA-10 | Sesión incierta, cierre, cambio de cuenta/ubicación, respuestas retrasadas y consulta fallida o mal formada; ningún dato previo reaparece ni un fallo se convierte en vacío o «Sin tratamiento». |
| CA-11 | Recorrido adaptable con datos ficticios a 360/1280 px en desarrollo y preview: nombres largos, muchos tratamientos, foco, teclado, recarga y Atrás/Adelante. Regresión de Documentos, Historial y dashboard. |

Añadir pruebas backend junto a Salud y pruebas de la nueva pantalla/adaptador
en frontend, más las regresiones de rutas y dashboard afectadas. Comprobar
consistencia con escrituras de asociaciones o nombres desde otra conexión de
PostgreSQL: una respuesta contiene el estado completo anterior o posterior,
sin mezclar conteo, nombres y vínculos de distintas lecturas. Registrar la
cantidad de consultas de colección, separada de las consultas de sesión.

Ejecutar los controles existentes del [README](../../../README.md#controles-integrados)
según los componentes afectados: Ruff, Django check y pytest con PostgreSQL
aislado; lint, formato, tipos, Vitest y build del frontend. Comprobar con
`makemigrations --check --dry-run` que la feature no requiere cambios de modelos.
Registrar resultados, fallos y limitaciones reales en las tareas y evidencia;
no dar por comprobado un recorrido visual mediante jsdom.

## 6. Documentación y siguiente etapa

Durante la implementación autorizada, actualizar la explicación de Exámenes y
su relación con Documentos e Historial en la documentación modular, navegación
del dashboard, índices, roadmap y changelog. Registrar evidencia ficticia y
controles en las tareas y `docs/evidence/FEAT-022/`, cuando corresponda.

Este plan no introduce decisiones pendientes de producto. Sus decisiones
técnicas quedaron aprobadas según la sección 7. La verificación de preparación se limitó a
coherencia, referencias, estados SDD y compatibilidad documental con las
versiones fijadas; no se ejecutaron suites, builds, migraciones ni servicios.

Tras la aprobación del plan se prepararon las [tareas](tasks.md). La revisión
independiente con `technical-reviewer` se completó sobre spec, plan y tareas
antes de solicitar autorización para implementar, conforme a la
[guía de revisión técnica](../../../docs/development/technical-review.md).
Después de implementar y verificar corresponde la revisión independiente del
código y su evidencia, seguida de la revisión final del usuario. La aprobación
de las tareas y la autorización de implementación posteriores constan en
[las tareas](tasks.md#6-aprobación-de-tareas-e-implementación--2026-11-23).

Verificado el 2026-11-23: `git diff --check` sin errores; seis documentos
en UTF-8/LF sin espacios finales, 362 enlaces locales existentes y los once
criterios referenciados en la cobertura del plan. En esa etapa, la carpeta de
FEAT-022 contenía solo `spec.md` y `plan.md`, con sus estados diferenciados.

## 7. Aprobación del plan y autorización de tareas — 2026-11-23

Ante la pregunta «¿Apruebas el plan para preparar las tareas?», el usuario
respondió «si, continua». Se registra la aprobación del plan completo y la
autorización para preparar `tasks.md`. Esta confirmación no aprueba las tareas
ni autoriza iniciar implementación.

## 8. Revisión independiente del diseño SDD — 2026-11-23

Revisión delegada seleccionando el agente configurado `technical-reviewer`.
El revisor inspeccionó directamente el SDD completo de FEAT-022, la constitución,
AGENTS, la guía de revisión y las actualizaciones documentales de esta entrega;
contrastó FEAT-021 y el código relacionado de Salud, Documentos, Cuentas,
Informes, sesión, rutas, parsers y dashboard. Base `main` en `36703f1`, con
cambios documentales sin commit en `codex/FEAT-022-ventana-examenes`.

Informe: **sin hallazgos confirmados de severidad crítica, alta, media o baja,
ni bloqueos técnicos identificados**. No encontró decisiones indispensables
pendientes. Consideró coherentes el alcance propio, las asociaciones manuales,
la consulta sin duplicados, la autorización, la consistencia por sentencia,
la recuperación, el manejo de sesión y la cobertura de los once criterios.
No propuso ampliaciones opcionales. No hubo hallazgos que corregir o aceptar.

El revisor leyó pruebas existentes y recibió la evidencia documental del
principal; no ejecutó suites, builds, instalaciones, migraciones o servicios
ni modificó archivos. La limitación de solo lectura es conductual y no implica
un sandbox independiente. La revisión de diseño no demuestra la futura consulta
SQL, su cantidad de consultas, rendimiento, ausencia de regresiones o presentación
visual: esas evidencias corresponden a la implementación y sus controles.

Conclusión técnica: diseño sin hallazgos confirmados; no sustituye la aprobación
humana ni autoriza implementar o cerrar la feature. Al emitir el informe, las 18 tareas permanecían pendientes de aprobación;
la autorización posterior consta en las tareas, sección 6.
