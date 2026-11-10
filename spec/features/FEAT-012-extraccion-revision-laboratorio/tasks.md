# FEAT-012 — Tareas de extracción y revisión de laboratorio

Estado del documento: Aprobado; implementación verificada y revisión final aprobada.
Fecha de preparación: 2026-11-09.
Fuentes exclusivas del desglose: [spec.md](spec.md) y [plan.md](plan.md), ambos
aprobados por el usuario el 2026-11-09.
Aprobación de las tareas: Usuario, 2026-11-09.
Revisión final y cierre de la feature: Usuario, 2026-11-10.

## 1. Lectura y condiciones de ejecución

Las tareas se ejecutan con evidencia registrada en la sección 13. Cada una
identifica dependencias y un resultado observable; el orden respeta esas dependencias sin exigir ejecutar
en serie tareas independientes. Las fuentes de cada bloque y la matriz final
permiten contrastar el desglose con los documentos aprobados.

No se seleccionan nuevas herramientas, formatos, presupuestos ni comportamientos.
Los nombres, límites, responsabilidades y mecanismos técnicos proceden del plan;
las reglas de producto y sus doce criterios proceden de la spec. Si durante la
ejecución aparece una decisión necesaria no resuelta en esas fuentes, se detiene
el trabajo afectado para consultarla, sin decidirla desde esta lista.

La implementación fue aprobada el 2026-11-09, tras revisión independiente
del SDD completo sin hallazgos. Las tareas de verificación describen controles futuros, no
resultados ya obtenidos. Solo se usan datos ficticios y entornos aislados. La
revisión técnica de código precede a la revisión final del usuario; completar
código o pruebas no cierra la feature.

## 2. Servicio extractor y entorno aislado

Fuentes: plan §1 y §2 etapa 1; spec §4, §5, §9 y §15.

- [x] **T01 — Preparar la imagen de producto con los artefactos fijados.**
  Dependencias: ninguna.
  Resultado observable: `tools/laboratory_processor/` construye con las versiones,
  lockfile, configuración, modelos, diccionario y hashes del plan; incorpora
  selectivamente lectura, estructuración y contrato evaluados, con sus licencias,
  sin comparador, referencias, Tesseract ni cambios a la evidencia de FEAT-011.

- [x] **T02 — Implementar el contrato IPC versionado y acotado.**
  Dependencias: T01.
  Resultado observable: emisor y receptor validan versión, intento, digest,
  longitudes de entrada y longitudes de resultado/artefactos; rechazan mensajes
  incompletos o inválidos sin interpretar rutas o comandos del emisor.

- [x] **T03 — Incorporar los controles de procesamiento en el adaptador.**
  Dependencias: T01, T02.
  Resultado observable: la lectura directa y RapidOCR mantienen las reglas
  evaluadas; se controla geometría antes de rasterizar a 300 dpi y se aplican
  40 megapíxeles por página, 512 MiB temporales y 64 MiB de salidas, sin recortar
  páginas/filas ni publicar una salida parcial al exceder los límites.

- [x] **T04 — Supervisar un proceso nuevo y su plazo por intento.**
  Dependencias: T02, T03.
  Resultado observable: el supervisor de biblioteca estándar admite un trabajo
  sin cola, verifica su entrada y mide los 30 segundos desde antes de iniciar
  Python/motores; recoge la ejecución y diferencia éxito, tiempo agotado y fallo,
  con intercambio completo acotado a 60 segundos.

- [x] **T05 — Implementar retirada y disponibilidad del servicio.**
  Dependencias: T04.
  Resultado observable: tras éxito o fallo el supervisor responde cuando procede
  y termina; el siguiente arranque recrea el socket con permisos restringidos
  y no reutiliza trabajo/temporales ni repite una entrada. La disponibilidad
  respeta las condiciones de reinicio de Docker y la respuesta incompleta falla.

- [x] **T06 — Incorporar el extractor y su volumen IPC a Compose.**
  Dependencias: T01, T05.
  Resultado observable: el servicio tiene red deshabilitada, raíz de solo lectura,
  usuario sin privilegios, capacidades retiradas, `no-new-privileges`, 128 procesos,
  2 CPU/4 GiB sin swap adicional y los temporales aprobados. Solo comparte el
  socket con backend; no monta almacén, secretos, repositorio ni socket Docker.

- [x] **T07 — Comprobar construcción limpia y recursos disponibles.**
  Dependencias: T02, T03, T06.
  Resultado observable: una construcción limpia deja identidad de imagen,
  código/configuración/modelos y versiones efectivas; una comprobación local
  acredita su disponibilidad sin descargas durante el intento y registra recursos
  y montajes efectivos, sin atribuir todavía calidad a la integración.

## 3. Persistencia, artefactos y reserva de ejecución

Fuentes: plan §1 y §2 etapas 2–3; spec §5–§9.

- [x] **T08 — Modelar estado documental e intentos de procesamiento.**
  Dependencias: ninguna.
  Resultado observable: `apps.processing` representa estado por documento e
  intentos relacionados con token, vencimiento, configuración, fechas y resultado,
  mediante relaciones protegidas; el estado del original permanece separado.

- [x] **T09 — Modelar el cupo y las restricciones de ejecución activa.**
  Dependencias: T08.
  Resultado observable: restricciones persistentes y el cupo global del único
  servicio impiden más de un intento activo por documento y más de una extracción
  simultánea; se conserva la relación entre reserva e intento vigente.

- [x] **T10 — Modelar la propuesta del motor y el borrador versionado.**
  Dependencias: T08.
  Resultado observable: propuesta y borradores quedan ligados a su intento;
  JSONB tiene esquema versionado y validación explícita, mientras fuentes,
  estados, versiones y fechas se mantienen en relaciones/columnas. Corregir
  el borrador no modifica la propuesta ni la salida original.

- [x] **T11 — Modelar el resultado confirmado en salud personal.**
  Dependencias: T08, T10.
  Resultado observable: `apps.health` conserva un registro de laboratorio por
  documento con contenido revisado, procedencia, intervenciones, actor e instante;
  unicidad y relaciones protegidas respaldan su conservación, separado del perfil.

- [x] **T12 — Incorporar las migraciones de los nuevos modelos.**
  Dependencias: T09, T10, T11.
  Resultado observable: las migraciones crean los modelos y restricciones del
  plan sobre PostgreSQL sin sustituir ni eliminar datos existentes; se aplican
  en una base aislada y mantienen disponibles documentos y perfiles previos.

