# FEAT-009 — Tareas de documentos personales

Estado del documento: Aprobado; implementación verificada y cierre aprobado.
Fecha de preparación: 2026-11-07.
Base: [spec.md](spec.md) y [plan.md](plan.md), aprobados por el usuario el 2026-11-07.
Aprobación de las tareas: Usuario, 2026-11-07.
Revisión final y cierre: Aprobados por el usuario, 2026-11-07.

## 1. Lectura y dependencias

Las 52 tareas siguientes derivan exclusivamente de spec y plan. Sus resultados
y evidencia de implementación se registran en la sección 13; los checkboxes
distinguen ejecución verificada de la revisión final del usuario. El orden respeta dependencias: una tarea
requiere las indicadas y sus dependencias transitivas.

Las fuentes de cada bloque se indican mediante secciones de los dos documentos.
El desglose no añade reglas de producto, herramientas, contratos ni valores de
configuración. Conserva los límites confirmados y las garantías del plan sin
fijar nuevos valores de vencimiento, capacidad o paginación. Si su concreción
requiere una decisión no cubierta por las fuentes, se consultará antes de avanzar
con el trabajo afectado, sin incorporarla por inferencia.

## 2. Dependencias, persistencia y recursos de prueba

Fuentes: plan §1 y §2, etapa 1; spec §4, §6–§7 y §13.

- [x] **T01 — Incorporar las dependencias aprobadas del backend.**
  Resultado observable: Pillow 13.0.0 y pypdf 7.0.0 quedan declaradas mediante
  uv y resueltas en el lockfile, con instalación comprobada en Compose; el resto
  de versiones fijadas se conserva y el frontend no añade dependencias.
  Dependencias: ninguna.

- [x] **T02 — Incorporar el registro de documento en `apps.documents`.**
  Resultado observable: el módulo registrado conserva titular, identidad de
  contenido, metadatos publicados y referencia privada al original, separando
  registro reservado de documento guardado; no incorpora datos de salud.
  Dependencias: ninguna.

- [x] **T03 — Incorporar los intentos técnicos de carga.**
  Resultado observable: cada intento se relaciona con su documento y conserva
  reserva, token, vencimiento, estado, clave privada y metadatos propuestos,
  diferenciándolos de los metadatos publicados y de la extracción futura.
  Dependencias: T02.

- [x] **T04 — Incorporar migraciones y restricciones de integridad.**
  Resultado observable: migraciones aditivas crean documentos e intentos en
  PostgreSQL con unicidad por titular y SHA-256 y relaciones que protegen los
  documentos frente a borrados en cascada, sin transformar datos existentes.
  Dependencias: T02, T03.

- [x] **T05 — Configurar el storage privado de documentos.**
  Resultado observable: archivos y temporales usan ubicaciones separadas bajo el
  almacenamiento privado existente, claves internas por intento y escritura sin
  sobrescritura; ninguna ruta pública sirve los originales.
  Dependencias: T03.

- [x] **T06 — Preparar archivos ficticios y recursos aislados de prueba.**
  Resultado observable: las pruebas disponen de casos válidos, inválidos,
  repetidos y de límite de PDF/JPEG/PNG y de cuentas ficticias, con base y
  storage aislados de desarrollo; los archivos no contienen información médica
  real.
  Dependencias: T01, T04, T05.

## 3. Recepción y validación acotadas

Fuentes: plan §2, etapa 2; spec §4–§5 y §13.

- [x] **T07 — Validar los metadatos de carga en backend.**
  Resultado observable: serializers comprueban título, categoría y fecha según
  la spec, mantienen ausencias y separan fecha documental de técnica; el cliente
  no puede asignar titularidad ni valores técnicos calculados por el servidor.
  Dependencias: T02.

- [x] **T08 — Limitar el archivo durante la recepción multipart.**
  Resultado observable: el manejador de carga contabiliza bytes y cantidad de
  archivos mientras recibe, admite un archivo no vacío de hasta 10 MiB inclusive
  y detiene excesos sin depender del umbral de memoria de Django.
  Dependencias: T05.

- [x] **T09 — Calcular tamaño e identidad del contenido recibido.**
  Resultado observable: backend obtiene tamaño y SHA-256 del archivo completo
  mediante lectura acotada, preservando los bytes para validación y guardado;
  nombre y metadatos no participan en la igualdad de contenido.
  Dependencias: T08.

- [x] **T10 — Implementar la inspección de imágenes.**
  Resultado observable: Pillow comprueba formato JPEG/PNG, estructura y
  decodificación, aplica el límite de 40 000 000 píxeles y rechaza contenidos
  inválidos o truncados sin reparar ni reexportar el original.
  Dependencias: T01, T05.

- [x] **T11 — Implementar la inspección de PDF.**
  Resultado observable: pypdf en modo estricto comprueba estructura, páginas y
  flujos alcanzables, rechaza cifrado/protección y aplica el límite de 300
  páginas; no extrae texto ni reescribe el documento recibido.
  Dependencias: T01, T05.

- [x] **T12 — Ejecutar la inspección en un proceso separado y acotado.**
  Resultado observable: el proceso aplica 512 MiB de memoria y el padre impone
  15 segundos, termina y recoge al hijo cuando corresponde y acota su salida;
  errores y límites producen un resultado controlado fuera de una transacción.
  Dependencias: T10, T11.

