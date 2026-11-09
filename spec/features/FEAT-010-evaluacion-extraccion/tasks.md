# FEAT-010 — Tareas de preparación de la evaluación de extracción

Estado del documento: Aprobado; 39 tareas completadas, revisión final y cierre aprobados por el usuario el 2026-11-08.
Fecha de preparación: 2026-11-07.
Base: [spec.md](spec.md) y [plan.md](plan.md), aprobados por el usuario el 2026-11-07.
Aprobación de tareas e implementación: Usuario, 2026-11-08.

## 1. Uso, fuentes y dependencias

Las 39 tareas derivan exclusivamente de spec y plan. No se identificaron
decisiones nuevas necesarias para prepararlas. Si aparece una decisión faltante,
detener la preparación y consultarla, sin incorporarla por inferencia.

La ejecución de las tareas quedó autorizada el 2026-11-08. El avance se registra
solo contra resultados comprobados; la revisión final y el cierre requieren
aprobación posterior del usuario. Las dependencias incluyen las transitivas; las fuentes de cada
bloque delimitan su alcance y conservan las reglas sin redefinirlas aquí.

Marcar cada tarea solo con evidencia de su resultado. Registrar comandos reales,
resultados, fallos, correcciones y limitaciones al ejecutarla. No trasladar
resultados de FEAT-009 como comprobaciones realizadas para FEAT-010.

## 2. Entorno y entradas de generación

Fuentes: plan §1 y §2, etapa 1; spec §3, §5 y §7.

- [x] **T01 — Incorporar la dependencia de generación aprobada.**
  Dependencias: ninguna.
  Resultado observable: ReportLab 5.1.0 queda declarado en el grupo `dev` del
  backend y resuelto en `uv.lock`, conservando las versiones existentes de
  Python, Pillow y pypdf y sin añadir un motor de extracción.

- [x] **T02 — Preparar la ejecución independiente de las herramientas.**
  Dependencias: T01.
  Resultado observable: las herramientas de `src/backend/tools/laboratory_evaluation/`
  se ejecutan con la imagen de desarrollo existente, sin inicializar Django ni
  acceder a red, credenciales o volúmenes de datos de la aplicación; sus salidas
  se dirigen a una ubicación temporal sin sobrescribir el conjunto revisado.

- [x] **T03 — Definir las entradas JSON de los doce casos.**
  Dependencias: T02.
  Resultado observable: `docs/evaluation/laboratory/` contiene definiciones UTF-8
  del contenido ficticio, páginas y transformaciones de LAB-01 a LAB-12,
  identificando su relación con los casos y familias de la spec y separándolas
  de las referencias esperadas.

- [x] **T04 — Preparar la fuente local para ambos tipos de salida.**
  Dependencias: T02.
  Resultado observable: la generación PDF y rasterizada carga la misma
  `K2D-Regular.ttf` ya versionada, con identidad de sus bytes y referencia a la
  licencia conservadas, sin descargar ni sustituir la tipografía.

## 3. Generación controlada de los archivos

Fuentes: plan §2, etapa 2; spec §4–§5 y §7.

- [x] **T05 — Preparar la generación de PDF con texto.**
  Dependencias: T03, T04.
  Resultado observable: ReportLab produce páginas y tablas con texto real,
  fuente y dimensiones fijadas, leyenda ficticia visible y metadatos controlados
  para la salida reproducible, dentro del entorno y destino de T02.

- [x] **T06 — Preparar la generación de páginas rasterizadas.**
  Dependencias: T03, T04.
  Resultado observable: Pillow dibuja las páginas con el contenido y disposición
  definidos, con parámetros fijados para imágenes y transformaciones, conservando
  la leyenda ficticia visible en las variantes.

- [x] **T07 — Generar el caso base LAB-01.**
  Dependencias: T05.
  Resultado observable: existe el PDF con texto, fecha de emisión explícita y
  tabla sencilla de LAB-01, con todos los campos de la referencia básica visibles.

- [x] **T08 — Generar las variantes de imagen LAB-02 y LAB-03.**
  Dependencias: T06, T07.
  Resultado observable: PNG y JPEG conservan la misma información de LAB-01;
  el JPEG incorpora inclinación y compresión leves sin perder legibilidad ni
  modificar los datos de esa familia.

