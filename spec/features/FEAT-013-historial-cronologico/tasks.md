# FEAT-013 — Tareas del historial cronológico

Estado del documento: Completado; 35/35 tareas.
Revisión final y cierre: Aprobados por el usuario el 2026-11-11.
Fecha de preparación: 2026-11-11.
Fuentes exclusivas del desglose: [spec.md](spec.md) y [plan.md](plan.md), ambos
aprobados por el usuario el 2026-11-11.
Aprobación de las tareas: Usuario, 2026-11-11.
Autorización de implementación: Usuario, 2026-11-11.
Estado de la feature: Completada.

## 1. Lectura y condiciones de ejecución

El estado de ejecución se marca en cada tarea. Cada una tiene resultado observable y
dependencias hacia tareas anteriores; el orden permite trabajar de forma
independiente cuando no exista dependencia. Las fuentes de cada bloque y la
matriz de cobertura remiten a las decisiones ya aprobadas.

No se eligen nuevos contratos, herramientas ni comportamientos desde esta lista.
Se concreta el trabajo derivado de la consulta directa, API y navegación del
plan y de las reglas de la spec. Si surge una decisión necesaria que no esté
resuelta en esas fuentes, se detiene el trabajo afectado para consultarla.

La revisión independiente del SDD completo precede a la aprobación humana que
habilite implementar. Los resultados y límites de las verificaciones
ejecutadas con datos ficticios y entornos aislados constan en secciones 11–13;
la aprobación final y el cierre, en sección 14.

## 2. Consulta del historial en PostgreSQL

Fuentes: plan §1 y §2, etapa 1; spec §3–§5 y §7.

- [x] **T01 — Incorporar la consulta de confirmados propios en salud.**
  Dependencias: ninguna.
  Resultado observable: `apps.health` obtiene `LaboratoryRecord` filtrando por
  `document.owner` de la sesión; incluye confirmados anteriores y de cualquier
  categoría, sin incorporar intentos, borradores o documentos sin confirmación.

- [x] **T02 — Derivar fecha y modo desde el contenido confirmado.**
  Dependencias: T01.
  Resultado observable: expresiones ORM sobre JSONB producen la fecha SQL que
  admite nulos y su modo revisado; correcciones, ausencia y conflicto conservan
  su significado sin recurrir a fechas de carga o metadatos documentales.

- [x] **T03 — Construir la proyección resumida del listado.**
  Dependencias: T01, T02.
  Resultado observable: PostgreSQL deriva el número de filas incluidas y los
  campos del listado de spec §4, unidos a los metadatos documentales necesarios;
  no se recuperan contenido completo, filas excluidas ni artefactos para tarjetas.

- [x] **T04 — Aplicar el orden global en la consulta.**
  Dependencias: T02, T03.
  Resultado observable: la consulta ordena por emisión descendente con nulos al
  final, luego confirmación e identificador documental descendentes, antes de
  dividir en páginas y sin ordenar todo el historial en Python.

- [x] **T05 — Probar selección, proyección y orden con PostgreSQL.**
  Dependencias: T01, T02, T03, T04.
  Resultado observable: pruebas con confirmados ficticios cubren todas las
  categorías, exclusiones, los cuatro modos de fecha, diferencias entre fechas
  documentales y revisadas y ambos desempates, contrastando los resultados esperados.

## 3. API de lectura y controles backend

Fuentes: plan §2, etapas 2 y 4; spec §4, §6–§9.

- [x] **T06 — Exponer el listado privado de salud.**
  Dependencias: T03, T04.
  Resultado observable: `GET /api/history/` se integra desde `apps.health` con
  `AccessView` y serializers explícitos; devuelve solo la proyección autorizada,
  no permite escrituras y conserva la sonda técnica `/api/health/`.

- [x] **T07 — Paginar el conjunto autorizado en la base de datos.**
  Dependencias: T06.
  Resultado observable: `PageNumberPagination` usa veinte entradas por página y
  `page` entero positivo, con `count`, `next`, `previous`, `results`; el recuento
  y los límites se aplican al conjunto propio ya ordenado, no a una lista completa
  cargada por el backend.