- [x] **T13 — Persistir artefactos privados con manifiesto de integridad.**
  Dependencias: T08, T12.
  Resultado observable: salidas crudas y estructuradas se guardan bajo claves
  internas inmutables del espacio privado `processing`, con tamaños/hashes;
  una escritura incompleta queda diagnosticable y no anuncia publicación ni
  sobrescribe artefactos anteriores.

- [x] **T14 — Validar resultados y su procedencia antes de publicarlos.**
  Dependencias: T02, T10, T13.
  Resultado observable: se comprueban esquema, límites, pertenencia de páginas,
  regiones y filas, y bytes persistidos; una salida inválida no se repara con
  referencias esperadas ni se convierte en borrador revisable.

- [x] **T15 — Reservar cupo e intento con versión y operación.**
  Dependencias: T09, T10, T11, T12.
  Resultado observable: una transacción corta, con orden de bloqueos único,
  reserva cupo/intento por 120 segundos y controla UUID de operación y versión;
  ocupación, documento confirmado o contexto obsoleto no encolan trabajo ni
  duplican la reserva. No quedan transacciones abiertas durante extracción o E/S.

- [x] **T16 — Conectar el original autorizado con el adaptador IPC.**
  Dependencias: T02, T07, T15.
  Resultado observable: el servicio reutiliza documentos para obtener una copia
  íntegra del original propio guardado y envía solo esa entrada al socket local;
  original reservado, inaccesible o alterado no produce extracción, y pérdida
  de conexión/plazo de intercambio se comunica sin éxito ficticio.

## 4. Publicación, sustitución y recuperación

Fuentes: plan §2 etapas 2–4; spec §4, §6 y §8–§9.

- [x] **T17 — Publicar el resultado bajo el token vigente.**
  Dependencias: T13, T14, T15, T16.
  Resultado observable: tras persistir y verificar, una transacción corta publica
  el resultado solo con reserva/token todavía vigentes; distingue borrador
  revisable, sin contenido, ilegible y fuera de alcance. Negativos no crean
  confirmados vacíos ni sustituyen un borrador anterior válido.

- [x] **T18 — Coordinar la sustitución explícita de borradores.**
  Dependencias: T17.
  Resultado observable: reemplazar exige confirmación del titular y conserva
  el borrador anterior consultable; sus escrituras reciben conflicto durante
  el intento. Solo un reemplazo revisable válido cambia el vigente, sin trasladar
  correcciones automáticamente ni perderlas ante fallo o negativo.

- [x] **T19 — Finalizar fallos sin aceptar resultados tardíos.**
  Dependencias: T17, T18.
  Resultado observable: tiempo agotado, infraestructura, salida inválida e
  interrupción quedan diferenciados; el intento falla conservando original y
  borrador anterior. Un token vencido o intento antiguo no publica sobre uno
  posterior, reactiva descartados ni modifica confirmados.

- [x] **T20 — Reconciliar reservas vencidas por consulta o inicio.**
  Dependencias: T09, T19.
  Resultado observable: se revalidan token/estado bajo bloqueo, se marcan
  abandonados como fallidos y se liberan cupos vencidos sin tocar reservas
  vigentes; la consulta no ejecuta ni relanza extracción.

- [x] **T21 — Incorporar diagnóstico y reconciliación técnica explícita.**
  Dependencias: T13, T20.
  Resultado observable: el diagnóstico distingue artefactos incompletos, fuente
  inaccesible y almacenamiento indisponible; su modalidad explícita reconcilia
  vencidos con las mismas garantías, sin borrar originales/antecedentes ni
  imprimir contenido médico.

- [x] **T22 — Exponer el estado y la proyección revisable del documento.**
  Dependencias: T17, T19, T20.
  Resultado observable: la lectura bajo `/api/documents/{id}/processing/`
  permite recuperar estado de intento, borrador o confirmado y disponibilidad
  de la fuente, preservando la distinción entre ellos y sin devolver salida cruda
  como parte de la consulta corriente.

- [x] **T23 — Exponer el comando de inicio manual.**
  Dependencias: T16, T18, T19, T22.
  Resultado observable: el comando ejecuta durante la solicitud y permite consultar
  el resultado persistido; acepta documentos propios de cualquier categoría y
  anteriores a la feature, con los controles de reserva y reemplazo aprobados.
  Cargar, repetir bytes o consultar no inicia este comando.

## 5. Revisión y confirmación en backend

Fuentes: plan §2 etapas 2–4; spec §5–§9.

- [x] **T24 — Guardar las correcciones de un borrador vigente.**
  Dependencias: T10, T14, T17, T18.
  Resultado observable: el servicio valida y guarda textos corregidos, ausencias,
  exclusiones y filas manuales con página/ubicación; distingue intervención
  del titular y regiones del motor. Rechaza analito/resultado vacíos en filas
  incluidas y conserva candidatos de fecha sin alterar metadatos documentales.

- [x] **T25 — Descartar un borrador sin eliminar su fuente.**
  Dependencias: T24.
  Resultado observable: el descarte explícito conserva intento, salida original
  y documento; solo cambia el borrador vigente y permite un nuevo intento manual
  sin reactivar automáticamente lo descartado ni afectar confirmados.

- [x] **T26 — Confirmar revisión y crear el registro de salud atómicamente.**
  Dependencias: T11, T16, T24, T25.
  Resultado observable: se verifica la fuente fuera de transacción y se revalidan
  versión/estado/relaciones bajo bloqueo; una transacción crea el registro
  inmutable y cierra la revisión con al menos una fila válida. Fecha ausente o
  conflicto explícito sin resolver no fuerzan un valor ni cambian el documento.

- [x] **T27 — Completar los comandos de revisión con control de repetición.**
  Dependencias: T23, T24, T25, T26.
  Resultado observable: guardado, descarte y confirmación validan versión y UUID
  de operación, con conflictos recuperables; repetir una operación o ejecutarla
  desde pestañas concurrentes no duplica confirmados ni incorpora borradores
  obsoletos. No hay comandos que editen, descarten o reprocesen confirmados.

- [x] **T28 — Aplicar permisos y protección HTTP a todo el recurso.**
  Dependencias: T22, T27.
  Resultado observable: lecturas y escrituras comprueban sesión, titularidad y
  pertenencia documento/intento/borrador/filas; exigen CSRF donde corresponde,
  rechazan campos manipulados y usan errores tipados y `no-store`. Recursos
  ajenos se tratan como inexistentes, sin privilegios derivados del personal.

## 6. Interfaz de extracción y revisión

Fuentes: plan §1 y §2 etapa 5; spec §3–§10.