- [x] **T09 — Generar el PDF rasterizado LAB-04.**
  Dependencias: T05, T08.
  Resultado observable: ReportLab envuelve la página rasterizada de la familia
  LAB-01 a LAB-04, sin añadir una capa de texto oculta ni cambiar su información.

- [x] **T10 — Generar el caso multipágina LAB-05.**
  Dependencias: T05.
  Resultado observable: el PDF contiene las dos páginas, continuación de tabla
  y encabezado repetido previstos, con filas localizables por página.

- [x] **T11 — Generar el caso de resultados literales LAB-06.**
  Dependencias: T05.
  Resultado observable: el PDF muestra resultados cualitativos, cero, signos y
  separadores decimales según su definición, conservando las asociaciones de
  cada fila sin conversiones numéricas ni interpretaciones clínicas.

- [x] **T12 — Generar el caso de ausencias LAB-07.**
  Dependencias: T06.
  Resultado observable: el PNG es legible y deja sin declarar unidades y
  referencias en las filas previstas, sin completarlas durante la generación.

- [x] **T13 — Generar el caso de fechas diferenciadas LAB-08.**
  Dependencias: T05.
  Resultado observable: el PDF identifica explícitamente una fecha de muestra
  y otra de emisión distintas, sin confundir sus etiquetas.

- [x] **T14 — Generar el caso sin contenido útil LAB-09.**
  Dependencias: T05.
  Resultado observable: el PDF válido conserva solo la leyenda ficticia y no
  contiene datos clínicos ni resultados de laboratorio.

- [x] **T15 — Generar el caso ilegible LAB-10.**
  Dependencias: T06.
  Resultado observable: el PNG contiene la tabla deliberadamente ilegible
  prevista, manteniendo legible la identificación ficticia del documento.

- [x] **T16 — Generar el caso fuera de alcance LAB-11.**
  Dependencias: T05.
  Resultado observable: existe un PDF de receta completamente ficticia,
  identificado como prueba y distinguible de un examen de laboratorio.

- [x] **T17 — Generar el caso de conflicto LAB-12.**
  Dependencias: T05.
  Resultado observable: el PDF conserva filas de laboratorio legibles y dos
  fechas de emisión contradictorias, sin resolver la contradicción al generarlo.

- [x] **T18 — Coordinar la generación del conjunto completo.**
  Dependencias: T07, T08, T09, T10, T11, T12, T13, T14, T15, T16, T17.
  Resultado observable: una ejecución local produce los doce archivos finales
  con sus parámetros y relaciones identificables en una ubicación temporal;
  conserva el conjunto revisado y no actualiza automáticamente sus hashes.

## 4. Referencias, catálogo y revisión visual

Fuentes: plan §2, etapas 1 y 3; spec §4–§7.

- [x] **T19 — Preparar la representación JSON de las referencias.**
  Dependencias: T03.
  Resultado observable: el formato versionado permite expresar estado global,
  filas identificables, valores, ausencias, ambigüedades y procedencia por página
  y fila/columna, con texto de origen y fecha normalizada cuando corresponda.

- [x] **T20 — Preparar las referencias de la familia LAB-01 a LAB-04.**
  Dependencias: T07, T08, T09, T19.
  Resultado observable: cada archivo de la familia tiene su referencia propia,
  con los mismos datos esperados y procedencia localizable en su formato final;
  no se da por correcta solo por coincidir con la entrada del generador.

- [x] **T21 — Preparar la referencia multipágina LAB-05.**
  Dependencias: T10, T19.
  Resultado observable: la referencia conserva todas las filas y sus páginas,
  distinguiendo los encabezados repetidos de las determinaciones reales.

- [x] **T22 — Preparar las referencias literales y de ausencia LAB-06 y LAB-07.**
  Dependencias: T11, T12, T19.
  Resultado observable: las referencias conservan textos y asociaciones,
  distinguen cero y resultados negativos declarados de campos ausentes y no
  completan unidades o referencias omitidas.

- [x] **T23 — Preparar las referencias de fechas LAB-08 y LAB-12.**
  Dependencias: T13, T17, T19.
  Resultado observable: LAB-08 identifica la emisión sin usar la fecha de
  muestra; LAB-12 mantiene filas legibles y registra el conflicto de emisión,
  sin seleccionar una fecha arbitraria ni modificar metadatos de FEAT-009.