- [x] **T08 — Diferenciar errores y conservar las protecciones HTTP.**
  Dependencias: T07.
  Resultado observable: página inválida devuelve 404 `invalid_page`, fallo de
  infraestructura 503 `unavailable` y primera página vacía una respuesta de
  listado vacío; las respuestas de sesión y `no-store` mantienen el patrón vigente.

- [x] **T09 — Probar el contrato y el aislamiento por cuenta.**
  Dependencias: T06, T07, T08.
  Resultado observable: pruebas HTTP verifican sesión requerida, campos y
  recuentos propios, lectura sin escritura y ausencia de privilegios clínicos
  por profesión o indicadores de personal/superusuario; manipular solicitudes
  no permite elegir otro titular ni consultar resultados o descargas ajenos.

- [x] **T10 — Probar fronteras de página y errores recuperables.**
  Dependencias: T05, T07, T08.
  Resultado observable: con más de veinte confirmados, las pruebas recorren el
  conjunto estable sin omisiones ni duplicados, incluidos empates y registros sin
  fecha en fronteras; distinguen vacío, página no válida y fallo de infraestructura.

- [x] **T11 — Comprobar la consulta acotada y sin efectos sobre el historial.**
  Dependencias: T06, T07, T08.
  Resultado observable: pruebas e inspección del SQL/proyección demuestran que
  el listado no carga contenido completo ni hace consultas por tarjeta, abre
  originales, llama a `processing.snapshot`, reconcilia intentos o modifica
  confirmados y fuentes; conserva funcionamiento con el original inaccesible.

## 4. Interfaz, sesión y navegación

Fuentes: plan §2, etapas 3 y 4; spec §4–§9.

- [x] **T12 — Incorporar el cliente tipado de lectura del historial.**
  Dependencias: T06, T07, T08.
  Resultado observable: `history` consulta con `fetch` y valida la proyección,
  el envoltorio de paginación y sus enlaces antes de usarlos; conserva errores
  y opciones de privacidad de la base HTTP existente sin persistir datos médicos.

- [x] **T13 — Registrar la pantalla dentro del control de sesión.**
  Dependencias: T12.
  Resultado observable: `/historial` abre «Mi historial» dentro de `App`, también
  por enlace directo y sin completar el perfil, con navegación al inicio y
  Documentos; durante comprobación o fallo de sesión aplica el flujo vigente.

- [x] **T14 — Vincular la paginación con la URL.**
  Dependencias: T12, T13.
  Resultado observable: `location.search` determina la página, la ausencia del
  parámetro abre la primera y los enlaces anterior/siguiente construyen destinos
  locales; cada respuesta reemplaza la página en lugar de acumular entradas.

- [x] **T15 — Vincular las lecturas a la cuenta y ubicación vigentes.**
  Dependencias: T12, T13, T14.
  Resultado observable: se abortan o descartan respuestas obsoletas, se retiran
  datos durante incertidumbre o cambio de cuenta y se consulta nuevamente al
  volver a la ruta o reintentar, sin caché médica persistente ni escrituras.

- [x] **T16 — Mostrar las entradas resumidas del historial.**
  Dependencias: T12, T13.
  Resultado observable: cada tarjeta presenta título, tipo Laboratorio, cantidad
  de resultados incluidos e instante de confirmación de spec §4 como texto
  adaptable, usando la referencia visual y estilos vigentes.

- [x] **T17 — Presentar fechas, grupos y procedencia de la fecha.**
  Dependencias: T14, T16.
  Resultado observable: la emisión se muestra sin desplazamiento horario, la
  corrección se identifica y ausencias/conflictos mantienen sus mensajes y el
  grupo sin fecha, también cuando continúa en otra página; la confirmación
  permanece diferenciada como fecha y hora técnica.

- [x] **T18 — Integrar estados y recuperación de lectura.**
  Dependencias: T14, T15, T16.
  Resultado observable: carga, vacío, página inválida y fallo de consulta tienen
  mensajes diferenciados; se ofrece Documentos ante vacío, volver a la primera
  ante página inválida y reintento explícito ante fallo, sin mostrar datos de
  otra página ni comunicar éxito o vacío falsos.