- [x] **T29 — Incorporar tipos y cliente del recurso de procesamiento.**
  Dependencias: T28.
  Resultado observable: la feature frontend `processing` representa respuestas
  y comandos de la API con TypeScript estricto y reutiliza errores HTTP y
  `privateWrite`, sin introducir dependencias ni reenvíos de escrituras.

- [x] **T30 — Mostrar acción y estado en el detalle documental.**
  Dependencias: T29.
  Resultado observable: un documento propio guardado de cualquier categoría
  ofrece el inicio manual y muestra estado y espera sin porcentaje inventado;
  distingue guardado, procesamiento y confirmado, y enlaza revisión/consulta.

- [x] **T31 — Incorporar la ruta privada de revisión.**
  Dependencias: T29, T30.
  Resultado observable: `/documentos/:documentId/revision` consulta el recurso
  propio mediante la navegación y comprobación de sesión existentes; enlace
  directo, recarga y Atrás/Adelante conservan el documento correcto.

- [x] **T32 — Presentar propuesta, procedencia y acceso al original.**
  Dependencias: T31.
  Resultado observable: la revisión muestra filas, ausencias, candidatos de fecha,
  página/ubicación y distinción de valores extraídos/corregidos; permite descargar
  el original por el mecanismo protegido existente y comunica su indisponibilidad.

- [x] **T33 — Incorporar la edición de datos revisables.**
  Dependencias: T32.
  Resultado observable: el titular puede corregir textos, declarar ausencias,
  excluir filas espurias y añadir omitidas con procedencia; gestiona fecha ausente
  o conflictiva según la spec, sin presentar correcciones como extracción del
  motor ni habilitar informes manuales desde negativos.

- [x] **T34 — Guardar, reanudar y advertir cambios locales pendientes.**
  Dependencias: T33.
  Resultado observable: guardar comunica persistencia solo tras confirmación
  backend; recarga/nuevo ingreso recupera lo guardado, salir con cambios locales
  avisa y un conflicto de versión requiere recuperar el vigente sin sobrescribir.

- [x] **T35 — Incorporar el descarte explícito en la revisión.**
  Dependencias: T34.
  Resultado observable: el titular descarta desde la revisión, ve su estado
  persistido y conserva el acceso al documento y la posibilidad de iniciar otro
  intento; un confirmado no ofrece esta operación.

- [x] **T36 — Incorporar confirmación y consulta de lo confirmado.**
  Dependencias: T34, T35.
  Resultado observable: «Confirmar datos» presenta el conjunto a guardar y el
  alcance de la revisión; errores por campo mantienen pendiente el borrador.
  El resultado confirmado se consulta desde su documento sin edición/reproceso,
  con autoría, instante y procedencia, aun si la fuente deja de estar accesible.

- [x] **T37 — Incorporar reintento y advertencia de reemplazo.**
  Dependencias: T30, T34.
  Resultado observable: fallos se reintentan manualmente y reemplazar un borrador
  requiere confirmación que advierta sobre las correcciones; el anterior sigue
  consultable durante el intento y se conserva ante fallo/negativo. La interfaz
  comunica ocupación y restricciones de escritura sin duplicar trabajo.

- [x] **T38 — Recuperar el resultado de escrituras inciertas.**
  Dependencias: T35, T36, T37.
  Resultado observable: ante respuesta perdida al iniciar, guardar, descartar
  o confirmar, la pantalla informa incertidumbre y consulta el estado persistido
  antes de permitir repetir, sin reenviar escrituras automáticamente.

- [x] **T39 — Retirar datos y respuestas al cambiar el contexto de sesión.**
  Dependencias: T31, T38.
  Resultado observable: lecturas y formularios se identifican por cuenta,
  documento y ubicación; sesión incierta, salida o cambio de contexto abortan
  o descartan respuestas tardías. No se persisten datos clínicos en URL,
  historial del navegador ni almacenamiento web.

## 7. Verificaciones automatizadas y escenarios de fallo

Fuentes: plan §2 etapas 1–6; spec §8–§10 y §15. Son verificaciones futuras.

- [x] **T40 — Verificar aislamiento y permisos mediante la API real.**
  Dependencias: T28.
  Resultado observable: pruebas pytest/PostgreSQL acreditan acceso propio,
  denegación sin sesión/entre cuentas/personal, CSRF, relaciones manipuladas,
  campos prohibidos, ausencia de información de recursos ajenos y respuestas
  privadas sin salida cruda ni contenido clínico en logs.

- [x] **T41 — Verificar reservas y versiones bajo concurrencia real.**
  Dependencias: T15, T17, T18, T19, T27.
  Resultado observable: solicitudes concurrentes al mismo documento y a documentos
  diferentes respetan el único cupo y la unicidad del intento activo; versiones
  obsoletas y respuestas tardías no publican ni sobrescriben estados posteriores.

- [x] **T42 — Verificar fallos entre artefactos y base de datos.**
  Dependencias: T13, T17, T20.
  Resultado observable: interrupciones de escritura, bytes/hashes inválidos,
  publicación fallida y storage indisponible no anuncian éxito ni eliminan
  originales/borradores; los residuos quedan identificables para diagnóstico.

- [x] **T43 — Verificar límites y fallos del recorrido extractor.**
  Dependencias: T03, T04, T05, T16, T19.
  Resultado observable: entradas/salidas incompletas o inválidas, exceso de
  geometría/tamaño/temporal/memoria, vencimiento de los plazos y pérdida de IPC
  producen fallos identificados sin salida parcial revisable ni reintento
  automático. Los escenarios controlados se distinguen de resultados del motor.

- [x] **T44 — Verificar correcciones, procedencia y descarte.**
  Dependencias: T24, T25.
  Resultado observable: pruebas cubren textos literales, signos/ceros/ausencias,
  filas añadidas/excluidas y sus ubicaciones, filas reales repetidas, campos
  inválidos, fecha ausente/conflictiva y descarte, sin modificar la propuesta
  del motor ni permitir un informe manual desde un negativo.

- [x] **T45 — Verificar confirmación atómica e inmutabilidad.**
  Dependencias: T26, T27, T40.
  Resultado observable: confirmaciones repetidas/concurrentes y fallos de
  transacción dejan como máximo un confirmado coherente; borradores obsoletos
  no se incorporan. La API rechaza edición/descarte/reproceso de confirmados y
  conserva su consulta si posteriormente se pierde acceso al original.