- [x] **T13 — Acotar concurrencia y cerrar recursos de validación.**
  Resultado observable: la concurrencia de validadores está limitada por
  instancia sin espera indefinida; cada salida recoge el proceso y retira sus
  temporales, las interrupciones dejan residuos detectables y las bibliotecas no
  exponen datos del archivo en salidas o logs.
  Dependencias: T08, T09, T12.

## 4. Guardado, repetición y recuperación

Fuentes: plan §2, etapas 1 y 3; spec §5–§7.

- [x] **T14 — Reservar documento e intento de forma transaccional.**
  Resultado observable: transacciones cortas, unicidad y bloqueo de filas
  coordinan una reserva vigente por contenido y titular, con token y
  vencimiento; las solicitudes concurrentes no crean dos documentos confirmados.
  Dependencias: T04, T07, T09, T12, T13.

- [x] **T15 — Guardar y comprobar el original privado.**
  Resultado observable: la clave prevista queda registrada antes de escribir, el
  archivo se guarda fuera de la transacción y se conserva la clave realmente
  devuelta; una relectura comprueba tamaño y digest antes de publicarlo.
  Dependencias: T05, T14.

- [x] **T16 — Publicar únicamente un guardado íntegro y vigente.**
  Resultado observable: otra transacción publica documento, original y metadatos
  solo tras comprobar la vigencia del intento; un token vencido o sustituido no
  puede publicar ni sobrescribir el original de otro intento.
  Dependencias: T15.

- [x] **T17 — Reutilizar documentos repetidos sin modificarlos.**
  Resultado observable: un candidato por titular y digest se comprueba también
  por tamaño y bytes antes de reutilizarlo; se conservan sus metadatos iniciales
  y una discrepancia produce error de integridad, sin asociación incorrecta.
  Dependencias: T09, T16.

- [x] **T18 — Resolver fallos y reenvíos sin éxito aparente.**
  Resultado observable: reserva vigente, carga fallida, guardado confirmado y
  resultado incierto se mantienen distintos; errores no publican originales
  incompletos y un reenvío explícito respeta la reserva y la repetición
  aprobadas.
  Dependencias: T14, T15, T16, T17.

- [x] **T19 — Incorporar diagnóstico de inconsistencias bajo demanda.**
  Resultado observable: el comando técnico, por defecto sin cambios, informa
  intentos vencidos, originales inaccesibles, temporales huérfanos y claves no
  referenciadas mediante identificadores técnicos, sin contenido personal.
  Dependencias: T03, T05, T13, T18.

- [x] **T20 — Incorporar la reconciliación explícita de intentos vencidos.**
  Resultado observable: la modalidad explícita completa el registro de un
  original íntegro ya validado o libera una reserva incompleta, usando controles
  de integridad y vigencia; no actúa sobre intentos vigentes ni borra archivos.
  Dependencias: T18, T19.

## 5. API privada y contratos aprobados

Fuentes: plan §2, etapa 4; spec §3–§7.

- [x] **T21 — Exponer la carga de documentos.**
  Resultado observable: POST a `/api/documents/` coordina validación y guardado
  para la cuenta autenticada con CSRF, devuelve creación o reutilización según
  corresponda y no acepta una titularidad enviada por el cliente.
  Dependencias: T07, T08, T12, T13, T17, T18.

- [x] **T22 — Exponer el listado propio paginado.**
  Resultado observable: GET a `/api/documents/` devuelve únicamente documentos
  guardados del titular, con orden estable por fecha de carga e identificador,
  acceso a todos los resultados y ausencia explícita cuando no tiene documentos.
  Dependencias: T04, T16.

- [x] **T23 — Exponer el detalle privado.**
  Resultado observable: GET a `/api/documents/{id}/` devuelve solo los metadatos
  aprobados del documento propio; recurso ajeno e inexistente reciben la misma
  respuesta y no se exponen claves de storage ni identidades de contenido.
  Dependencias: T22.

- [x] **T24 — Exponer la descarga protegida del original.**
  Resultado observable: GET a `/api/documents/{id}/download/` comprueba sesión,
  titularidad y disponibilidad antes de entregar el archivo adjunto mediante
  `FileResponse`, con nombre seguro, tipo, tamaño, `no-store` y `nosniff`.
  Dependencias: T05, T23.

- [x] **T25 — Aplicar respuestas y errores coherentes en la API.**
  Resultado observable: creación 201, reutilización 200, reserva en curso 409,
  validación 400, tamaño excedido 413 y fallo de infraestructura 503 mantienen
  el formato existente y mensajes depurados; respuestas privadas llevan
  `no-store` y ninguna consulta GET provoca escrituras.
  Dependencias: T21, T22, T23, T24.

## 6. Pruebas backend de reglas e integridad

Fuentes: plan §2, etapa 6; spec CA-02–CA-10, CA-12 y límites de §13.

- [x] **T26 — Probar metadatos y sus límites.**
  Resultado observable: casos válidos e inválidos comprueban título, categoría,
  fecha opcional y campos técnicos no asignables, incluida solicitud directa que
  evita el formulario; un rechazo no crea un documento confirmado.
  Dependencias: T06, T07, T21, T25.

- [x] **T27 — Probar formatos válidos e inválidos por contenido.**
  Resultado observable: casos de cada formato permitido y archivos falseados,
  inválidos, truncados o PDF protegidos ejercitan la inspección completa,
  incluidos errores diferidos al recorrer páginas, flujos o imágenes.
  Dependencias: T06, T10, T11, T21, T25.