- [x] **T19 — Enlazar resultados y documento de origen.**
  Dependencias: T13, T16.
  Resultado observable: «Ver resultados» abre la ruta de revisión existente en
  modo de lectura del confirmado y el vínculo documental abre su detalle y
  descarga protegida; Atrás recupera la página del historial mediante su URL,
  sin crear otro formulario ni comprobar originales por tarjeta.

- [x] **T20 — Activar la entrada del dashboard en escritorio y móvil.**
  Dependencias: T13.
  Resultado observable: «Historial médico» abre `/historial` en ambos menús y
  deja de indicar «Próximamente»; las demás funciones futuras y las restricciones
  de navegación durante comprobación de sesión conservan su comportamiento.

- [x] **T21 — Probar cliente, rutas y paginación de la interfaz.**
  Dependencias: T12, T13, T14, T19, T20.
  Resultado observable: Vitest/Testing Library cubren validación de respuestas y
  enlaces, entrada desde dashboard, enlace directo, recarga y Atrás/Adelante,
  regreso desde resultados/documento y sustitución de página sin acumular filas.

- [x] **T22 — Probar aislamiento de lecturas y recuperación de errores.**
  Dependencias: T15, T18.
  Resultado observable: las pruebas diferencian vacío y errores, comprueban
  retirada de datos con sesión incierta, cambios de cuenta/página y respuestas
  tardías, y verifican que reintentar solo repite la consulta autorizada.

- [x] **T23 — Probar presentación de fechas y operación accesible.**
  Dependencias: T16, T17, T18, T19, T20.
  Resultado observable: pruebas de interfaz cubren contenido resumido, emisión
  corregida/ausente/conflictiva, fechas sin desplazamiento horario y grupos que
  continúan entre páginas; acciones y avisos tienen nombres accesibles y la
  información de fecha/estado no depende solo del color.

## 5. Recorrido integrado y evidencia de verificación

Fuentes: plan §2, etapa 4; spec §6–§9 y CA-01–CA-12.

- [x] **T24 — Preparar los datos ficticios del recorrido integrado.**
  Dependencias: T05, T09, T10.
  Resultado observable: un entorno aislado contiene dos cuentas y más de veinte
  confirmados propios, con fechas y situaciones de spec §4–§5; se distinguen los
  confirmados previos al recorrido y se conserva un estado inicial para comparar
  persistencia, sin documentos personales ni cambios al conjunto de evaluación.

- [x] **T25 — Verificar cronología, páginas y actualización con API real.**
  Dependencias: T14, T17, T18, T20, T24.
  Resultado observable: el recorrido real reúne los confirmados previos, permite
  recorrerlos completos con el orden y grupos esperados y refleja una nueva
  confirmación al consultar de nuevo; URL, recarga y regreso mantienen la página
  sin prometer una instantánea fija entre consultas.

- [x] **T26 — Verificar resultados, fuente y descarga reales.**
  Dependencias: T19, T24.
  Resultado observable: desde una entrada se consultan valores, correcciones,
  exclusiones y procedencia y se descargan los mismos bytes autorizados; un fallo
  temporal controlado de la fuente conserva listado y confirmado consultables,
  comunica indisponibilidad y no presenta descarga exitosa.

- [x] **T27 — Verificar aislamiento y sesión con las cuentas del ensayo.**
  Dependencias: T09, T15, T18, T24.
  Resultado observable: el recorrido con API real no revela entradas, recuentos,
  resultados ni descargas ajenos, incluso al manipular identificadores; cerrar,
  recuperar o cambiar sesión retira el contenido y no reutiliza respuestas de
  la otra cuenta ni almacena datos médicos en navegador o logs.

- [x] **T28 — Comparar persistencia y conservar los recorridos existentes.**
  Dependencias: T11, T25, T26, T27.
  Resultado observable: las lecturas conservan resultados, fuentes y metadatos
  iguales antes y después; la nueva confirmación de T25 se identifica como una
  escritura separada del ensayo. Siguen disponibles Documentos y las restricciones
  de consulta, edición y reprocesamiento de confirmados de FEAT-012.