- [x] **T46 — Verificar sustituciones y protección de antecedentes.**
  Dependencias: T18, T25, T26, T41.
  Resultado observable: reemplazo válido cambia solo el borrador vigente;
  error, negativo o interrupción conserva el anterior y sus correcciones.
  Operaciones durante la sustitución y resultados viejos no restauran descartados,
  sobrescriben revisiones posteriores ni modifican confirmados.

- [x] **T47 — Verificar recuperación de abandonados y diagnóstico.**
  Dependencias: T20, T21, T41, T42.
  Resultado observable: vencidos se resuelven por consulta, inicio y reconciliación
  explícita bajo token/estado vigentes; reservas activas permanecen intactas.
  Ninguna de esas operaciones ejecuta extracción ni borra originales/antecedentes.

- [x] **T48 — Verificar recuperación tras respuestas de escritura perdidas.**
  Dependencias: T27, T28, T40.
  Resultado observable: iniciar, guardar, descartar y confirmar con respuesta
  perdida permiten consultar lo efectivamente persistido; una repetición
  explícita respeta versión/operación y no duplica trabajo o confirmados.

- [x] **T49 — Verificar edición y acciones de revisión en frontend.**
  Dependencias: T34, T35, T36, T37.
  Resultado observable: Vitest/Testing Library cubren edición, procedencia,
  validación, guardado, reanudación, conflicto, descarte, confirmación, reemplazo
  y confirmado de solo consulta con respuestas representativas de la API.

- [x] **T50 — Verificar sesión, incertidumbre y respuestas tardías en frontend.**
  Dependencias: T38, T39.
  Resultado observable: pruebas provocan salida/cambio de cuenta o documento
  y respuesta perdida; datos tardíos no reaparecen en otro contexto, no se
  reenvían escrituras y no queda contenido clínico en almacenamiento web/URL.

- [x] **T51 — Verificar navegación, foco y cambios sin guardar.**
  Dependencias: T31, T32, T34, T39.
  Resultado observable: las pruebas de interfaz acreditan enlaces directos,
  recarga/Atrás/Adelante, aviso de edición local pendiente y avisos/foco accesibles,
  sin saltear la comprobación de sesión ni perder la selección documental.

## 8. Integración real y evidencia de entrega

Fuentes: plan §2 etapa 6 y §3–§4; spec §10 y sus doce criterios.

- [x] **T52 — Comprobar el ciclo real del servicio aislado.**
  Dependencias: T07, T16, T19, T21, T43.
  Resultado observable: evidencia del entorno real verifica red/credenciales/
  montajes y recursos efectivos, socket disponible tras reinicio, primeros
  intentos cortos y fallidos, retirada de descendientes y ausencia de residuos
  entre documentos; el reinicio no repite una extracción.

- [x] **T53 — Evaluar los doce casos a través de la integración.**
  Dependencias: T28, T40, T43, T45, T46, T47, T52.
  Resultado observable: los doce originales ficticios de FEAT-010 pasan por el
  nuevo recorrido real y sus salidas se comparan separadamente con las referencias
  vigentes; se registran resultados por caso, procedencia, negativos, conflicto,
  tiempos e identidades. No se modifican referencias/evidencia para mejorar
  resultados ni se atribuyen a esta ejecución las métricas previas de FEAT-011.

- [x] **T54 — Comprobar persistencia al recrear servicios.**
  Dependencias: T42, T45, T47, T53.
  Resultado observable: en entorno aislado y conservando volúmenes, originales,
  intentos finalizados, artefactos, borradores guardados y confirmados persisten;
  los abandonados se recuperan sin relanzarse y una fuente inaccesible se comunica
  sin perder el confirmado. Se contrasta integridad de los originales.

- [x] **T55 — Verificar el recorrido real en navegador.**
  Dependencias: T39, T49, T50, T51, T53.
  Resultado observable: con cuentas/archivos ficticios se recorren detalle,
  extracción, revisión, corrección y confirmado, incluidos estados de fallo,
  incertidumbre y conflicto, con teclado a 360/1280 px en el entorno disponible;
  se registra evidencia sin recortes, desbordamiento ni exposición privada.

- [x] **T56 — Ejecutar controles y regresiones pertinentes.**
  Dependencias: T40–T55.
  Resultado observable: se ejecutan los controles existentes aplicables del
  backend y frontend, tipos, análisis/formato y build, junto con regresiones de
  documentos, acceso y perfil. Se registran comandos reales, resultados, fallos
  y límites sin acreditar entornos o comprobaciones no ejecutados.

- [x] **T57 — Consolidar documentación y evidencia por criterio.**
  Dependencias: T54, T55, T56.
  Resultado observable: documentación de módulo/entorno y comandos reales
  permiten reproducir uso, verificación y diagnóstico; estas tareas registran
  evidencia para CA-01–CA-12. README, índice, roadmap y changelog reflejan el
  estado real, conservando como pendientes revisión técnica/final y cierre.

- [x] **T58 — Obtener revisión independiente del código y la evidencia.**
  Dependencias: T57.
  Resultado observable: un informe de `technical-reviewer` contrasta cambios,
  pruebas y resultados con el SDD aprobado, con hallazgos, cobertura y límites
  registrados en estas tareas antes de solicitar revisión final del usuario.

- [x] **T59 — Resolver y verificar los hallazgos afectados.**
  Dependencias: T58.
  Resultado observable: hallazgos críticos/altos quedan resueltos antes de avanzar;
  correcciones pertinentes se comprueban y vuelven a revisión en su alcance.
  El registro distingue hallazgos atendidos, decisiones pendientes del usuario
  y ausencia de correcciones necesarias si el informe no tiene hallazgos.

- [x] **T60 — Presentar la revisión final y registrar su resultado.**
  Dependencias: T59.
  Resultado observable: el usuario recibe cumplimiento por criterio, evidencia
  y limitaciones; solo tras su aprobación final se registra cierre en SDD,
  roadmap y documentación correspondiente. Sin aprobación la feature permanece
  pendiente de cierre, aunque implementación y controles estén disponibles.

## 9. Matriz de cobertura

La tabla vincula tareas de construcción y verificación con los criterios de la
spec; no reemplaza sus reglas ni acredita que se hayan cumplido.