- [x] **T24 — Preparar las referencias de los casos negativos LAB-09 a LAB-11.**
  Dependencias: T14, T15, T16, T19.
  Resultado observable: las referencias diferencian ausencia de contenido útil,
  ilegibilidad y tipo fuera de alcance, con procedencia de esas condiciones,
  sin declarar valores clínicos ni extracción exitosa.

- [x] **T25 — Completar el catálogo verificable del conjunto.**
  Dependencias: T04, T18, T20, T21, T22, T23, T24.
  Resultado observable: el catálogo relaciona cada caso y familia con archivo y
  referencia mediante rutas relativas, versiones, origen, transformaciones,
  parámetros, herramientas, fuente y SHA-256 correspondientes a los bytes finales.

- [x] **T26 — Revisar visualmente los casos LAB-01 a LAB-08.**
  Dependencias: T25.
  Resultado observable: cada PDF final, todas sus páginas y las imágenes finales
  se contrastan con las referencias; quedan registradas correspondencia,
  legibilidad, revisor, versión, hashes y capturas localizables, tras corregir
  cualquier discrepancia y revisar de nuevo lo afectado.

- [x] **T27 — Revisar visualmente los casos LAB-09 a LAB-12.**
  Dependencias: T25.
  Resultado observable: las salidas finales y sus referencias confirman las
  condiciones negativas y el conflicto de fecha previsto; se registran revisor,
  versión, hashes y capturas, conservando la leyenda ficticia y las filas
  legibles de LAB-12. Un cambio posterior invalida la revisión afectada.

## 5. Guía y plantilla de evaluación futura

Fuentes: plan §2, etapa 4; spec §5–§6 y §8, CA-07–CA-09.

- [x] **T28 — Documentar el procedimiento de comparación por caso.**
  Dependencias: T25.
  Resultado observable: la guía permite emparejar filas y campos uno a uno
  mediante su procedencia, aplicar solo las normalizaciones aprobadas y tratar
  adicionales, duplicados, ausencias y ambigüedades sin aumentar aciertos.

- [x] **T29 — Documentar conteos, métricas y presentación de resultados.**
  Dependencias: T28.
  Resultado observable: la guía especifica precisión, recuperación, conteos y
  denominadores cero según la spec, con resultados por caso, formato y familia;
  distingue abstención correcta de omisión de un dato legible y conserva los
  formatos no soportados en el informe sin tratarlos como aciertos.

- [x] **T30 — Preparar la plantilla JSON de informe.**
  Dependencias: T25, T29.
  Resultado observable: la plantilla identifica conjunto y referencias y deja
  pendientes herramienta, versiones, configuración, entorno, tiempos, errores y
  resultados futuros, sin ejecuciones fingidas ni umbrales nuevos de aceptación.

## 6. Verificador y comprobaciones de los artefactos

Fuentes: plan §2, etapas 1–3 y 5; spec §5–§8.

- [x] **T31 — Implementar la verificación de coherencia e identidad.**
  Dependencias: T25, T26, T27.
  Resultado observable: un verificador local comprueba catálogo, esquema de
  referencias, hashes, relaciones y cobertura; detecta entradas faltantes,
  repetidas o de otra versión y una revisión visual invalidada por cambios en
  archivo o referencia, sin ejecutar un motor ni calificar extracciones.

- [x] **T32 — Incorporar la comprobación estructural de archivos.**
  Dependencias: T18, T31.
  Resultado observable: el verificador reutiliza el inspector de FEAT-009 en
  un proceso separado con sus límites y comprueba tamaño y cantidad; pypdf
  comprueba páginas, estructura y distinción entre PDF con texto y rasterizados,
  sin extraer datos de salud, acceder a storage ni crear registros.

- [x] **T33 — Comprobar instalación limpia y controles de las herramientas.**
  Dependencias: T02, T31, T32.
  Resultado observable: se comprueba la instalación desde el lockfile en un
  entorno limpio y Ruff termina correctamente sobre las herramientas; comandos,
  resultados, correcciones y límites quedan registrados.

- [x] **T34 — Verificar los doce artefactos y sus referencias finales.**
  Dependencias: T30, T33.
  Resultado observable: la ejecución del verificador confirma identidad,
  cobertura y validez del conjunto final, con referencias y registros visuales
  vigentes; la guía y la plantilla se contrastan con los criterios aplicables,
  registrando resultados reales y corrigiendo discrepancias antes de avanzar.