- [x] **T28 — Probar los límites efectivos de recepción y validación.**
  Resultado observable: pruebas en el entorno Linux comprueban tamaño inclusivo,
  archivo vacío o múltiple, píxeles, páginas, tiempo, memoria, salida y
  saturación; los fallos no dejan hijos activos ni documentos confirmados o
  temporales abandonados por las salidas controladas.
  Dependencias: T06, T08, T12, T13, T25.

- [x] **T29 — Probar las fronteras entre archivo y PostgreSQL.**
  Resultado observable: fallos al escribir, releer o publicar el original y
  cortes entre esas operaciones no generan éxito aparente ni sustituyen
  documentos confirmados; la pérdida de respuesta conserva el resultado real.
  Dependencias: T06, T15, T16, T18, T24, T25.

- [x] **T30 — Probar repetición y envíos concurrentes.**
  Resultado observable: conexiones independientes con solapamiento comprueban un
  solo guardado por titular y contenido, conservación de los primeros metadatos,
  comparación de bytes y copias privadas independientes entre cuentas; mismo
  nombre con otros bytes no se trata como repetición.
  Dependencias: T06, T17, T21, T25.

- [x] **T31 — Probar sesión, CSRF y autorización por operación.**
  Resultado observable: cuentas ficticias y mecanismos reales de autenticación y
  CSRF comprueban carga, listado, detalle y descarga; solicitudes anónimas,
  titular manipulado, identificadores ajenos y capacidades de personal no
  entregan datos ni producen cambios no autorizados.
  Dependencias: T06, T21, T22, T23, T24, T25.

- [x] **T32 — Probar interrupciones, vencimiento y reconciliación concurrente.**
  Resultado observable: una interrupción deja una inconsistencia detectable;
  diagnóstico no modifica datos y reconciliación/reenvío con solapamiento no
  permiten publicar a un intento antiguo, tocar uno vigente o duplicar el
  guardado. Los originales confirmados permanecen íntegros.
  Dependencias: T06, T20, T21, T25.

- [x] **T33 — Probar consultas sin efectos y ausencia de filtraciones.**
  Resultado observable: listado, detalle, errores y diagnóstico no escriben
  datos indebidamente ni muestran claves privadas, digest, trazas o metadatos de
  otra cuenta; logs y salidas no contienen datos personales y las respuestas
  privadas cumplen la política de caché.
  Dependencias: T06, T13, T19, T20, T25.

- [x] **T34 — Probar bytes y recuperación de la descarga.**
  Resultado observable: la descarga de cada formato coincide byte a byte con el
  original y tiene cabeceras seguras; una indisponibilidad produce error
  recuperable y conserva metadatos, permitiendo descargar al recuperar el
  storage.
  Dependencias: T06, T24, T25.

## 7. Cliente, coordinación y pantallas

Fuentes: plan §2, etapa 5; spec §3, §5–§8.

- [x] **T35 — Incorporar el cliente API de documentos.**
  Resultado observable: `features/documents/` consume metadatos y carga mediante
  `FormData` sin fijar boundary, interpreta estados y errores aprobados y
  comparte solo la interpretación necesaria, conservando consumidores JSON.
  Dependencias: T21, T22, T23, T24, T25.

- [x] **T36 — Incorporar la transferencia de descargas en el cliente.**
  Resultado observable: `fetch` autenticado distingue archivo y error, comprueba
  estado y tamaño y crea el Blob únicamente para un contexto vigente; la URL
  temporal se libera al terminar o desmontar la vista.
  Dependencias: T24, T35.

- [x] **T37 — Coordinar documentos con sesión, escrituras y navegación.**
  Resultado observable: carga usa `useAccess.privateWrite` para CSRF y bloqueo;
  lecturas, selección y resultados pertenecen a cuenta, ubicación e intento.
  Revalidación o abandono invalidan la vista, y un resultado incierto se
  recupera consultando el listado antes de un eventual reenvío explícito.
  Dependencias: T35, T36.

- [x] **T38 — Construir el listado de documentos.**
  Resultado observable: la pantalla presenta los campos y orden aprobados,
  recorre la paginación, distingue carga, vacío y error y permite acceder a
  carga, detalle e inicio, sin mostrar reservas como documentos guardados.
  Dependencias: T22, T37.

- [x] **T39 — Construir el formulario de carga.**
  Resultado observable: archivo y metadatos tienen etiquetas, ayuda y errores de
  la spec, guardado explícito y bloqueo pendiente; creación, repetición e
  incertidumbre presentan sus resultados sin reenvíos automáticos.
  Dependencias: T07, T21, T37.

- [x] **T40 — Construir el detalle y su acción de descarga.**
  Resultado observable: se presentan metadatos aprobados, fecha ausente sin
  inferencias y descarga explícita; recurso no disponible y fallo del original
  ofrecen una salida o reintento comprensible sin retirar el registro guardado.
  Dependencias: T23, T36, T37.

- [x] **T41 — Integrar rutas, accesos y presentación adaptable.**
  Resultado observable: `App` registra las tres rutas aprobadas; menú y tarjeta
  Documentos enlazan al listado con «Ver documentos», sin contador nuevo. Las
  pantallas reutilizan la referencia visual, permiten teclado y mantienen
  títulos, foco, acciones y contenido largo utilizables.
  Dependencias: T38, T39, T40.

