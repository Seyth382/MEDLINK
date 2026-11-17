# FEAT-019 — Plan técnico de búsqueda desde el header

Estado: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-16.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-16.
Aprobación del plan completo: Usuario, 2026-11-16; sección 5.
Autorización actual: Implementación y verificación autorizadas el 2026-11-16;
tasks.md §9. Las secciones de preparación conservan su contexto histórico.

## 1. Enfoque y límites técnicos

Extender la consulta existente de Perfiles con un modo explícito de coincidencia
parcial por usuario. Integrar un buscador específico en el header del dashboard,
coordinado desde `App` para conservar temporalmente el regreso desde el detalle.
La [spec](spec.md) conserva alcance, reglas y criterios; este plan define las
responsabilidades técnicas, la secuencia y su comprobación.

Reutilizar React, TypeScript, React Router, Tailwind, Django/DRF y PostgreSQL con
las versiones fijadas en [package.json](../../../src/frontend/package.json) y
[pyproject.toml](../../../src/backend/pyproject.toml). No se prevén dependencias,
cambios de lockfiles, modelos, índices o migraciones. El ajuste no modifica la
gestión del usuario, los originales ni los registros médicos persistidos.

## 2. Hoja de ruta técnica

### 1. Ampliar la consulta de Perfiles de forma compatible

En [discovery.py](../../../src/backend/apps/profiles/discovery.py) y
[serializers.py](../../../src/backend/apps/profiles/serializers.py), añadir el
modo `username_partial` a `POST /api/profiles/search/`. Mantener intactas las
ramas `username` y `name`, sus consumidores y el recurso de detalle. Reutilizar
la respuesta `{count, page, previous_page, next_page, results}`, los candidatos
explícitos, veinte resultados por página, autorización, CSRF y `no-store`.

Para el modo nuevo, admitir un solo `@` inicial opcional, validar después de
retirarlo entre 2 y 30 caracteres ASCII de usuario y convertir a minúsculas.
No eliminar espacios ni aceptar signos adicionales. Usar un validador de
fragmento separado: `canonical_username` conserva su mínimo de tres caracteres
para los nombres completos y las búsquedas exactas.

Aplicar `username__contains` al registro de usuarios canónicos, con las
restricciones de actividad y vigencia antes del conteo y la paginación SQL.
El ORM debe tratar el guion bajo literalmente, no como comodín de `LIKE`.
Conservar orden por usuario y carga relacionada de identidad para evitar
consultas por candidato. No se añade búsqueda local sobre un directorio ni se
modifican las resoluciones exactas usadas por Compartición.

### 2. Habilitar consultas privadas sin bloquear las escrituras

La búsqueda separada actual usa `useAccess.privateWrite`, que ocupa el bloqueo
global hasta terminar. Para el header, añadir a
[useAccess](../../../src/frontend/src/features/auth/useAccess.ts) un canal
`privateQuery` limitado a consultas sin efectos persistentes. Entrega el CSRF
en memoria a un trabajo de consulta y verifica cuenta, sesión comprobada,
ubicación, época y generación vigentes. No modifica `pending`, `busy` ni la
generación global por iniciar una lectura; rechaza iniciarla durante una
escritura o una sesión no comprobada.

Una escritura, comprobación de sesión, navegación u ocultación invalida el
resultado de las consultas anteriores. Un fallo tardío tampoco renueva CSRF,
reconcilia otra ubicación ni altera la sesión nueva. Ante `session_required`
vigente, usar la comprobación de sesión existente; ante rechazo CSRF vigente,
renovar el token únicamente si el ámbito sigue siendo válido y esperar un
reintento explícito, sin reenviar la consulta automáticamente. La espera de una
consulta no impide escribir otro criterio, cerrar el panel, navegar o cerrar sesión.

Extender [discoveryApi](../../../src/frontend/src/features/profile/discoveryApi.ts)
con un tipo/call específico para `username_partial`, reutilizando el parser
paginado. El tipo de las búsquedas actuales conserva sus dos modos para no
introducir el nuevo modo accidentalmente en sus selectores. Permitir una señal
de cancelación opcional en el transporte de esta consulta, mediante una extensión
compatible de [http](../../../src/frontend/src/shared/http.ts). Ninguna escritura
existente se cancela ni cambia su recuperación por esta extensión.

### 3. Coordinar el buscador y el regreso desde el perfil