| Criterio | Tareas relacionadas |
|---|---|
| CA-01 | T16, T22, T23, T29, T30, T31, T40, T48, T53, T55 |
| CA-02 | T01, T02, T03, T07, T13, T14, T17, T32, T44, T53 |
| CA-03 | T03, T04, T05, T06, T16, T19, T42, T43, T52 |
| CA-04 | T10, T14, T24, T29, T32, T33, T34, T44, T49, T55 |
| CA-05 | T24, T25, T26, T33, T35, T36, T44, T45, T49, T55 |
| CA-06 | T11, T12, T15, T26, T27, T36, T41, T45, T48, T54 |
| CA-07 | T08, T09, T15, T17, T18, T19, T27, T37, T41, T46, T52 |
| CA-08 | T13, T19, T20, T21, T22, T38, T42, T47, T48, T50, T54 |
| CA-09 | T16, T22, T23, T24, T25, T26, T27, T28, T40 |
| CA-10 | T01, T02, T05, T06, T21, T28, T39, T40, T50, T52 |
| CA-11 | T30, T31, T32, T33, T34, T35, T36, T37, T38, T39, T49, T50, T51, T55 |
| CA-12 | T07, T12, T40–T60 |

## 10. Registro de preparación — 2026-11-09

El usuario aprueba `plan.md` y solicita crear exclusivamente este desglose desde
spec y plan aprobados, sin nuevas decisiones ni implementación. Se preparan
sesenta tareas pendientes, ordenadas por dependencias y con resultados observables.
No se identificaron decisiones adicionales necesarias durante la preparación;
no se cambian las reglas ni los mecanismos de las fuentes aprobadas.

Crear este documento no aprueba las tareas ni inicia la implementación. La
revisión independiente del SDD completo y la aprobación humana correspondiente
se registrarán separadamente, sin convertir los controles futuros en ejecutados.

## 11. Revisión de diseño y comprobaciones de preparación — 2026-11-09

Revisión independiente del SDD completo finalizada: sin hallazgos, bloqueos ni
decisiones adicionales indispensables. El informe, alcance y limitaciones se
registran en el plan, sección 6. El revisor confirmó la derivación desde las dos
fuentes aprobadas, la granularidad, el orden y los resultados observables.

El principal comprobó siete documentos UTF-8/LF con salto final y sin espacios
finales, 206 enlaces/anclas locales, secuencia T01–T60 pendiente, resultados y
dependencias de cada tarea, 163 dependencias válidas sin ciclos y matriz de los
doce criterios con todas las tareas cubiertas. `git diff --check` correcto en
archivos versionados; la comprobación de formato incluye también los documentos
nuevos. La carpeta contiene solo spec, plan y tasks; no hay cambios de código
ni de configuración de ejecución.

No se ejecutaron pruebas de producto por tratarse de preparación documental.
Las sesenta tareas permanecen pendientes y en borrador para aprobación humana;
la revisión técnica no constituye aprobación de tareas ni inicio de implementación.

## 12. Aprobación e inicio de implementación — 2026-11-09

El usuario indica «feat012 aprobada, marcala e implementala». Se registra la
aprobación del SDD completo, incluidas las tareas, y la autorización para
implementar y verificar su alcance. La revisión independiente del diseño ya
está registrada sin hallazgos en el plan, sección 6. La autorización no
constituye revisión final ni cierre, ni autoriza publicación o integración.

## 13. Implementación y evidencia — 2026-11-09

Rama de trabajo `codex/FEAT-012-extraccion-revision-laboratorio`, base de revisión
`main`/HEAD `23a71ff`. Se conservaron los cambios documentales previos del usuario.
Se implementó el SDD aprobado, sin historial cronológico, cambios automáticos de
perfil/resumen, colaboración, proveedores externos ni edición de confirmados.
No se hicieron commits, publicación, despliegue o integración.

### Código y contratos

- `tools/laboratory_processor/`: copia selectiva de lectura/estructuración,
  contrato y lockfile evaluados; modelos y licencias verificados por SHA-256.
  Supervisor de biblioteca estándar, IPC versionado con tamaños/digests, plazos,
  proceso nuevo, retirada y reinicio. Backend sin dependencias OCR nuevas.
- `apps.processing`: estado/versión documental, intentos/token/vencimiento,
  singleton global, propuesta inmutable, borradores y operaciones UUID;
  transacciones cortas, publicación condicionada, artefactos privados y diagnóstico.
- `apps.health.LaboratoryRecord`: confirmado único por documento, contenido y
  fuente inmutables mediante API, actor/instante y confirmación atómica.
  Migraciones aditivas probadas sobre PostgreSQL separado, sin borrar datos.
- Frontend `processing`, detalle y `/documentos/:documentId/revision`: revisión,
  ausencias, correcciones/exclusiones/filas manuales, fecha, guardado explícito,
  descarte, confirmado, antecedentes, recuperación sin reenviar y retirada por sesión.
  El aviso nativo de historial se instala antes del router para conservar cambios
  al cancelar Atrás. Se añadieron regresiones de este comportamiento.

Contrato y operación están en [módulo](../../../docs/modules/processing.md) y
[guía](../../../docs/development/processing.md). La preparación no modifica
referencias, originales ni métricas de FEAT-010/011.

### Integración y entorno reales

Proyecto separado `medlink-feat012`, PostgreSQL/archivos/IPC propios y credenciales
ficticias; interfaz localhost 5176 y API 8001. Dos corridas de doce archivos por
HTTP real, sesión/CSRF, almacenamiento documental y socket Unix. **12/12 en cada
corrida**, diferenciando LAB-09 sin contenido, LAB-10 ilegible, LAB-11 fuera de
alcance y LAB-12 con conflicto y filas legibles. No se enviaron referencias al
extractor. La comparación automática por posición/página, texto literal, ausencias,
fecha calendario y candidatos conserva la salida original y valida las regiones.

Primera corrida: extracción entre 0,179 y 7,843 s. Corrida final: 0,182–6,385 s,
con identidad de imagen/código/modelos/configuración en los informes.
Se cargaron laboratorios como Informe y Otro y se conservaron sus categorías.
Cargar y consultar no crearon intentos. Originales y artefactos verificados con
sus tamaños/digests después de publicar y de recrear servicios.

Ensayos controlados con un trabajador ficticio reemplazado **solo** en el
contenedor de verificación: corte real a 30,012 s, exceso de tmpfs a 1,681 s,
salida de 64 MiB a 0,504 s y memoria a 13,839 s; sin artefactos revisables.
La presión de memoria produjo `engine_failed`, sin interpretarse como contenido.
El trabajador real quedó restaurado. Esos ensayos no acreditan calidad del motor.

Inspección efectiva: imagen fija, `network_mode: none`, raíz de solo lectura,
UID 65532, capacidades retiradas, `no-new-privileges`, 128 procesos, 2 CPU,
4 GiB sin swap adicional, tmpfs de 512 MiB, único montaje `/ipc`, sin secretos
ni almacén/referencias/socket Docker. Socket 0660 y temporal vacío tras recrear;
logs del extractor vacíos. El kernel expone interfaces virtuales adicionales
inactivas: el primer chequeo exigía exclusivamente `lo` y dio un falso rechazo;
se corrigió para comprobar interfaces activas, además de red none y montajes.