- [x] **T35 — Comprobar la reproducibilidad sin sobrescribir la referencia.**
  Dependencias: T18, T34.
  Resultado observable: dos generaciones temporales en el mismo entorno fijado
  producen archivos comparados byte a byte y contrastados con el catálogo; se
  registran entorno y resultado. Una diferencia se explica y corrige con la
  revisión afectada renovada, sin aceptar hashes nuevos automáticamente.

## 7. Documentación, revisión y entrega

Fuentes: plan §2, etapa 5; spec §3, §7 y §8, CA-09–CA-10.

- [x] **T36 — Documentar el uso real y consolidar la evidencia.**
  Dependencias: T35.
  Resultado observable: guía, README, índice documental, roadmap y changelog
  describen los artefactos disponibles y los comandos comprobados de generación
  y verificación; las tareas conservan evidencia por criterio, fallos tratados
  y límites. Se distingue preparación de evaluación de extracción integrada,
  sin atribuir resultados de un motor ni cambios en el producto.

- [x] **T37 — Completar la revisión técnica independiente de implementación.**
  Dependencias: T36.
  Resultado observable: `technical-reviewer` inspecciona herramientas, artefactos
  y evidencia; el informe y tratamiento quedan registrados, con correcciones
  verificadas y nueva revisión de hallazgos afectados cuando corresponda, sin
  hallazgos críticos o altos pendientes para la entrega.

- [x] **T38 — Entregar el conjunto para revisión final del usuario.**
  Dependencias: T37.
  Resultado observable: el usuario recibe acceso a los archivos, catálogo,
  referencias, guía, plantilla y evidencia de los criterios, con resultados y
  limitaciones explícitos; la entrega no se registra por sí sola como cierre.

- [x] **T39 — Registrar la revisión final y el cierre cuando se aprueben.**
  Dependencias: T38.
  Resultado observable: la aprobación final real del usuario queda registrada
  con fecha y estado documental actualizado. Sin esa aprobación la tarea y el
  cierre permanecen pendientes; la implementación disponible no la sustituye.
  Aprobación final del usuario registrada el 2026-11-08 en la sección 15.

## 8. Cobertura de criterios de aceptación

La tabla relaciona resultados futuros con los criterios de la spec. No acredita
ejecución ni sustituye la evidencia que se registrará al implementar.

| Criterio | Tareas que producen o verifican su resultado |
|---|---|
| CA-01 | T03–T18, T26–T27, T32–T35. |
| CA-02 | T04, T25, T31, T34–T35. |
| CA-03 | T19–T27, T31, T34. |
| CA-04 | T11–T12, T20–T24, T26–T27, T34. |
| CA-05 | T10, T12–T13, T17, T21–T23, T26–T27, T34. |
| CA-06 | T14–T16, T24, T27, T34. |
| CA-07 | T28–T29, T34. |
| CA-08 | T30, T34. |
| CA-09 | T01–T02, T18, T28–T32, T36–T38. |
| CA-10 | T33–T39 y revisión del SDD completo registrada en el plan. |

## 9. Estado de preparación

Desglose preparado con autorización del 2026-11-07 y pendiente de aprobación
humana. Ninguna tarea fue ejecutada al redactarlo. No se instalaron dependencias
ni se generaron archivos de evaluación, herramientas o cambios de producto.