Crear un hook específico en `features/profile`, montado en
[App](../../../src/frontend/src/app/App.tsx) junto a los coordinadores actuales.
Separar estado de entrada/panel, resultado en curso y memoria de retorno; no
integrar estos datos con el perfil privado ni cambiar `useDiscovery` para que
busque automáticamente en `/perfiles`.

Programar la consulta tras **300 ms** sin cambios en una entrada válida y con
el panel abierto. Cancelar el temporizador en cada cambio, cierre, salida o
pérdida de sesión. Enter, lupa, reintento y paginación cancelan la espera y
solicitan una sola consulta inmediata; Enter sobre un candidato conserva su
activación normal. Durante composición de texto, esperar al fin de composición.

Cada consulta tiene generación local, criterio normalizado, página, ubicación,
cuenta y sesión de origen. Cambiar cualquiera de ellos, cerrar/limpiar, iniciar
una escritura o desmontar invalida el trabajo anterior y aborta su transporte.
La generación y el filtro de render son la garantía de descarte aun si el
transporte ignora el aborto. No mostrar un error por una cancelación prevista.
Un fallo real queda para reintento explícito, sin bucles de consulta por render.

Conservar únicamente criterio, página y referencia del perfil seleccionado en
memoria del hook al navegar desde el header a su detalle. No guardar candidatos,
criterios o señales de retorno en `location.state`, URL o almacenamiento web.
La sesión transitoria `checking` oculta la memoria, sin destruirla antes de
reconocer al mismo titular al terminar la navegación; otra cuenta o sesión
cerrada la elimina. `pagehide` elimina también esa memoria. Salir a un recorrido
distinto del inicio o del detalle abierto desde el header la descarta.

Pasar al detalle existente un destino/acción de retorno derivado solo de esa
memoria vigente. Su control de regreso lleva a `/inicio`; Atrás también recupera
el criterio y la página y dispara una lectura nueva, sin reusar candidatos.
El detalle sigue a cargo de `useDiscovery` y revalida el recurso vigente. Sin
origen en el header, conservar el regreso actual a `/perfiles`. Recargar inicia
sin memoria de búsqueda, conforme a la spec.

### 4. Componer el control y el desplegable accesible

Crear un componente específico del header y reemplazar su enlace en
[DashboardPage](../../../src/frontend/src/features/dashboard/DashboardPage.tsx).
Recibir el coordinador desde `App` a través de `SessionPage`; mantener el bloqueo
por operaciones reales del dashboard, sin usar la carga de búsqueda como bloqueo
de la página. Reutilizar la lupa, tipografías, colores y bordes existentes.

Usar formulario con campo etiquetado, ayuda asociada, botón de lupa y acción de
limpieza; desplegable como región identificada con lista semántica de enlaces,
estado anunciado y botones de paginación. Conservar Tab y Enter nativos, sin
simular un `listbox` que contenga controles de paginación. Escape cierra y enfoca
el campo; clic o salida del foco fuera del conjunto lo cierran, sin interceptar
la activación de candidatos. La llegada de resultados no cambia el foco.

Anclar el panel al campo, limitar ancho y altura al área visible y permitir
desplazamiento interno. Contemplar el espacio disponible con teclado móvil,
textos largos y foco de los enlaces/botones; mantener independientes el menú
móvil y el panel de búsqueda. Ajustar
[dashboard.css](../../../src/frontend/src/features/dashboard/dashboard.css)
sin trasladar estilos de todas las pantallas de perfil al header.

### 5. Verificar el recorrido y documentar la entrega

En pytest con PostgreSQL aislado: nuevo modo y validación de fragmentos,
subcadenas interiores, `@`, mayúsculas, guion bajo literal, cuentas inactivas,
reservas, usuario retirado, paginación y campos permitidos. Cubrir API con
sesión/CSRF reales y las regresiones de usuario exacto, nombre y resolución
de Compartición; confirmar que consultar no modifica registros.

En Vitest/Testing Library: espera de 300 ms con reloj controlado, Enter/lupa sin
duplicados, composición, cancelación, respuestas fuera de orden, cierre durante
carga, validación, error/reintento y paginación. Probar además el nuevo canal
frente a escritura o comprobación de sesión iniciadas durante la consulta,
errores CSRF/sesión tardíos, cambio de cuenta, foco/visibilidad y `pagehide`.
Incluir la renovación CSRF iniciada en un ámbito válido que termina después
de comenzar una escritura o cambiar de ubicación: no debe actualizar el token
del ámbito posterior.
Contrastar retorno por control y Atrás/Adelante, recarga sin memoria, ruta
directa y regresiones de los recorridos existentes. Los criterios CA-01–CA-11
se mapearán a tareas/evidencia cuando esa etapa esté autorizada.