Preparados un borrador corregido, un confirmado, un descartado y un abandono.
`down` y `up` conservaron volúmenes y las instantáneas comparadas fueron iguales,
con originales y artefactos íntegros. El abandono vencido se resolvió por consulta
sin OCR; retirar/restaurar temporalmente un original ficticio confirmó que sus
datos aceptados siguen consultables con aviso de fuente inaccesible.

### Navegador y controles

Playwright 1.65.0 temporal, autorizado expresamente por el usuario al fallar el
navegador integrado (localhost inaccesible) y el acceso al navegador de escritorio.
Chromium 158.0.8127.18 local, 360 y 1280 px: sin desbordamiento, errores de página
ni contenido clínico en almacenamiento web. Recorrido real de detalle, revisión,
corrección guardada/recarga, teclado, enlaces, Atrás/Adelante, cancelación con
cambios locales, conflicto sin resolver/confirmación, descarte, negativo,
respuesta perdida recuperada por GET y reintento manual desde el detalle.

La primera comprobación encontró que cancelar Atrás podía perder la edición
porque el router recibía el evento antes del aviso; corregido el orden del
listener y añadida regresión. La repetición real conserva formulario y cambios.
El verificador también se ajustó para usar una corrección distinta al valor
ya persistido y un selector de candidato que no coincidiera con coordenadas.

Las pruebas frontend nuevas cubren edición, ausencias, filas manuales, guardado,
confirmado/solo consulta, descarte, incertidumbre, conflictos, sesión, respuestas
tardías, negativos, contratos y orden de navegación. Se corrigió una espera
asíncrona preexistente de perfil, y se adaptó el mock documental al nuevo recurso
para no provocar un falso error y cambio de foco en una regresión.

Los tests PostgreSQL cubren titularidad/personal/superusuario/sin sesión, CSRF
real, relaciones/campos manipulados, integridad de fuente y artefactos, negativos,
correcciones/ausencias/filas, fecha conflictiva/corregida, confirmación coherente,
rollback y concurrencia real, idempotencia, reemplazos, publicación fallida,
residuos diagnosticables y abandonos sin extracción. Una invocación solapada
compitió por la misma base temporal; se repitieron los controles en serie.
Las pruebas autónomas del extractor desactivan pytest-django; la primera
invocación sin desactivarlo falló en preparación por no encontrar `config`.

Comandos ejecutados (desde la raíz, con variantes de selección durante correcciones):

```sh
docker compose build laboratory
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q'
docker compose run --rm frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build'
docker compose --profile test run --rm -v "$PWD/tools/laboratory_processor:/processor" tests sh -c 'cd /processor && ruff check . && ruff format --check . && pytest -q -c /dev/null -p no:django tests'
docker compose -f tools/laboratory_processor/compose.verify.yaml exec backend python /verify/verify_integration.py final
docker compose -f tools/laboratory_processor/compose.verify.yaml exec backend python /verify/verify_persistence.py prepare
docker compose -f tools/laboratory_processor/compose.verify.yaml down
docker compose -f tools/laboratory_processor/compose.verify.yaml up -d --wait db laboratory backend frontend
docker compose -f tools/laboratory_processor/compose.verify.yaml exec backend python /verify/verify_persistence.py check
```

El overlay de fallos, inspección y script de navegador están documentados en la
guía. Resultados finales: **232 pruebas backend** (69 específicas de procesamiento),
**124 frontend** y **17 autónomas del extractor**, todas correctas. Ruff/análisis
formato, chequeo Django/PostgreSQL, ausencia de migraciones nuevas, lint, Prettier,
tipos estrictos y build pasaron. Se ejecutó la última suite PostgreSQL en serie.
Las corridas parciales/fallidas anteriores no se presentan como controles pasados.
Se rechazaron además nombres reservados de artefactos antes de escribir storage.
Diez documentos y 215 enlaces/anclas locales correctos; UTF-8/LF, sin espacios
finales y `git diff --check` correctos. La inicialización de IPC ordena crear el
extractor antes del backend para heredar los permisos de su directorio.
Las capturas e informes se conservan en [evidencia](../../../docs/evidence/FEAT-012/README.md).

### Cobertura observada por criterio

| Criterio | Evidencia ejecutada |
|---|---|
| CA-01 | Carga HTTP de Informe/Otro, consulta sin intentos; prueba de las cuatro categorías; acción manual real en detalle y cuenta sin perfil completo. |
| CA-02 | Dos corridas nuevas de doce casos, predicciones, identidades/manifiestos, ausencias/literales/duplicados y conflicto. |
| CA-03 | Fuente ausente/alterada, salida inválida, fallos parciales, corte real a 30 s y excesos de recursos; original conservado. |
| CA-04 | Correcciones/exclusiones/manuales y procedencia en PostgreSQL, recarga real, contraste con original y validaciones. |
| CA-05 | Descarte y confirmación explícitos, al menos una fila, fecha ausente/conflictiva/corregida; negativos sin informe manual. |
| CA-06 | Transacción/rollback, dos confirmaciones concurrentes, repetición de operación, unicidad e inmutabilidad por API. |
| CA-07 | Cupo real concurrente, reemplazo válido/negativo/fallido, bloqueo de escritura durante reemplazo y token/versión antiguos rechazados. |
| CA-08 | Respuestas perdidas, repetición idempotente, abandono por consulta/diagnóstico y recreación con hashes y confirmado sin fuente. |
| CA-09 | Matriz propia/ajena/personal/superusuario/sin sesión, CSRF real, pertenencia y campos prohibidos; no-store y sin crudo en proyección. |
| CA-10 | Imagen/red/montajes/credenciales, logs vacíos, proyección acotada y privacidad de sesión/contexto; almacenamiento web vacío. |
| CA-11 | Chromium local 360/1280, capturas, teclado, directo/recarga/Atrás/Adelante, avisos, negativos y confirmado. |
| CA-12 | Pruebas y evidencias anteriores, revisión SDD registrada; revisión de implementación y aprobación final todavía pendientes. |

Windows y la matriz de navegadores/teléfonos físicos siguen diferidos. El conjunto
conocido no demuestra generalización a cualquier laboratorio ni validación clínica.
La interfaz no incluye visor embebido ni edición de documentos o confirmados.

## 14. Revisión independiente de implementación — 2026-11-09