## 8. Pruebas frontend y regresiones

Fuentes: plan §2, etapas 5–6; spec CA-01, CA-04, CA-06, CA-08, CA-11–CA-12.

- [x] **T42 — Probar pantallas y contratos de transferencia.**
  Resultado observable: Vitest/Testing Library comprueba formulario, listado,
  detalle y sus estados, cuerpo multipart, errores de API, descarga íntegra o
  fallida y liberación de URL temporal; consumidores JSON conservan su contrato.
  Dependencias: T35, T36, T38, T39, T40, T41.

- [x] **T43 — Probar vigencia de contexto y resultado incierto.**
  Resultado observable: pruebas controladas de revalidación, cuenta distinta,
  abandono y respuestas tardías no restauran documentos, archivos o avisos en
  otra vista; doble envío, fallo CSRF y respuesta perdida no repiten escrituras
  automáticamente y la recuperación consulta el estado real.
  Dependencias: T37, T41.

- [x] **T44 — Probar navegación y conservación del alcance existente.**
  Resultado observable: enlaces directos, recarga e historial mantienen sesión y
  destino, sin exigir perfil completo ni persistir datos privados en URL o
  almacenamiento web. Acceso, perfil y dashboard conservan su funcionamiento;
  solo se habilita Documentos y no cambian antecedentes ni capacidades futuras.
  Dependencias: T41, T42, T43.

## 9. Verificación integrada, documentación y entrega

Fuentes: plan §2, etapa 6; spec CA-01–CA-13.

- [x] **T45 — Ejecutar los controles backend aplicables.**
  Resultado observable: controles, migraciones y suite backend se ejecutan con
  los comandos del README y recursos aislados; quedan registrados resultados,
  fallos, correcciones y limitaciones, sin migraciones destructivas.
  Dependencias: T26, T27, T28, T29, T30, T31, T32, T33, T34.

- [x] **T46 — Ejecutar los controles frontend aplicables.**
  Resultado observable: lint, formato, tipos, pruebas y build del README tienen
  resultados registrados; los controles reflejan el recorrido documental y las
  regresiones existentes, sin acreditar comprobaciones no ejecutadas.
  Dependencias: T42, T43, T44.

- [x] **T47 — Comprobar el recorrido real en desarrollo y preview.**
  Resultado observable: cuentas y archivos ficticios recorren carga, repetición,
  listado, detalle, descarga, errores y navegación con API real; teclado,
  estados y contenido largo se revisan a 360 y 1280 px. Capturas y resultados
  distinguen API real, fallos controlados y límites de compatibilidad de la
  spec.
  Dependencias: T45, T46.

- [x] **T48 — Comprobar persistencia y recuperación operativa.**
  Resultado observable: recrear servicios conservando volúmenes mantiene
  originales y registros; caída/recuperación del storage y ejecución bajo
  demanda de diagnóstico/reconciliación demuestran errores veraces y
  recuperación sin borrar archivos, actuar sobre intentos vigentes o sustituir
  confirmados.
  Dependencias: T45, T47.

- [x] **T49 — Comprobar el entorno desde copia limpia.**
  Resultado observable: instalación con lockfiles, migraciones y recorrido
  documental se repiten desde una copia limpia con datos ficticios aislados; las
  dependencias nuevas funcionan con las versiones fijadas y se registran
  comandos, integridad de lockfiles y límites reales de la comprobación.
  Dependencias: T45, T46, T47, T48.

- [x] **T50 — Actualizar funcionamiento y evidencia documental.**
  Resultado observable: documentación del módulo, navegación, README, roadmap y
  changelog explican el resultado real y los comandos comprobados de
  recuperación; estas tareas relacionan cada criterio con pruebas, resultados y
  limitaciones, incluido el tratamiento operativo de residuos detectados.
  Dependencias: T47, T48, T49.

- [x] **T51 — Obtener revisión técnica independiente de implementación.**
  Resultado observable: el revisor recibe código, pruebas y evidencia y devuelve
  un informe registrado; se tratan los hallazgos dentro del alcance aprobado, se
  repiten los controles y revisiones afectados y se escalan decisiones o riesgos
  al usuario antes de avanzar con el trabajo afectado.
  Dependencias: T45, T46, T49, T50.

- [x] **T52 — Entregar el resultado para revisión final del usuario.**
  Resultado observable: se entrega un recorrido comprobable, documentación y
  evidencia por criterio, con pendientes y límites explícitos e informe técnico
  tratado. La entrega no registra cierre, integración o despliegue por
  inferencia; la aceptación final del usuario queda documentada cuando ocurra.
  Dependencias: T51.

## 10. Cobertura de criterios de aceptación

La tabla traza trabajo previsto; no acredita resultados ni sustituye la evidencia
que se registrará al ejecutar las tareas autorizadas.