Completar un ensayo con cuentas ficticias, más de veinte candidatos y datos
largos en base/archivos aislados: API real en desarrollo y preview, selección,
regreso, cambios de elegibilidad y sesión, teclado y capturas a 360/1280 px.
Medir desbordamiento y comprobar uso del header mientras se espera la consulta;
no presentar simulaciones Vitest como fallos reales inducidos en navegador.

Ejecutar los controles vigentes del [README](../../../README.md) y los scripts
de frontend: pruebas, lint, formato, tipos y build; backend con pytest, Ruff,
comprobación Django y coherencia de migraciones. Registrar comandos reales,
resultados y límites en las futuras tareas. Actualizar módulos de perfiles y
dashboard, guía de navegación, índices, roadmap y changelog con el resultado.
Después corresponde revisión independiente del código/evidencia y revisión
final del usuario; este plan no autoriza esas ejecuciones ni cierra la feature.

## 3. Fundamento y estado de preparación

Decisiones derivadas de la inspección de contratos y coordinadores actuales;
no se identifican decisiones de producto o arquitectura indispensables pendientes.
Consultadas el 2026-11-16 las referencias oficiales de
[consultas de Django 5.2](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#contains),
[escape literal en consultas de Django](https://docs.djangoproject.com/en/5.2/topics/db/queries/#escaping-percent-signs-and-underscores-in-like-statements),
[limpieza de efectos y respuestas fuera de orden en React](https://react.dev/reference/react/useEffect#fetching-data-with-effects)
y [temporizadores del navegador](https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout).
Los 300 ms son una elección local de interacción, no una medición de rendimiento.
No se promete capacidad productiva ni se añaden índices sin evidencia que lo justifique.

Plan pendiente de aprobación humana. No se crea `tasks.md`, no se implementa ni
se ejecutan pruebas de aplicación. La revisión independiente obligatoria del
SDD completo se realizará cuando existan los tres documentos, antes de solicitar
aprobación para implementar. Una revisión preliminar de este plan no la sustituye.

## 4. Revisión independiente preliminar del plan — 2026-11-16

Delegación nueva mediante selección del rol configurado `technical-reviewer`,
con encargo de solo lectura y sin heredar el razonamiento del principal. Examinó
spec y plan, AGENTS, guía/definición del revisor, constitución pertinente,
contratos y coordinadores frontend/backend, pruebas relacionadas y cambios
documentales respecto de `main`. `tasks.md` todavía no existe por la etapa
autorizada; esta revisión no se presenta como revisión del SDD completo.

Resultado: **sin hallazgos demostrables, bloqueos técnicos o decisiones humanas
indispensables adicionales**. Consideró el plan fiel a la spec y viable sobre
la base actual, sin redundancia sustancial. Contrastó compatibilidad de modos,
validador separado, sesión y concurrencia, aborto más descarte, memoria de
retorno, semántica accesible y separación de verificaciones simuladas/reales.

Precisión opcional: concretar la renovación CSRF que termina después de iniciar
una escritura o cambiar de ubicación. Se incorporó explícitamente a la etapa 5
como secuencia de verificación de la protección ya prevista en la etapa 2;
no cambia reglas, alcance ni decisiones del plan y no crea tareas anticipadas.

Límites: inspección estática, incluidas pruebas leídas; sin ejecución de suites,
builds o servicios. No acredita implementación, rendimiento, accesibilidad
efectiva ni aislamiento propio del filesystem. No aprueba ni cierra la feature,
y no sustituye la revisión futura de los tres documentos antes de implementar.

Control documental del principal: seis Markdown UTF-8/LF, destinos locales
comprobados y `git diff --check` correcto. Sin pruebas de aplicación por esta
entrega documental. El plan conserva pendiente su aprobación humana.

## 5. Aprobación del plan y autorización de tareas — 2026-11-16

Tras la entrega del plan y la consulta expresa para aprobarlo y continuar con
`tasks.md`, el usuario indica «continua con tasks». Se registra la aprobación
del plan completo y la autorización exclusiva para preparar el desglose desde
spec y plan aprobados. Las referencias a pendientes en las secciones 3 y 4
corresponden a la entrega anterior; no alteran esta aprobación posterior.

Preparado inicialmente [tasks.md](tasks.md) con 44 tareas pendientes, dependencias anteriores,
resultados observables y matriz de cobertura de CA-01–CA-11. Se somete a revisión
independiente del SDD completo antes de solicitar aprobación para implementar.
La autorización de preparar tareas no aprueba el desglose ni inicia ejecución.

## 6. Revisión independiente del SDD completo — 2026-11-16

Delegación nueva con selección del rol configurado `technical-reviewer` y sin
heredar el razonamiento del principal. El revisor examinó directamente spec,
plan y las 44 tareas, AGENTS, su definición/guía, constitución pertinente y los
contratos, coordinadores y pruebas actuales de perfiles, acceso, transporte,
rutas y dashboard. Comparó cambios documentales frente a `main`; no hay cambios
de aplicación. La revisión preliminar del plan de la sección 4 no se utilizó
como sustituto de este examen completo.

Resultado: **sin hallazgos demostrables, bloqueos técnicos, preguntas
indispensables o mejoras opcionales necesarias**. Confirmó fidelidad del
desglose, resultados observables, dependencias anteriores y cobertura de
CA-01–CA-11, sin decisiones nuevas de producto o arquitectura identificadas.
Contrastó modo compatible/validación separada, elegibilidad y consulta SQL,
`privateQuery` sin bloqueo global, errores y renovación CSRF tardíos,
cancelación más descarte, memoria durante `checking` y retorno reconsultado,
accesibilidad prevista y separación entre controles, ensayos y aprobación humana.

Tratamiento: no hay correcciones ni riesgos que aceptar en el alcance revisado.
En el desglose original, T41–T44 correspondían a implementación/evidencia y
aprobación final futuras; no se completaron por este informe.

Límites: revisión estática y pruebas existentes leídas, sin ejecutarlas. El
revisor comprobó `git diff --check` sobre los archivos versionados; las
validaciones del principal sobre los nuevos documentos y sus hashes se usaron
como evidencia aportada, sin atribuir su reproducción al revisor. No ejecutó
builds, servicios o escrituras; no acredita aislamiento propio de solo lectura,
rendimiento, accesibilidad efectiva ni comportamiento de la futura aplicación.

El informe no aprueba tareas, no autoriza implementar y no cierra la feature.
Permanece pendiente la aprobación humana del desglose y autorización de ejecución.

## 7. Compactación del desglose y revisión de seguimiento — 2026-11-16

El usuario solicita reducir el detalle del desglose tras consultar su tamaño y
dificultad. Se agrupan las 44 tareas originales en **18 tareas**, manteniendo
spec y enfoque técnico aprobados, resultados verificables y cobertura de los
once criterios. Se actualizan dependencias y matriz; todas las casillas siguen
pendientes. Se agrupan implementación por responsabilidad, pruebas relacionadas,
documentación/evidencia y los pasos de revisión/cierre, sin recortar verificaciones.

La sección 6 conserva el informe histórico sobre las 44 tareas; no se atribuye
esa revisión al documento compactado. Se solicita seguimiento independiente del
SDD actualizado, con comparación del desglose anterior. No hay aprobación de
las tareas ni autorización de implementación por pedir su compactación.

El mismo rol configurado `technical-reviewer` realizó el seguimiento por lectura:
comparó directamente las 18 tareas con la copia temporal del desglose original,
spec/plan aprobados, matriz y referencias de README, índice, roadmap y changelog.
Resultado: **sin hallazgos, bloqueos técnicos, preguntas indispensables o mejoras
opcionales necesarias**. Confirmó conservación de alcance, escenarios de prueba,
resultados observables, dependencias viables y cobertura de CA-01–CA-11; revisión
de implementación y cierre siguen separados de la revisión de diseño y sujetos
a las aprobaciones correspondientes. No hay correcciones que aplicar.

Límites: comparación documental, sin ejecutar suites, builds o servicios ni
modificar archivos. Comprobó `git diff --check` del contenido versionado; las
otras validaciones del principal no se atribuyen al revisor. No acredita
comportamiento de aplicación o aislamiento propio de solo lectura. Este informe
sí corresponde al desglose compactado, pero no lo aprueba ni autoriza implementar.

Control del principal: spec §§1–6 y plan §§1–2 conservados por SHA-256; 18 tareas
pendientes, dependencias anteriores y once criterios comprobados. Verificados
UTF-8/LF, espacios finales y referencias locales de la entrega. Sin pruebas de
aplicación por este cambio documental.