`technical-reviewer` examinó directamente el árbol frente a `main`/HEAD
`23a71fff`, incluidos archivos nuevos, constitución, SDD, código, contratos,
pruebas, migraciones, Compose y herramientas, así como informes JSON y una
captura móvil. No ejecutó suites, builds, instalaciones, servicios ni migraciones.
Verificó que los hashes de fuentes del extractor coincidieran con la identidad
registrada en la segunda corrida. Los controles ejecutados son evidencia del
principal. Los permisos son heredados, sin sandbox independiente de solo lectura.

Informe inicial: **dos hallazgos medios y uno bajo, sin críticos o altos**, sin
decisiones adicionales indispensables de producto/arquitectura:

| ID | Hallazgo | Tratamiento |
|---|---|---|
| R012-01 (media) | Un `session_required` en GET posterior a POST o en recuperación conservaba estado/formulario privados. | Retirada común de datos y reconciliación en las tres rutas de error de lectura; regresiones de POST satisfecho y perdido, GET 403, formulario retirado y único POST. |
| R012-02 (media) | Si el inicio perdía respuesta y GET devolvía `running`, no se rearmaba la consulta periódica. | Consulta periódica derivada del estado persistido, pausada durante escritura/incertidumbre y rearmada tras cada lectura resuelta; regresión con inicio perdido, running y luego resultado final, con un solo POST. |
| R012-03 (baja) | Una frase inicial de spec conservaba la autorización documental anterior como vigente. | Frase marcada histórica y referencia a aprobación/implementación de sección 17. |

El revisor no aceptó riesgos ni aprobó/cerró la feature. Se solicitará seguimiento
focalizado con la evidencia final de las correcciones antes de entregar revisión
final al usuario. La revisión completa cubrió permisos, CSRF, pertenencia,
procedencia, persistencia, concurrencia, reemplazo/confirmación, abandono, IPC,
límites y navegación, sin otros defectos confirmados.

Correcciones R012-01–03 implementadas. Repetidos los controles completos del
frontend: **124 pruebas correctas**, lint, Prettier, TypeScript estricto y build
correctos. Las tres regresiones nuevas cubren exactamente los dos intervalos
señalados: POST satisfecho + GET 403, POST perdido + GET 403, e inicio perdido
seguido de running y resultado final mediante lectura periódica, sin otro POST.
La consulta periódica se arma desde el estado persistido después de una lectura
resuelta, evitando consultas solapadas. Spec distingue ahora autorización
anterior e implementación vigente. Seguimiento focalizado solicitado.

Las migraciones aditivas se aplicaron también en la base local de desarrollo,
conservando los datos existentes. Se preparó exclusivamente el directorio del
volumen IPC vacío anterior (UID/GID 65532, modo 0770), se recreó backend y se
inició el extractor. Comprobación real: HTTP health 200 `{"status":"ok"}` y
socket disponible. La interfaz habitual permanece en localhost 5175.

Seguimiento independiente finalizado: **R012-01–03 atendidos, sin nuevos defectos
confirmados en las correcciones ni hallazgos pendientes en ese alcance**.
El revisor inspeccionó los cambios, las tres regresiones, spec y este registro;
no ejecutó comandos con efectos ni sustituyó la evidencia del principal.
Conserva los límites de la revisión general y no aprueba/cierra FEAT-012.
T58 y T59 completadas. **59/60 tareas completadas**; T60 conserva pendiente la
revisión final del usuario y su registro de cierre. Implementación, controles,
documentación y revisión técnica disponibles para esa revisión.

Al terminar se retiraron los contenedores del ensayo adicional `medlink-feat012`,
conservando sus volúmenes e informes. El entorno habitual de desarrollo queda
disponible; no se retiraron sus datos ni servicios.

## 15. Corrección de carga durante la prueba del usuario — 2026-11-10

El usuario informa un bloqueo al seleccionar el archivo ficticio. Se corrige
la pérdida de selección del formulario documental al revalidar sesión tras el
foco del selector nativo. Tratamiento y evidencia en FEAT-009, tareas sección 18;
la corrección no altera extracción, originales ni confirmados. La revisión final
y el cierre de FEAT-012 continúan pendientes. No se atribuye este caso a las
pruebas anteriores que seleccionaban archivos sin retorno de foco nativo.

Controles finales de la corrección: 131 pruebas frontend, lint/formato, tipos y
build correctos; selector/retorno de foco/carga HTTP real correctos con LAB-01
ficticio. Revisión técnica focalizada en curso; no se reabren decisiones de
producto ni se altera la confirmación de datos de laboratorio.

Revisión técnica focalizada finalizada sin defectos confirmados ni bloqueos.
El alcance y la limitación del ensayo de foco inyectado constan en FEAT-009,
tareas sección 18. La corrección está disponible en el frontend habitual;
se conserva la revisión final del usuario pendiente.

## 16. Revisión final y cierre — 2026-11-10

Tras recibir la entrega, consultar su funcionamiento y probar la carga, el
usuario indica «ok ya esta revisado, cuales son los siguientes pasos?». Se
registra esa aceptación como aprobación de la revisión final y cierre de
FEAT-012, incluida la corrección del selector nativo documentada en sección 15.

**FEAT-012 completada: 60/60 tareas.** Los doce criterios quedan cubiertos por
la evidencia de implementación, la corrección y revisión independiente de sus
hallazgos y la revisión final del usuario. Se conservan 232 pruebas backend,
131 frontend y 17 del extractor, dos corridas de doce casos con 12/12 cada una,
controles y build correctos, pruebas de persistencia/recuperación y capturas.
Este cierre es documental; no se repitieron pruebas de aplicación ni se alteró
código o datos. Se comprobaron formato, enlaces y coherencia de estados.

Se mantienen los límites registrados: conjunto ficticio conocido, compatibilidad
Windows/navegadores/dispositivos reales diferida, y prueba del selector en
Chromium con retorno de foco inyectado, sin acreditar todos los diálogos nativos.
La entrega organiza datos revisados y no acredita validez clínica.

La consulta cronológica del historial continúa pendiente de especificación.
Este cierre no autoriza commits, publicación, integración, despliegue ni preparar
una feature posterior; se informa la secuencia prevista sin iniciarla.

## 17. Pulido visual solicitado — 2026-11-10

Después del cierre funcional, el usuario pide «podemos pulir feat12 en cuanto a
diseño?». Se autoriza una mejora de presentación dentro del alcance aprobado
(spec §10), tomando dashboard/documentos como referencia y revisando directamente
en el navegador. Se conserva el cierre funcional de sección 16; esta iteración
visual se aprobó posteriormente según el registro al final de esta sección.
No se inicia una feature nueva.