- [x] **T29 — Comprobar presentación y teclado en navegador real.**
  Dependencias: T17, T18, T19, T20, T25, T26, T27.
  Resultado observable: a 360/1280 px se recorren menús, páginas y enlaces por
  teclado, con avisos accesibles, fechas diferenciadas y títulos legibles sin
  desbordamiento horizontal; se registran capturas, navegador y límites reales.

- [x] **T30 — Ejecutar los controles y regresiones de los componentes afectados.**
  Dependencias: T05, T09, T10, T11, T21, T22, T23.
  Resultado observable: se registran comandos reales y resultados de los controles
  existentes backend/frontend y regresiones de sesión, documentos y procesamiento;
  se explican fallos o comprobaciones no ejecutables sin atribuir resultados
  previos de FEAT-012 a esta implementación.

## 6. Documentación y revisión final de implementación

Fuentes: plan §2, etapa 4; spec CA-12.

- [x] **T31 — Documentar el historial implementado y sus puntos de entrada.**
  Dependencias: T06, T08, T19, T20, T28.
  Resultado observable: la documentación del módulo explica consulta, contrato,
  navegación, permisos y relación con resultados/originales, enlazando las fuentes;
  README e índice reflejan lo disponible sin duplicar las reglas de la spec.

- [x] **T32 — Consolidar evidencia por criterio y actualizar el estado real.**
  Dependencias: T25, T26, T27, T28, T29, T30, T31.
  Resultado observable: estas tareas reúnen comandos, resultados, capturas,
  comparación de persistencia y cobertura de CA-01–CA-12; roadmap y registro de
  cambios mantienen implementación, revisiones y cierre según su estado real.

- [x] **T33 — Obtener revisión independiente del código y la evidencia.**
  Dependencias: T32.
  Resultado observable: `technical-reviewer` devuelve un informe sobre cambios,
  pruebas y evidencia frente al SDD aprobado, con hallazgos y límites registrados
  antes de la revisión final del usuario, sin modificar la implementación.

- [x] **T34 — Tratar hallazgos y verificar las correcciones afectadas.**
  Dependencias: T33.
  Resultado observable: se registran tratamiento y comprobaciones de hallazgos,
  con seguimiento independiente cuando corresponda; los críticos/altos se resuelven
  antes de avanzar. Se distingue cualquier decisión del usuario de la ausencia
  de correcciones necesarias si el informe no encuentra defectos.

- [x] **T35 — Entregar para revisión final y registrar su resultado.**
  Dependencias: T34.
  Resultado observable: el usuario recibe cumplimiento por criterio, evidencia
  y limitaciones; solo su aprobación final habilita registrar cierre en SDD,
  roadmap y documentación. La implementación disponible no se presenta por sí
  sola como feature cerrada.

## 7. Matriz de cobertura

Esta relación vincula construcción y verificación; no acredita ejecución ni
sustituye los criterios de la spec.

| Criterio | Tareas relacionadas |
|---|---|
| CA-01 | T13, T19, T20, T21, T25, T29 |
| CA-02 | T01, T03, T05, T09, T24, T25 |
| CA-03 | T02, T03, T05, T06, T12, T16, T17, T23, T26 |
| CA-04 | T02, T04, T05, T10, T17, T23, T25 |
| CA-05 | T04, T07, T08, T10, T14, T18, T21, T24, T25 |
| CA-06 | T19, T21, T26 |
| CA-07 | T01, T06, T07, T09, T24, T27 |
| CA-08 | T08, T09, T12, T13, T15, T22, T27 |
| CA-09 | T08, T10, T11, T15, T18, T22, T28 |
| CA-10 | T11, T19, T26, T28 |
| CA-11 | T01, T11, T15, T24, T25, T28, T30 |
| CA-12 | T21, T22, T23, T24, T25, T26, T27, T28, T29, T30, T31, T32, T33, T34, T35 |