| Criterio de la spec | Tareas principales |
|---|---|
| CA-01 — Acceso y navegación | T37–T41, T43–T44, T47. |
| CA-02 — Carga y original íntegro | T06–T12, T15–T16, T21, T24, T26–T27, T34, T47. |
| CA-03 — Rechazos y límites backend | T07–T13, T26–T28, T45. |
| CA-04 — Listado y metadatos | T22–T23, T38, T40, T42, T47. |
| CA-05 — Aislamiento y descarga privada | T14, T17, T21–T25, T31, T34, T43, T47. |
| CA-06 — CSRF, sesión y protección | T13, T25, T31, T33, T37, T43–T44, T47. |
| CA-07 — Fallos e inconsistencias | T14–T20, T29, T32, T48. |
| CA-08 — Incertidumbre y no reenvío | T18, T21, T25, T37, T39, T43, T47–T48. |
| CA-09 — Repetición y concurrencia | T14, T16–T18, T20, T30, T32, T47. |
| CA-10 — Persistencia y recuperación | T15, T24, T29, T34, T48–T49. |
| CA-11 — Presentación y accesibilidad | T38–T44, T47. |
| CA-12 — Alcance y conservación | T02–T03, T05, T16, T33, T41, T44, T47. |
| CA-13 — Evidencia, revisión y entrega | T45–T52. |

## 11. Estado de preparación

El usuario aprobó el plan y solicitó este desglose el 2026-11-07. Se preparan
52 tareas pendientes exclusivamente desde las dos fuentes aprobadas, sin
decisiones nuevas ni ejecución de código. Este documento queda en borrador
para revisión humana; su creación no aprueba tareas ni autoriza implementar.