Alcance: cabecera de fuente compacta, metadatos y procedencia desplegables,
jerarquía entre extracción/revisión/confirmación, tarjetas más compactas con
lectura por columnas en escritorio, diferencias identificadas y valores
confirmados en texto completo de consulta. Las correcciones, ausencias, fuentes,
fechas conflictivas, historial, permisos y acciones permanecen disponibles.
Se mantiene la descarga privada y el indicador de intervención del titular.

- [x] V01 — Revisar presentación existente y concretar el pulido dentro de spec.
- [x] V02 — Aplicar cabecera, tarjetas, estados, datos de origen y consulta legible.
- [x] V03 — Verificar controles/regresiones y navegador a 360/1280 px.
- [x] V04 — Registrar evidencia y obtener revisión técnica focalizada.
- [x] V05 — Presentar el pulido y registrar la revisión visual del usuario.

Se reutilizan React/TypeScript/Tailwind, estilos/tokens y tipografía existentes,
sin dependencias, imágenes nuevas, backend, migraciones o cambios de contrato.

Verificación del pulido: controles completos del frontend correctos — lint,
Prettier, tipos estrictos, **133 pruebas** y build. Se conservaron las regresiones
funcionales, de sesión y carga. Dos comprobaciones nuevas cubren acceso a datos
de origen desplegables sin escritura y consulta íntegra de valores confirmados
largos con procedencia de una fecha corregida. No se repitieron controles backend
ni OCR al no cambiar sus fuentes, contratos, permisos o reglas.

Navegador real Chromium 158.0.8127.18, cuenta/documentos ficticios separados:
revisión y confirmado a 360/1280 px, negativo a 360 px, apertura/cierre de
procedencia por teclado, sin errores de página ni desbordamiento horizontal.
En el ejemplo de tres filas, altura de revisión 2636 px en escritorio y 4112 px
en móvil, frente a las capturas iniciales 3983/6275 px. Son medidas del ejemplo,
no un compromiso de altura para otros documentos. Las capturas iniciales se
conservan; las nuevas usan prefijo `polish-`, con `polish-browser.json` y el
verificador de solo lectura `tools/laboratory_processor/verify_polish.cjs`.

Se inspeccionaron visualmente las capturas. La primera pasada aún repetía varias
regiones de fecha; se agruparon en un desplegable. Se ajustó la jerarquía de
estilos para evitar márgenes heredados, y los confirmados se muestran como texto
adaptable manteniendo los valores y la procedencia. La consulta de negativos y
la ausencia de edición/confirmación sobre confirmados se comprobaron en navegador.
La revisión técnica focalizada se solicita después de estos controles.

Revisión independiente focalizada del pulido: `technical-reviewer` inspeccionó
componentes, estilos, pruebas, documentación, verificador y capturas, sin ejecutar
controles ni modificar archivos. Confirmó conservación de descarga, metadatos,
procedencia, candidatos, correcciones/ausencias y valores completos de consulta.
Identificó un único hallazgo bajo, **R012-V01**: el texto de introducción invitaba
a editar/guardar también en negativos sin borrador y antecedentes/descartados.
No encontró otros defectos confirmados ni decisiones adicionales indispensables.

Se adaptaron título, estado e instrucciones según existencia y editabilidad del
borrador, conservando las acciones. Tres regresiones nuevas cubren negativo,
descartado y antecedente de solo consulta sin POST. Se solicita seguimiento
focalizado del hallazgo y se mantienen los límites de la revisión visual:
Chromium local, sin auditoría de lector de pantalla ni medición propia de
contraste por el revisor; no acredita otros dispositivos/navegadores.

Seguimiento de R012-V01 finalizado: **hallazgo atendido, sin nuevos defectos
confirmados ni hallazgos pendientes en ese alcance**. El revisor inspeccionó
condiciones, mensajes, las tres regresiones y la captura negativa actualizada;
conserva los límites de la revisión general y no aprueba el pulido por el usuario.
Últimos controles completos: **136 pruebas frontend** correctas, lint/formato,
tipos y build correctos. Capturas finales de revisión/confirmado y negativo
regeneradas sin errores ni overflow. V04 completada; V05 conserva pendiente la
revisión visual del usuario. El cierre funcional de 60/60 tareas no se modifica.

### Ajuste del acceso a carga en el listado — 2026-11-10

El usuario solicita sustituir «Cargar documento» de la navegación superior de
«Mis documentos» por un círculo azul con «+» debajo del listado. Aplicado dentro
de la tarjeta, centrado al pie y después de la paginación; abre la ruta existente
de carga y conserva nombre accesible y foco de teclado. El listado vacío mantiene
su acción «Cargar mi primer documento»; ante error de lectura también está el
acceso circular. Las otras pantallas mantienen su navegación existente.

Lint, formato y tipos correctos. Primera corrida: 136/137 pruebas correctas,
con espera agotada en el saludo de DashboardPage, fuera del código modificado.
Repetición completa: **137/137 pruebas y build correctos**, sin cambios en esa
prueba. La nueva regresión comprueba ubicación fuera de la navegación superior
y apertura del formulario sin POST. Chromium 158.0.8127.18 con datos ficticios:
botón de 56 × 56 px a 360/1280 px, debajo de los documentos, apertura con Enter,
sin errores de página ni desbordamiento. Evidencia `documents-add-browser.json`
y capturas `documents-add-360.png` y `documents-add-1280.png` en
`docs/evidence/FEAT-012/`.

Revisión independiente focalizada por `technical-reviewer` completada el
2026-11-10: **sin defectos confirmados ni bloqueos técnicos**. Inspeccionó código,
estilos, regresión, documentación, verificador y ambas capturas; no ejecutó
controles ni modificó archivos. Confirmó ubicación, navegación, nombre accesible
y estados vacío/error/ocupado sin cambios de permisos o contratos. Conserva el
límite de Chromium local y no sustituye la aceptación visual del usuario (V05).

### Revisión visual del usuario — 2026-11-10

El usuario confirma «por ahora me gusta como queda» y solicita «haz commit en
github». Se registra la aceptación de la presentación actual y V05 completada,
con autorización para crear el commit y publicar la rama de trabajo. Se mantienen
el cierre funcional, evidencia y límites registrados. Esta instrucción no
autoriza integrar en `main` ni desplegar la aplicación. Actualizados los índices,
roadmap y changelog; cambio de estado documental, sin nuevas pruebas de producto.