Verificados siete documentos, formato, enlaces locales/anclas, secuencia,
dependencias y cobertura, sin incidencias. La revisión independiente del SDD
completo no identificó hallazgos demostrables, bloqueos ni decisiones adicionales
indispensables; informe y límites en el
[plan, sección 5](plan.md#5-revisión-técnica-del-diseño-sdd--2026-11-07).
La revisión técnica no aprueba este desglose ni autoriza implementarlo.

## 10. Aprobación de tareas e implementación — 2026-11-08

El usuario indica «feat010 aprobada, marcala e implementala». Se registra la
aprobación de las 39 tareas y la autorización para implementar y verificar el
alcance de spec y plan aprobados. La revisión técnica del SDD ya consta en el
plan, sección 5. Esta autorización no sustituye la revisión final ni cierra la
feature.

## 11. Implementación y evidencia — 2026-11-08

T01–T36 ejecutadas. Se entrega el [conjunto de evaluación](../../../docs/evaluation/laboratory/README.md),
con doce originales (ocho PDF, tres PNG y un JPEG), doce referencias y trece
capturas de todas las páginas finales. El catálogo fija versión `1.0.0`, hashes,
familias, origen, transformaciones, parámetros, herramientas, fuente y licencia.
Las herramientas están en `src/backend/tools/laboratory_evaluation/` y no importan
modelos ni inicializan Django. ReportLab 5.1.0 y charset-normalizer 3.5.2 quedan
resueltos en `uv.lock`, exclusivamente desde la dependencia de desarrollo;
Python 3.13.18, Pillow 13.0.0 y pypdf 7.0.0 permanecen sin cambios.

Controles ejecutados desde la raíz, todos terminados correctamente después de
las correcciones indicadas más abajo:

```sh
docker run --rm --network bridge --entrypoint uv -v /Users/nico/Desktop/MEDLINK/src/backend:/app medlink-backend-dev lock
docker build -t medlink-backend-dev src/backend
sh src/backend/tools/laboratory_evaluation/run.sh check
sh src/backend/tools/laboratory_evaluation/run.sh test
sh src/backend/tools/laboratory_evaluation/run.sh verify
sh src/backend/tools/laboratory_evaluation/run.sh generate /private/tmp/medlink-feat010-isolated-a
sh src/backend/tools/laboratory_evaluation/run.sh generate /private/tmp/medlink-feat010-isolated-b
sh src/backend/tools/laboratory_evaluation/run.sh verify /private/tmp/medlink-feat010-isolated-a
```

- Instalación limpia: la construcción creó `/opt/venv` nuevo y ejecutó
  `uv sync --locked`; 17 paquetes instalados, sin modificar otras versiones.
  La construcción usa red; las herramientas finales se ejecutan sin red.
- Ruff: `check --no-cache` y `format --check --no-cache` correctos, seis archivos
  Python. `sh -n` correcto para el lanzador.
- Las comprobaciones independientes usan `verification_checks.py`, fuera del
  patrón de colección de pytest del producto. 13 pruebas `unittest` correctas (repetición final: 6,359 s): conjunto final con inspección real,
  cambios de archivo/referencia/catálogo, versión incorrecta, casos faltantes o
  repetidos, filas duplicadas, procedencia errónea, valor inventado en ausencia,
  conflicto reducido, rutas fuera del conjunto, no sobrescritura, timeout con
  terminación/recolección y archivo inválido. Sin Django ni base de datos.
- Verificador: doce casos válidos, referencias, hashes, revisión visual y plantilla
  vigentes. Máximo original: 96 055 bytes; todos dentro de 10 MiB. Inspector de
  FEAT-009 en subprocesos secuenciales, 512 MiB y espera de 15 s. Estructura PDF
  comprobada en otro subproceso con igual límite: páginas previstas y operaciones
  de texto presentes salvo LAB-04, que contiene imagen y ninguna operación de
  texto. No se ejecuta OCR ni extracción de datos de salud.
- Reproducibilidad: dos generaciones con el lanzador final en directorios vacíos;
  comparación con Python de los bytes de los doce pares y del conjunto revisado,
  más SHA-256 contra catálogo: 12/12 idénticos. Linux ARM64, glibc 2.36,
  FreeType 2.14.3, JPEG 6.2 y zlib 1.2.13; imagen identificada en catálogo.
- Revisión visual del principal: trece páginas abiertas con `view_image` y
  contrastadas con las referencias. Los ocho PDF se renderizaron desde sus bytes
  finales con `pdftoppm -scale-to 1400 -png`; las cuatro imágenes finales se
  abrieron conservando sus píxeles. Correspondencia sin discrepancias; método,
  revisor, notas y hashes de las trece capturas en
  [registro visual](../../../docs/evaluation/laboratory/review/visual-review.json).
- La guía explica emparejamiento uno a uno, precisión/recuperación, denominadores
  cero, campos incorrectos sin doble descuento, variantes, abstención, negativos,
  conflicto y formatos no soportados. La plantilla conserva `not_run`, campos y
  agrupaciones futuras sin resultados simulados ni umbrales nuevos.

Fallos tratados: Ruff señaló inicialmente imports y líneas largas; corregidos y
controles repetidos. La primera verificación y una prueba detectaron que un
`ContentStream` válido podía evaluarse como falso por ser un diccionario vacío;
se corrigió la comprobación a `is not None`. Tras el arreglo pasan las 13 pruebas,
la comprobación estructural completa y Ruff. No cambió ningún original ni
referencia por esta corrección del inspector estructural.

| Criterio | Evidencia disponible |
|---|---|
| CA-01 | Doce originales inspeccionados y trece páginas revisadas; leyenda ficticia visible, sin datos reales; tamaño máximo 96 055 bytes. |
| CA-02 | Catálogo y definiciones; hashes verificados y dos generaciones idénticas al conjunto. |
| CA-03 | Doce referencias independientes de las entradas; revisión visual con hashes y capturas de cada página. |
| CA-04 | LAB-06 preserva seis resultados literales; LAB-07 preserva cuatro celdas ausentes; revisión de los JSON contra los originales. |
| CA-05 | LAB-05 mantiene cuatro filas en dos páginas, incluidas dos Glucosa; LAB-07 ausencias; LAB-08 emisión separada de muestra; LAB-12 conflicto sin selección. |
| CA-06 | Referencias con `no_content`, `unreadable` y `out_of_scope`, sin filas ni valores inventados. |
| CA-07 | Guía con reglas, fórmulas, categorías excluyentes y ejemplos declarados de cálculo; 31 filas y 124 valores esperados en referencias. |
| CA-08 | Plantilla vinculada al catálogo; herramienta, resultados, tiempos y errores nulos, por caso/formato/familia. |
| CA-09 | Cambios limitados a herramientas, dependencia dev y material/documentación; sin motor, endpoints, migraciones, datos, permisos o interfaz nuevos. |
| CA-10 | SDD revisado antes de autorización; controles reales arriba; revisión independiente en sección 12 y revisión final del usuario en sección 15. |

Límites: no se ejecutó ningún motor ni se midió calidad o tiempo de extracción.
No se promete identidad binaria en otros sistemas o versiones nativas; Windows
no se verificó. No se repitieron suites de producto ni navegador, porque no se
modificó código de aplicación. La validación estructural y los hashes no sustituyen
la revisión visual ni constituyen una certificación. Revisión final y cierre del
usuario pendientes; no se crean commits, publicación ni integración.

Comprobaciones finales tras separar `verification_checks.py` de la colección de
pytest y ajustar el cálculo de raíz: `run.sh check` correcto (seis archivos),
`run.sh test` correcto (13 pruebas, 6,359 s) y `run.sh verify
/private/tmp/medlink-feat010-isolated-b` correcto (doce casos). La prueba del
conjunto versionado también vuelve a inspeccionar todos sus originales.
Verificados ocho documentos UTF-8/LF, salto final y espacios, 203 enlaces/anclas,
secuencia de 39 tareas y conteos de las referencias. `git diff --check` correcto.
No se modificaron originales, referencias o capturas por estos ajustes.

## 12. Revisión técnica independiente — 2026-11-08

T37 completada. Delegación real al agente configurado `technical-reviewer`, con
contexto nuevo, sobre la implementación de esta rama frente a HEAD
`80838a2f9f82a62e95bfb1e9de5cb89ef333eb94`. Inspeccionó reglas, constitución,
SDD, herramientas completas, dependencia/lockfile, inspector, entorno,
artefactos y documentación de estado. Abrió las trece capturas y contrastó las
doce referencias. Comprobó por lectura JSON/SHA-256 de entradas, originales,
referencias, capturas y vínculos; confirmó 31 filas, 116 celdas presentes,
ocho fechas inequívocas y ocho celdas ausentes (124 valores esperados).

**Resultado: sin hallazgos demostrables ni bloqueos técnicos.** La única mejora
editorial opcional fue retirar un signo `+` junto a un enlace de la guía; corregida.
Solicitó confirmar controles después del ajuste final de raíz y renombre del
módulo de comprobaciones. Se le aportaron `check` correcto, 13 pruebas correctas
(6,359 s) y `verify` correcto sobre la segunda generación aislada. En la revisión
de seguimiento leyó el ajuste y su registro y confirmó: **sin hallazgos, bloqueos
ni solicitudes de evidencia pendientes**. No hubo riesgos aceptados por inferencia.

No ejecutó suites, builds, instalaciones, generación ni servicios; esos resultados
son evidencia del principal. Revisó las capturas versionadas, sin volver a
renderizar PDF. La restricción de lectura fue de comportamiento sobre el sandbox
heredado; no se acredita aislamiento independiente. No modificó archivos.
La revisión técnica no certifica ausencia de defectos ni aprueba el cierre.

## 13. Entrega para revisión final — 2026-11-08

T38 completada con acceso al [conjunto y guía](../../../docs/evaluation/laboratory/README.md),
[catálogo](../../../docs/evaluation/laboratory/catalog.json),
[plantilla sin ejecución](../../../docs/evaluation/laboratory/report-template.json)
y evidencia de las secciones 11–12. Las referencias, originales y capturas se
alcanzan desde la guía y el catálogo. Pasan los controles aplicables, con los
límites registrados; no se evalúa un motor ni se cambia el producto.

T39 permanece pendiente. La autorización del usuario del 2026-11-08 aprueba las
tareas y la implementación, sin sustituir la revisión final de esta entrega.
FEAT-010 permanece **en progreso, implementada y pendiente de cierre humano**.
No se hicieron commits, publicación, despliegue o integración.

Comprobación documental de entrega: ocho documentos y 206 enlaces/anclas
correctos; 38 tareas ejecutadas de 39, con únicamente T39 pendiente. Formato
UTF-8/LF y `git diff --check` correctos.

## 14. Autorización de commits y publicación — 2026-11-08

El usuario indica «vamos a hacer los commit correspondientes a github». Se
registra autorización para crear los commits de FEAT-010 y publicar la rama
`codex/FEAT-010-evaluacion-extraccion` en `origin` (GitHub). Se separan herramientas
y conjunto de evaluación de la documentación SDD y su evidencia, con Conventional
Commits. Esta autorización no sustituye la revisión final, no completa T39 ni
habilita integrar en `main` o desplegar.

Antes de los commits se comprobaron el estado Git, el alcance de los archivos,
`git diff --check`, los ocho documentos con 206 enlaces/anclas y las identidades
SHA-256 de entradas, doce originales/referencias y trece capturas. Todo correcto.
No se repitieron suites por esta operación de versionado; los controles y la
revisión técnica de implementación se conservan en las secciones 11–12.

La comprobación del índice detectó que Git clasificaba el PDF rasterizado LAB-04
como texto y señalaba espacios propios de su estructura. Se declaró `*.pdf binary`
en `.gitattributes` para preservar sus bytes entre plataformas y tratar sus diffs
como binarios; no se reescribió ningún PDF. Se repite la comprobación del índice
antes de confirmar los commits.

Commit de herramientas y artefactos creado: `703eecc`
(`feat(evaluation): preparar conjunto ficticio de laboratorio`). Confirmados los
doce originales del índice idénticos al catálogo. El segundo commit reúne SDD,
aprobaciones, documentación de estado y evidencia. La publicación se realiza en
la rama autorizada; el resultado se verifica contra su referencia remota.

## 15. Revisión final y cierre — 2026-11-08

El usuario indica «aprueba el cierre de feat10». Se registra la aprobación final
de la entrega y el cierre de FEAT-010. T39 queda completada: **39 tareas de 39**.
Los criterios de aceptación cuentan con la evidencia de la sección 11, la revisión
técnica independiente sin hallazgos ni evidencia pendiente de la sección 12 y
esta aprobación humana.

Se conservan el verificador correcto, las 13 pruebas de integridad, los controles
de formato y la reproducibilidad byte a byte de los doce originales. No se
ejecutó ningún motor ni se midieron calidad o tiempos de extracción; Windows y
la identidad binaria en otros entornos conservan los límites ya documentados.
No se repiten suites de aplicación por este cierre exclusivamente documental.

La implementación ya está integrada en `main` mediante PR #8, según el historial
Git local (`c5c5d2d`); esa integración no sustituía la aprobación final ahora
registrada. El cierre actualiza SDD, roadmap, README, índice y changelog. No
inicia otra feature ni ejecuta commits, publicación, integración o despliegue.

Comprobación documental del cierre: siete documentos UTF-8/LF, salto final y
ausencia de espacios finales correctos; 181 enlaces/anclas locales válidos y
secuencia T01–T39 completada sin tareas pendientes. `git diff --check` correcto.