## 8. Registro de preparación — 2026-11-11

El usuario aprueba `plan.md` y solicita preparar únicamente este desglose desde
spec y plan aprobados, sin decisiones nuevas ni código. Se preparan 35 tareas
pendientes con dependencias, resultados observables y cobertura de los doce
criterios. No se identificaron decisiones adicionales necesarias durante la
preparación ni se modificaron reglas o mecanismos de las fuentes aprobadas.

La revisión independiente del SDD completo y las comprobaciones documentales
constan en el plan y en la sección siguiente de este documento. Preparar esta
lista no aprueba las tareas ni autoriza su ejecución.

## 9. Revisión SDD y comprobaciones de preparación — 2026-11-11

Revisión independiente del SDD completo finalizada: **sin hallazgos confirmados,
bloqueos ni decisiones adicionales indispensables**. El alcance, informe y
limitaciones constan en el [plan, sección 6](plan.md#6-revisión-del-sdd-completo--2026-11-11).
No fueron necesarias correcciones al desglose.

El principal comprobó siete documentos UTF-8/LF con salto final y sin espacios
finales, 222 enlaces locales y 48 anclas válidos, T01–T35 pendientes con resultado
observable y 100 dependencias válidas hacia tareas anteriores, sin ciclos. La
matriz cubre los doce criterios y las 35 tareas. La comparación SHA-256 mantiene
intactos los cuerpos aprobados de spec §1–§9 y plan §1–§4; solo se actualizaron
metadatos y registros de aprobación/revisión.

`git diff --check` correcto; la comprobación de formato incluye los documentos
nuevos. Git enumera únicamente siete Markdown cambiados y la carpeta de FEAT-013
contiene spec, plan y tasks. No se ejecutaron pruebas de aplicación ni controles
de producto por tratarse de preparación documental. Las 35 tareas permanecen
en borrador para aprobación humana, sin implementación iniciada.

## 10. Aprobación de tareas e implementación — 2026-11-11

El usuario indica «feat013 aprobada, marcala e implementala». Se registra la
aprobación de las tareas y la autorización para implementar el SDD completo,
cuya revisión independiente previa no encontró hallazgos. Se inicia el trabajo
en `codex/FEAT-013-historial-cronologico`, conservando los cambios documentales
existentes. La autorización no implica aprobación final ni cierre de la feature.

## 11. Implementación y verificación — 2026-11-11

Implementación disponible en la rama de trabajo, sin commit, publicación ni
integración. La aprobación del usuario de sección 10 habilitó las 35 tareas.
T01–T35 ejecutadas; entrega registrada en sección 13 y aprobación final del
usuario en sección 14. Los registros de preparación de secciones 8–9 son
antecedentes históricos, no el estado actual de autorización.

### Cambios y contrato

- `apps.health.history.own_history`: consulta de `LaboratoryRecord` por titular,
  fecha SQL nullable y modo desde JSONB, conteo de filas incluidas en PostgreSQL,
  orden global con nulos al final y proyección de seis campos. Sin nuevas tablas,
  migraciones o campos precalculados, sin originales ni `processing.snapshot`.
- API `GET /api/history/`: `AccessView`, serializer explícito, veinte por página,
  `count/next/previous/results`; página positiva, inválida 404 `invalid_page`,
  vacío 200 y caída de base 503 `unavailable`, siempre `no-store`.
- Cliente y pantalla `history`: `/historial?page=N`, presentación resumida,
  modos de fecha, enlaces locales validados, reintentos de lectura y grupos que
  continúan entre páginas. `App` controla sesión y remonta por ubicación/cuenta;
  el efecto aborta y descarta resultados antiguos. Dashboard habilitado en ambos
  menús; resultados/documento reutilizan FEAT-012/009.
- [Guía del módulo](../../../docs/modules/history.md), navegación, README,
  índice, roadmap y changelog actualizados. Scripts reproducibles en
  `tools/history_verification/`, sin dependencias de producto nuevas.

### Controles ejecutados

| Comando real | Resultado |
|---|---|
| `docker compose --profile test run --rm tests sh -c 'ruff format apps/health && ruff check . && ruff format --check . && python manage.py check --database default && pytest -q'` | Ruff correcto, 99 archivos con formato, Django sin incidencias; **247 pruebas aprobadas** en 114,28 s con PostgreSQL aislado. Incluye 15 nuevas de historial y regresiones completas. |
| `docker compose run --rm --no-deps frontend sh -c 'pnpm exec prettier --write src/features/history && pnpm test -- src/features/history/HistoryPage.test.tsx'` | Formato aplicado; esa invocación ejecutó la suite completa: **152 pruebas aprobadas en 8 archivos**, incluidas 15 nuevas de historial. |
| `docker compose run --rm --no-deps frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm build'` | ESLint sin advertencias, Prettier y TypeScript correctos; Vite construyó 136 módulos. |
| `docker compose --profile test run --rm -v /Users/nico/Desktop/MEDLINK/tools/history_verification:/verification tests sh -c 'ruff format /verification && ruff check /verification'` | Script del escenario formateado y análisis correcto. |
| `docker compose run --rm --no-deps -v /Users/nico/Desktop/MEDLINK/tools/history_verification:/verification frontend pnpm exec prettier --write /verification/browser.cjs /verification/compose.yaml` | Formato de scripts CJS/YAML aplicado; repetido CJS tras completar las capturas. |

Las pruebas del selector acreditan tres consultas bajo autenticación forzada
(disponibilidad, count y proyección paginada), `LIMIT/OFFSET`, orden SQL y seis
campos sin devolver `content`, sin consulta por tarjeta ni apertura de fuentes.
No se extrapola esa cifra a consultas de autenticación de una sesión real ni
se afirma un tiempo de respuesta o escalabilidad no medidos.

### Recorrido integrado y persistencia

[Evidencia reproducible](../../../docs/evidence/FEAT-013/README.md) con dos
cuentas ficticias, una con indicadores de personal/superusuario, 41 confirmados
propios previos de todas las categorías y los cuatro modos de fecha, uno ajeno
y un borrador pendiente. Se usan PDFs ficticios privados. La preparación usa
servicios y validadores existentes con propuestas ficticias; no ejecuta OCR.

Chromium 158.0.8127.18, zona America/Santiago: páginas 20/20/1 con orden esperado
independiente y sin duplicados; URL, recarga y Atrás/Adelante; regreso desde
resultado y documento a página 2; correcciones, exclusiones y procedencia;
descarga con SHA-256 idéntico; lectura ajena e inexistente indistinguibles;
cuentas, recuentos y sesiones aislados, cierre/cambio de cuenta y web storage
vacío. Teclado para paginación y menú móvil; capturas a 360/1280 px sin
desbordamiento, incluido título largo, inspeccionadas por el principal.

Una fuente retirada físicamente solo en el ensayo conserva listado y confirmado;
API y pantalla informan indisponibilidad, descarga 503 y restauración del mismo
archivo. Las instantáneas antes/después de lecturas son idénticas en documentos,
confirmados, propuestas, borradores, estados, operaciones y hashes originales.
Sesiones, cuotas y perfil opcional quedan fuera de esa comparación.

Después se confirma el borrador por UI/API con CSRF real: 41→42 propios,
primero el nuevo con fecha corregida. La instantánea final distingue esa escritura,
conserva documentos, fuentes y confirmados anteriores y verifica una operación
nueva y un avance de versión del borrador/estado objetivo.

### Cobertura de criterios

| Criterios | Evidencia ejecutada |
|---|---|
| CA-01 | App/HistoryPage y navegador: enlace directo, dashboard escritorio/móvil, perfil incompleto y navegación. |
| CA-02–CA-04 | PostgreSQL: selección, categorías, fechas revisadas, exclusiones y ambos desempates; proyección y presentación de los cuatro modos; conjunto previo en navegador. |
| CA-05 | 45 confirmados en pruebas, 41 en navegador; fronteras de fecha/sin fecha, empates, URL, recarga, Atrás/Adelante y recuperación de página inválida. |
| CA-06 | Pruebas de procesamiento/documentos y recorrido real de resultados, correcciones/exclusiones, fuente y mismos bytes. |
| CA-07–CA-08 | Dos cuentas, staff/superusuario, solicitudes manipuladas, sesión/no-store y pruebas de respuestas tardías tras cambio de página/cuenta; sesión real y CSRF en navegador. |
| CA-09–CA-10 | Vacío, inválida y caída diferenciados; reintento sin escrituras; fuente inaccesible real, consulta persistida y descarga 503. |
| CA-11 | Instantáneas idénticas en lecturas; nueva confirmación separada y regresiones completas de FEAT-012/009. |
| CA-12 | Controles, teclado, capturas 360/1280, integración y revisión independiente completados; aprobación final del usuario registrada en sección 14. |

### Fallos intermedios y límites

La primera ejecución estática backend detectó líneas largas antes de aplicar
Ruff. Una aserción SQL inicial confundía el uso de `content` dentro de la función
JSONB con su devolución completa; se sustituyó por comprobar la selección exacta
de campos. Después, los 247 casos pasaron. No se ocultaron fallos de producto.

El primer seed excedió 160 caracteres en un título ficticio; se acotó y se
recreó solo el proyecto temporal, añadiendo transacción al seed. Docker no
publicaba el puerto de una UI conectada únicamente a red interna: se añadió
una segunda red exclusiva de esa UI y localhost. Un primer recorrido encontró
la redirección inicial al perfil opcional; el script ahora contempla «Omitir por
ahora» sin completar datos. Las repeticiones finales pasaron.

El 503 de listado del navegador es una simulación de transporte para verificar
la UI; el backend se prueba con `OperationalError`, sin afirmar caída real de
PostgreSQL. No hay nuevo ensayo de calidad OCR, carga masiva, otros navegadores
ni dispositivos físicos. La revisión final y el cierre corresponden al usuario.

## 12. Revisión técnica independiente de implementación — 2026-11-11

Se seleccionó el agente configurado `technical-reviewer`, con contexto separado,
para contrastar los cambios frente a `5f74990f791914742b9e4b8a14d293fd095b5557`.
Inspeccionó archivos nuevos/no rastreados y modificados de backend, frontend,
scripts, documentación modular, SDD, constitución y evidencia. Leyó pruebas
nuevas y dependencias pertinentes de sesión, documentos y procesamiento.

Resultado: **sin hallazgos confirmados ni bloqueos técnicos**. Consideró la
implementación coherente con el SDD aprobado: filtro antes del recuento y
paginación, seis campos de proyección JSONB, orden y páginas, errores/no-store,
montaje por cuenta/ubicación, aborto y descarte de respuestas, modos de fecha,
navegación y reutilización de resultados/fuente sin escrituras del historial.
No identificó defectos preexistentes relevantes ni decisiones indispensables.

Comparó directamente las instantáneas antes/después y final: lecturas sin
alteraciones y confirmación separada conservando anteriores. Inspeccionó capturas
de escritorio, continuación sin fecha y título largo móvil. Los resultados de
247 pruebas backend y 152 frontend de sección 11 son evidencia del principal;
el revisor no ejecutó suites, builds, instalaciones ni servicios y no editó
archivos. Sus permisos son heredados, sin aislamiento independiente de solo lectura.

Sugirió como **mejora opcional de cobertura**, sin defecto funcional demostrado,
que más de veinte fechados empatados atraviesen la frontera de página. Se trata
parametrizando el caso existente con 19 y 21 fechados entre 45 confirmados:
ambos comparten fecha/confirmación y preservan el caso sin fecha en fronteras.
La implementación de producto no cambia. Se ejecutan nuevamente controles y
suite backend; resultado y seguimiento acotado se registrarán a continuación.

La revisión reconoce límites de caída real de base, carga masiva, OCR, otros
navegadores y dispositivos físicos. No mide escalabilidad ni garantiza ausencia
de defectos, no sustituye aprobación humana ni cierra FEAT-013.

Comprobación documental del principal previa al informe: diez Markdown,
246 enlaces locales y 49 anclas válidos; archivos UTF-8/LF sin espacios finales
y `git diff --check` correcto. Las dos instantáneas de lecturas también son
idénticas byte a byte. El ensayo temporal se retiró conservando su evidencia;
no se detuvieron los servicios de desarrollo.

## 13. Seguimiento y entrega para revisión final — 2026-11-11

La mejora de cobertura de sección 12 quedó comprobada por el principal con:

```sh
docker compose --profile test run --rm tests sh -c 'ruff format apps/health/tests/test_history.py && ruff check . && ruff format --check . && python manage.py check --database default && pytest -q'
```

Ruff y formato correctos (99 archivos), Django sin incidencias; **248 pruebas
backend aprobadas en 110,90 s**, incluidas **16 de historial**. El frontend conserva
la verificación de **152 pruebas**, análisis estático, formato, tipos y build de
sección 11: no hubo cambios frontend posteriores que requiriesen repetirla.

Se solicitó seguimiento al mismo `technical-reviewer`, limitado a inspeccionar
el caso modificado y su evidencia. Resultado: **mejora opcional cubierta, sin
hallazgos afectados ni bloqueos**. Confirmó que 19/21 fechados entre 45 registros
cubren empates fechados entre páginas y conservan fronteras sin fecha, orden
completo, ambos desempates, tamaños, enlaces y ausencia de duplicados. No quedan
preguntas o mejoras necesarias en ese seguimiento. No ejecutó controles ni editó
archivos; permisos heredados. Ninguna revisión concede aprobación o cierre.

Se entrega la implementación con T01–T34 completadas, documentación actualizada,
cobertura y evidencia por criterio en sección 11 y límites explícitos. Los
controles documentales finales y `git diff --check` son correctos. La carpeta de
evidencia conserva los resultados del ensayo ya retirado. No se añadieron
migraciones ni dependencias; se conservaron los cambios documentales previos.

En esta entrega T35 quedó pendiente de la revisión final del usuario; la
autorización inicial de implementación no aprobaba anticipadamente los resultados.
La aprobación posterior y el cierre se registran en sección 14. No se han
realizado commit, publicación o integración.

## 14. Revisión final y cierre — 2026-11-11

Tras la entrega de implementación, evidencia y revisión técnica sin hallazgos,
el usuario indica: «dejemosla como completa por ahora, puede que despues quiera
arreglar unas cosas o su funcionamiento». Se registra su aprobación final y el
cierre de FEAT-013; T35 completada y **35/35 tareas terminadas**.

Con las features previas cerradas, la fase 3 — Documentos e historial — queda
completada en su alcance vigente: originales privados, extracción/revisión y
consulta cronológica de laboratorios confirmados con procedencia. Se conservan
los resultados de 248 pruebas backend y 152 frontend, los controles, la evidencia
integrada y los límites documentados; este cierre no ejecuta nuevas pruebas ni
cambia el comportamiento.

La posibilidad de ajustar la presentación o el funcionamiento más adelante queda
registrada como intención general del usuario. Los cambios concretos se definirán
cuando los solicite; no hay un ajuste pendiente identificado ni otra feature o
fase autorizada para implementar. Roadmap e índices reflejan el cierre.

Comprobación documental del cierre: ocho Markdown en UTF-8/LF sin espacios
finales, 230 enlaces locales y 51 anclas válidos, T01–T35 marcadas y estado
coherente de feature/fase. `git diff --check` correcto. No se ejecutaron pruebas
de aplicación por este cambio exclusivamente documental.

## 15. Autorización de commit y publicación — 2026-11-11

El usuario solicita «haz los commit a github». Autoriza crear el commit de
FEAT-013, incluida su documentación y evidencia ficticia revisadas, y publicar
la rama `codex/FEAT-013-historial-cronologico` en el remoto `origin` de MEDLINK.
La feature conserva su cierre aprobado y sus 35/35 tareas. La integración en
`main` sigue el flujo de pull request y no se realiza por esta solicitud.