La revisión técnica independiente del SDD completo, con spec, plan y tareas,
quedó registrada en el [plan, sección 6](plan.md#6-revisión-del-diseño-sdd-completo--2026-11-07):
sin hallazgos demostrables, bloqueos ni decisiones adicionales necesarias.
Se comprobaron formato, referencias, numeración, resultados, dependencias y
cobertura documental, sin pruebas de aplicación. La revisión no aprueba las
tareas ni autoriza implementar.

## 12. Aprobación de tareas e implementación — 2026-11-07

El usuario aprueba FEAT-009 y solicita marcarla e implementarla. Esta aprobación
habilita las 52 tareas; la revisión técnica previa consta en el plan, sección 6.
Se conserva la distinción entre implementación, entrega y cierre final.

## 13. Evidencia de implementación — 2026-11-07

Implementado dentro de la rama `codex/FEAT-009-documentos-personales`, conservando
los cambios documentales que ya estaban pendientes. No se realizaron commits,
publicación, integración ni despliegue. La aprobación del inicio es la sección 12;
la revisión final y el cierre posteriores se registran en la sección 16.

### Resultado y concreciones operativas

`apps.documents` incluye modelos/migración aditiva, recepción multipart privada,
inspección en hijo Linux, reservas, publicación, consultas, descarga y comando.
`features/documents` incorpora cliente y tres pantallas; App registra las rutas
y el dashboard habilita menú/tarjeta. El cliente JSON conserva su contrato.
El funcionamiento se explica en [el módulo](../../../docs/modules/documents.md)
y [la guía operativa](../../../docs/development/documents.md).

Las concreciones locales del plan son página de 20 resultados, dos validadores
simultáneos por instancia mediante locks no bloqueantes de filesystem y reservas
de 300 segundos. El plazo deja margen frente a los 15 segundos de inspección y
la E/S de un archivo de hasta 10 MiB; una expiración nunca concede publicación a
un token antiguo. No añaden servicios, librerías o reglas de producto. El hijo
limita memoria con RLIMIT_AS a 512 MiB y stdout/stderr con DEVNULL. Temporales y
originales usan subdirectorios privados separados, con nombres internos y sin
sobrescritura. Los residuos tras una interrupción se detectan y conservan para
tratamiento explícito; el comando no los borra.

### Controles ejecutados

| Control real | Resultado |
|---|---|
| `docker compose run --rm backend uv add 'Pillow==13.0.0' 'pypdf==7.0.0'`, build backend y `uv sync --locked` | Ambas versiones resueltas e instaladas; 18 paquetes resueltos, 15 instalados. Otras versiones directas conservadas. |
| `python manage.py makemigrations documents`, migración revisada y `migrate --noinput` | Migración inicial aditiva aplicada correctamente. Relaciones PROTECT y unicidad por titular/digest. |
| `makemigrations --check --dry-run`, `migrate --check` | Sin cambios ni migraciones pendientes. |
| Compose test: `ruff check .`, `ruff format --check .`, `python manage.py check --database default`, `pytest -q` | Todos correctos: **163 pruebas backend**, incluidas **49 documentales**; 67 archivos Python con formato correcto. PostgreSQL y storage de prueba aislados. |
| Compose frontend: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` | Todos correctos: **109 pruebas**, incluidas **18 documentales**. 128 módulos en build. Sin dependencias frontend nuevas. |
| `python manage.py check_documents` en desarrollo | Sin incidencias; sin modalidad de escritura. |
| `check_documents` y `check_documents --reconcile` en la base aislada ya migrada de la copia limpia | Correctos, sin incidencias. Casos de recuperación efectiva y fallos verificados por tests que invocan el comando. |

Los primeros controles detectaron formato/imports de archivos nuevos y migración;
se corrigieron y se repitieron. Los tests detectaron la traducción de Http404 y
la limpieza de un handler sin temporal cuando falla su creación: corregidos,
con casos de regresión. La simulación jsdom de FileList/FormData requirió un
adaptador en las pruebas; el multipart de navegador se comprobó con API real.
Una invocación de reconciliación sobre la base principal vacía del servicio de
pruebas falló por tablas ausentes: pytest migra `test_medlink_tests`, no esa base.
Se repitió correctamente sobre la base aislada migrada de la copia limpia y se
documentó esta diferencia. No queda un control fallido sin tratar.

### Pruebas e integridad

Los tests generan exclusivamente archivos ficticios con Pillow/pypdf y usan
storage temporal por caso. Prueban formatos válidos, falseados/truncados,
protección PDF, errores diferidos de flujos, 10 MiB inclusivos y exceso, archivos
vacíos/múltiples, límites de píxeles y páginas y metadatos manipulados. El límite
de tiempo se ejercita con un hijo real bloqueado y plazo de prueba reducido;
se comprueba terminación y recogida. Memoria se ejerce dentro de `main` con un
parser de prueba que solicita 600 MiB después de aplicar RLIMIT_AS; se verifica
el rechazo de 512 MiB en el padre. Salidas ruidosas van a DEVNULL y saturar los
dos slots devuelve error recuperable sin dejar temporales en salidas controladas.
Estas inyecciones de fallos no son mediciones de rendimiento de archivos reales.

La suite prueba escritura, relectura y publicación fallidas, clave devuelta por
storage, resultado perdido, expiración y reserva sustituida, diagnóstico sin
cambios, originales corruptos/inaccesibles y recuperación. Dos conexiones reales
a PostgreSQL solapan envíos del mismo contenido; otros casos solapan dos
reconciliaciones y un reenvío con reconciliación, con barreras deterministas.
Se conserva un único guardado y los metadatos del intento recuperado/confirmado;
un intento antiguo no publica ni sustituye originales. La misma identidad de
contenido se contrasta por bytes y una cuenta distinta recibe su copia privada.
Sesión y CSRF se ejercitan mediante login real con comprobaciones habilitadas,
además de casos de autorización forzada para titularidad y capacidades de personal.

### Recorrido real, persistencia y copia limpia

Navegador integrado de macOS, API real y datos ficticios: carga/descarga de PNG,
JPEG y PDF con comparación byte a byte idéntica; repetición conservando metadatos,
inválido rechazado, vacío/listado/detalle, fecha ausente, navegación directa,
recarga y Atrás/Adelante. Desarrollo y preview se revisaron a 360/1280 px, con
teclado, acciones y contenido largo. Capturas y medidas en
[el índice de evidencia](../../../docs/evidence/FEAT-009/README.md).

Un proxy temporal de pruebas perdió la respuesta tras completar la carga real:
registró un solo POST confirmado, la interfaz informó incertidumbre y recuperó
el documento por listado sin reenviar. Otro fallo 503 controlado de descarga
conservó metadatos; al retirarlo, se recuperaron bytes idénticos. Se distingue
esa simulación de los tests con indisponibilidad/corrupción real del storage.

Se capturaron IDs, tamaños y SHA-256 de los tres originales ficticios iniciales;
`docker compose up -d --force-recreate --wait db` y
`docker compose up -d --force-recreate backend` conservaron volúmenes. La captura
posterior fue idéntica. No se eliminaron volúmenes ni documentos.

Se copió `src`, Compose y configuración ficticia a
`/private/tmp/medlink009-clean-1wqo9gsg`, excluyendo dependencias, builds, caches y
secretos; proyecto Compose separado `medlink009clean`. Se reconstruyeron ambas
imágenes, con capas cacheadas declaradas; después se reinstalaron explícitamente
los 15 paquetes backend (`uv sync --locked --reinstall`) y 248 paquetes frontend
(`pnpm install --frozen-lockfile --force`). No se acredita una descarga sin caché.
Se aplicaron todas las migraciones desde cero en la base aislada, pasaron las
47 pruebas documentales que existían al copiar y 109 frontend, tipos y build.
Los dos casos adicionales solicitados durante revisión pasan en el árbol de
trabajo; la suite final completa tiene 163 pruebas. `uv.lock` y `pnpm-lock.yaml`
permanecieron idénticos entre copia y proyecto después de reinstalar.

### Cobertura de criterios

| Criterio | Evidencia observada |
|---|---|
| CA-01 | App y tests de rutas/documentos, navegación directa, historial/recarga de detalle y acceso sin completar perfil en navegador. |
| CA-02 | Tests de formatos/metadata/tamaño inclusivo y bytes; tres cargas y descargas reales idénticas. |
| CA-03 | Tests de metadatos, estructura, truncados/cifrado, recepción, dimensiones, páginas y recursos; rechazo real de inválido. |
| CA-04 | Vacío/lista/detalle, paginación de 23 registros en backend y continuación frontend; «Sin fecha» en navegador. |
| CA-05 | Aislamiento por operación, personal sin excepción, manipulación, anonimato y CSRF real; originales sin ruta pública. |
| CA-06 | Login/CSRF reales en backend; revalidación, cambio de cuenta y respuestas tardías en frontend; no-store y ausencia de claves/metadatos ajenos. |
| CA-07 | Fallos en fronteras, expiración, comando invocado por tests, residuos detectables y guardados preservados. |
| CA-08 | Tests de doble envío/abandono/CSRF/incertidumbre; proxy real con un POST confirmado y recuperación por listado. |
| CA-09 | Repetición, conservación de metadata, comparación de bytes, cuentas independientes y conexiones concurrentes PostgreSQL; repetición real móvil. |
| CA-10 | Recreación con volúmenes conservados y captura idéntica; corrupción/indisponibilidad y restauración de originales en tests. |
| CA-11 | Capturas a ambos anchos, contenido largo, teclado y medidas sin overflow; estados y foco en tests y navegador. |
| CA-12 | Suite existente conservada, guardado no modifica salud; API/módulo sin edición, borrado, extracción o compartición. |
| CA-13 | SDD aprobado, controles, documentación/evidencia y revisión técnica; revisión final del usuario y cierre aprobados en la sección 16. |

La verificación está limitada al entorno disponible y a los casos documentados.
Windows, navegadores y teléfonos físicos siguen diferidos por el acuerdo vigente.
No se acredita producción, respaldos, sandbox de seguridad del parser ni
restauración real desde bfcache. No se enviaron archivos a servicios externos.

## 14. Revisión técnica independiente de implementación — 2026-11-07

Se seleccionó el agente configurado `technical-reviewer` con contexto nuevo y
encargo de inspección de SDD, implementación, pruebas y evidencia. Comparación
con HEAD `1466bc708054134ab0000a500a963afa203feb6f`, incluyendo íntegramente los
archivos nuevos sin rastrear. No editó archivos ni ejecutó controles.

El primer informe no identificó defectos demostrables ni bloqueos en código.
Solicitó completar evidencia operativa y aclaró que una prueba existente solapaba
dos reconciliaciones, pero ejecutaba después el reenvío. Se añadió el solapamiento
real de reenvío/reconciliación con conexiones y barrera, junto al caso de memoria
dentro del validador. Ambos fueron inspeccionados por el revisor y ejecutados:
49 documentales y luego 163 backend completas correctas. No hubo decisiones de
producto ni aceptación de riesgos pendientes.

Un complemento sobre T47–T50 inspeccionó las fuentes finales de funcionamiento,
operación, evidencia, índices y estado, y las capturas de incertidumbre,
recuperación y descarga fallida. Confirmó que la evidencia distingue inyección
de fallos de storage real, copia limpia del árbol final y entrega de cierre.
Las incertidumbres del informe inicial quedaron resueltas.

**Conclusión conjunta: sin hallazgos confirmados ni bloqueos técnicos en código,
pruebas y documentación revisados.** No se requieren correcciones adicionales.
Los resultados de ejecución fueron aportados por el principal; el revisor leyó
código/pruebas/capturas y no los volvió a ejecutar. La restricción de solo lectura
fue de comportamiento sobre el sandbox heredado, sin aislamiento independiente
acreditado. La revisión no garantiza ausencia de defectos ni aprueba o cierra
la feature.

## 15. Entrega para revisión final — 2026-11-07

Las 52 tareas autorizadas quedan ejecutadas y su evidencia registrada. Se entrega
carga, listado, detalle, descarga y recuperación bajo demanda con documentación,
controles y revisión técnica tratados. La aplicación local queda disponible en
`http://127.0.0.1:5175/documentos`, con documentos y cuenta ficticios de prueba.

Al entregar quedó pendiente la revisión final del usuario, aprobada después en
la sección 16. No se publicaron ni integraron ramas.
La compatibilidad diferida conserva su estado y no se presenta como comprobada.

## 16. Revisión final y cierre — 2026-11-07

El usuario indica «revison completada, da por cerrada». Se registra su aprobación
de la revisión final y se cierra FEAT-009 — Documentos personales. Las 52 tareas
están completadas, con evidencia de los criterios de aceptación en la sección 13
y revisión técnica independiente sin hallazgos pendientes en la sección 14.

Se conservan los resultados de 163 pruebas backend y 109 frontend, los controles
y los límites documentados. Windows y la matriz real de navegadores/teléfonos
continúan diferidos según el acuerdo vigente. Este cierre es documental: no
modifica código ni repite suites, y no autoriza commits, publicación, integración
o despliegue. No se inicia otra feature.

## 17. Autorización de commits y publicación — 2026-11-07

El usuario solicita «haz los commit correspondientes agithub». Autoriza crear
los commits de FEAT-009 con Conventional Commits y publicarlos en la rama
`codex/FEAT-009-documentos-personales` del remoto GitHub configurado. Se agrupan
backend, frontend y documentación/evidencia en tres commits coherentes. Esta
autorización posterior no cambia el cierre aprobado ni habilita integrar en
`main` o desplegar.

## 18. Corrección del selector nativo — 2026-11-10

El usuario informa que no puede subir el documento y confirma que el bloqueo
ocurre al seleccionar el archivo. Los logs técnicos muestran revalidaciones de
sesión sin POST de carga. Se identifica el desmontaje del formulario al volver
el foco desde el selector: se perdían archivo y metadatos antes del envío.

Corrección dentro del recorrido aprobado de carga: borrador temporal por cuenta
y ubicación junto a `useAccess`, conservado solo durante la devolución del
selector. No se evita la comprobación de sesión ni se muestra el formulario
mientras está pendiente. Se recibe la selección del input original, incluso
si ya está fuera del DOM, y se restaura únicamente tras comprobar la misma
cuenta. Una cuenta distinta, fallo/salida de sesión, navegación, ocultación o
abandono elimina la selección y los listeners pendientes. No hay almacenamiento
web, persistencia nueva, reenvíos ni cambios de API/backend.

Prueba real en Chromium con LAB-01.pdf, cuenta y base ficticias separadas:
abrir selector, devolver foco antes de entregar archivo, recuperar selección y
metadatos, y completar el guardado HTTP. Captura en evidencia de FEAT-012:
`docs/evidence/FEAT-012/upload-picker-fixed.png`. Se añaden siete regresiones de
selección tras revalidación, cambio de cuenta, visitante, error, navegación,
pagehide y cancelación. Controles y revisión independiente se registrarán al
completar la verificación. Se conserva el cierre histórico de FEAT-009.

Resultado de controles: **131 pruebas frontend correctas** (25 documentales),
ESLint, Prettier, tipos estrictos y build correctos. El primer pase posterior al
ajuste detectó una llamada redundante a cleanup sobre un valor ya nulo; corregida
antes de ejecutar la suite final. No se repitieron pruebas backend: no hubo
cambios de sus fuentes ni contratos. Verificador real reproducible en
`tools/laboratory_processor/verify_upload_picker.cjs`, con Playwright temporal
ya autorizado. Revisión técnica independiente focalizada solicitada.

Revisión independiente focalizada por `technical-reviewer`: **sin defectos
confirmados ni bloqueos técnicos**. Inspeccionó hook, integración, formulario,
pruebas, fuentes SDD, documentación, verificador y captura; no ejecutó suites o
operaciones con efectos. Confirmó preservación de retirada visual, pertenencia
de cuenta/ubicación, limpieza de listeners y ausencia de persistencia web/reenvíos.
Su límite explícito: el verificador usa Chromium y filechooser de Playwright con
foco inyectado antes de entregar el archivo; acredita ese orden y la carga HTTP,
sin cubrir todos los diálogos nativos de sistemas/navegadores. Se conserva la
compatibilidad diferida. Se incorporó su sugerencia documental de aclarar la
excepción transitoria en plan §2.5. No aprueba ni cierra features nuevas.

## 19. Selección de un archivo por arrastre — 2026-12-03

El usuario pidió que el recuadro de «Cargar documento» admita arrastrar y
soltar. El recuadro indica dónde soltar y muestra el nombre seleccionado. La
operación comparte el borrador del selector. Si se sueltan varios archivos,
se vacía la selección y se pide elegir uno. El envío sigue requiriendo título,
categoría y la acción «Guardar documento» (CA-02, CA-08 y CA-11).

- Docker frontend con pnpm 12.15.0: ESLint, Prettier, TypeScript y compilación
  correctos. Pasaron 450 pruebas, incluidas 28 de Documentos. Vite avisó del
  tamaño del paquete JavaScript. El intento inicial fuera de Docker carecía
  de la versión de React Router requerida por el proyecto.
- Chromium 158 con eventos de arrastre simulados y API interceptada: resaltado
  al entrar y salir, rechazo de varios archivos, selector por teclado, revisión
  a 360 y 1280 px, y un único POST multipart con archivo y metadatos al guardar.
  La prueba ejercitó el frontend con datos ficticios. Quedó fuera el arrastre
  físico entre aplicaciones y el guardado en backend.
- Revisión independiente de `technical-reviewer`, 2026-12-03. Detectó un
  resumen de validación obsoleto tras sustituir un archivo rechazado (R-01,
  baja). Se corrigió al reemplazar el único archivo marcado y se verificó
  con una regresión y en Chromium. El revisor confirmó la resolución y mantuvo
  como límite de evidencia el orden de foco y arrastre desde Finder.

## 20. Recuperación del archivo al volver el foco — 2026-12-03

El usuario informó que soltaba un documento y el recuadro no reaccionaba.
En Chromium 158 con `LAB-01.pdf`, la recuperación de foco antes o después de
soltar reproducía la pérdida del archivo y los metadatos. La comprobación de
sesión retiraba el formulario y solo el selector nativo podía recuperar su
selección en curso.

El arrastre comparte la recuperación del borrador para la misma cuenta y
ubicación. Durante la comprobación solo se admite un archivo soltado en el área
que ocupaba el recuadro. Al terminar, se retiran los listeners temporales. La
comprobación de sesión y la confirmación explícita del guardado siguen vigentes
(CA-06, CA-08 y CA-11).

- El protocolo de entrada de Chromium entregó `LAB-01.pdf` con foco inducido
  antes y después de soltar. Se comprobó la recuperación de archivo, título y
  categoría, el descarte ante otra cuenta y la ausencia de selección al soltar
  fuera. Antes de guardar no hubo escrituras. Tras guardar, el formulario
  contenía los bytes exactos del PDF y emitió un único POST multipart con CSRF a
  una API interceptada. La prueba usó el frontend local y no incluyó un gesto
  físico desde Finder ni escritura en el backend.
- En la verificación final con Docker pasaron ESLint, Prettier, TypeScript,
  455 pruebas del frontend (33 de Documentos) y la compilación. Vite informó
  el aviso de tamaño del paquete.
- La revisión independiente detectó que la captura podía seguir activa si el
  arrastre salía de la ventana durante la comprobación (R-02, baja). Se añadió
  la limpieza ante un evento `dragleave` sin destino y una regresión para que
  una entrega posterior en el área anterior no seleccione el archivo. Chromium
  confirmó esa secuencia con el evento de salida inyectado y la entrega por CDP.
  `technical-reviewer` confirmó la corrección para salidas que emiten ese evento.
  Las cancelaciones sin `dragleave` quedan fuera de la evidencia.
