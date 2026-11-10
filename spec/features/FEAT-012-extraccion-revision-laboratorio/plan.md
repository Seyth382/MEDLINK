# FEAT-012 — Plan técnico de extracción y revisión de laboratorio

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-09.
Base: [spec.md](spec.md), aprobada el 2026-11-09.
Aprobación del plan completo: Usuario, 2026-11-09.
Revisión final y cierre de la feature: Usuario, 2026-11-10; registro en tasks.md, sección 16.
Autorización vigente: Implementar el alcance de spec, plan y tareas aprobados
por el usuario el 2026-11-09; revisión final y cierre aprobados el 2026-11-10.

## 1. Enfoque y límites técnicos

Extender el monolito Django con procesamiento documental y resultados confirmados,
manteniendo React como cliente. El contenedor extractor será un recurso local
de ejecución sin lógica de cuentas ni persistencia de negocio. La modalidad,
el aislamiento y los presupuestos fueron confirmados antes de redactar el plan
en [spec, sección 15](spec.md#15-decisiones-técnicas-confirmadas-antes-del-plan--2026-11-09).
Las reglas, estados visibles y criterios de aceptación permanecen en la spec.

| Responsabilidad | Ubicación prevista |
|---|---|
| Original, titularidad y comprobación de integridad | Reutilizar `apps.documents` y su almacenamiento privado. |
| Intentos, resultados del motor, borrador y coordinación de comandos | Nuevo módulo `apps.processing`, con servicios y API DRF. |
| Contenido confirmado y su procedencia | Extender `apps.health` con un registro de laboratorio por documento, separado de los datos declarados del perfil. |
| Motor y supervisor de ejecución | Nueva imagen en `tools/laboratory_processor/`; comunicación con backend mediante socket Unix en un volumen exclusivo de IPC. |
| Estado y revisión del titular | Nueva feature frontend `processing`, integrada en el detalle documental y en `/documentos/:documentId/revision`. |

Se conservan Django 5.2.18/DRF 3.18.3, PostgreSQL 17, React/TypeScript y los
gestores y herramientas ya fijados. El backend no incorpora bibliotecas OCR.
La imagen extractora usará Python 3.13.18, uv 0.13.6, RapidOCR 3.10.0,
ONNX Runtime CPU 1.31.1, pypdfium2 5.15.1 y Pillow 13.0.0, con el lockfile,
modelos PP-OCRv5 latino, diccionario y hashes de FEAT-011. Se copian selectivamente
lectura, estructuración y contrato evaluados, sin cambiar su evidencia ni incluir
comparador, referencias, coordinador Docker, binarios/modelos Tesseract o secretos.
No se añaden frameworks de servidor, brokers ni dependencias frontend.

## 2. Hoja de ruta técnica

### 1. Preparar el servicio extractor y su contrato

Construir la imagen de producto con supervisor Python de biblioteca estándar y
proceso nuevo por intento; mantener la configuración de lectura evaluada. Añadir
en el adaptador los controles de tamaño antes de rasterizar y durante la escritura,
sin modificar las reglas de reconocimiento. Fijar identidad de imagen, código,
modelos y configuración; conservar licencias y preparación reproducible previa.

Configurar en Compose `network_mode: none`, raíz de solo lectura, usuario sin
privilegios, capacidades retiradas, `no-new-privileges`, 128 procesos y los límites
confirmados de CPU/memoria, sin swap adicional. Solo se comparte el volumen del
socket con backend; no se montan originales, salidas persistentes, repositorio,
credenciales ni socket Docker. Modelos y código se incorporan en construcción.

El protocolo IPC tendrá versión, identificador de intento, digest, longitud de
entrada y longitudes verificables de resultado/artefactos. Transporta bytes y
JSON acotados, nunca rutas o comandos elegidos por el emisor. El supervisor admite
un trabajo sin cola, verifica la entrada y aplica el plazo de extracción desde
antes de iniciar Python/motores. Se limita el intercambio completo a 60 segundos.

El servicio se reinicia entre intentos: el supervisor recoge el proceso y termina
tras responder, y Compose reinicia el contenedor, retirando procesos residuales
y temporales. Un plazo agotado o fallo sigue la misma retirada; no se reutiliza
un contenedor con trabajo anterior ni se repite la entrada al arrancar. Una
conexión interrumpida o respuesta incompleta nunca publica éxito. El siguiente
intento requiere un servicio listo; el socket se recrea con permisos restringidos.
La disponibilidad se anuncia cumpliendo las condiciones de la política de reinicio
de Docker; se verifican expresamente los primeros intentos cortos y los fallidos.

### 2. Incorporar persistencia y control de concurrencia

Modelar en `processing` el estado por documento, intentos con token/vencimiento,
manifiestos de artefactos y borradores ligados a su intento. Usar relaciones
protegidas y restricciones PostgreSQL: un intento activo por documento y un cupo
global para el único servicio extractor. Los borradores y el registro confirmado
usan JSONB con esquema versionado y validación explícita; titularidad, fuentes,
versiones, estados y fechas son relaciones/columnas, no datos confiados al JSON.

Reservar cupo e intento en una transacción corta, con orden de bloqueos único,
UUID de operación y versión del documento/borrador. La reserva vence a los
120 segundos, por encima del intercambio acotado; no convierte un intento
abandonado en éxito. Ante ocupación se devuelve un error recuperable sin encolar.
No se mantiene una transacción durante lectura, OCR, IPC o escritura de archivos.

Guardar salidas originales en un espacio privado `processing` con claves internas
inmutables y manifiesto de tamaños/hashes; mantener borrador estructurado y
confirmado en PostgreSQL. Validar esquema, pertenencia de regiones/filas, límites
y bytes persistidos antes de publicar referencias bajo el token todavía vigente.
Un archivo escrito y no publicado queda diagnosticable, sin borrar resultados
anteriores ni resolver la falta de transacción entre storage y base como éxito.

### 3. Conectar extracción, sustitución y recuperación

El servicio de aplicación obtiene el documento autorizado y una copia íntegra
del original, reserva el intento y llama al adaptador IPC fuera de transacción.
Después valida y persiste la respuesta y vuelve a bloquear el estado para
publicarla. Solo un resultado revisable válido sustituye el borrador vigente;
negativos y fallos se registran separadamente. Mientras haya sustitución en
curso, el borrador anterior es consultable y sus escrituras reciben conflicto.

Todos los comandos usan versión e identificador de operación, siguiendo el patrón
de conflictos/idempotencia existente en perfiles. Un token vencido o una versión
obsoleta no puede publicar, restaurar descartados ni cambiar un confirmado.
La consulta recupera el resultado de una respuesta perdida sin iniciar trabajo.

Reconciliar vencimientos al consultar o iniciar y mediante diagnóstico técnico
con modalidad explícita de reconciliación. Comprobar nuevamente token y estado
bajo bloqueo; marcar abandonados como fallidos y liberar cupos vencidos, sin
relanzar extracción ni eliminar originales/antecedentes. El diagnóstico distinguirá
artefactos incompletos, fuente inaccesible y almacenamiento indisponible.

### 4. Implementar revisión y confirmación coherentes

Definir un recurso de procesamiento bajo `/api/documents/{id}/processing/`, con
lectura de estado/proyección revisable y comandos de inicio, guardado, descarte
y confirmación. Reutilizar sesión, CSRF, errores tipados, filtros por titular y
`no-store`; cada comando valida también las relaciones entre documento, intento,
borrador y filas. La salida cruda no forma parte de la respuesta corriente.

Conservar la propuesta del motor inmutable y representar correcciones, exclusiones
y filas manuales dentro del borrador versionado. Los serializers validan el
esquema, tamaños y procedencia, distinguiendo regiones del motor de ubicaciones
declaradas por el titular. Guardar no implica confirmar.

Antes de confirmar se verifica disponibilidad/integridad de la fuente fuera de
la transacción. Bajo bloqueo se revalida versión, estado y relación con esa
fuente y se crea el registro inmutable en `health` junto con el cierre de revisión,
en una sola transacción. Una relación única por documento y la repetición de
operación evitan duplicados. La consulta del confirmado no depende de poder
abrir el original y comunica su disponibilidad por separado.

### 5. Integrar las pantallas con la sesión y navegación existentes

Añadir al detalle la acción manual y el resumen de estado. La ruta de revisión
consume la proyección tipada, guarda explícitamente y presenta el confirmado en
modo de consulta. Reutilizar `privateWrite`, reconciliación de sesión, descarga
protegida, estilos documentales y componentes compartidos que ya resuelvan el caso.

Identificar las lecturas por cuenta, documento y ubicación; abortar o descartar
respuestas tardías al cambiar de contexto. Tras una escritura consultar el estado
persistido, sin reenvío automático. Gestionar aviso de cambios sin guardar,
conflictos de versión y foco/avisos accesibles con React y React Router existentes.

### 6. Verificar la integración y preparar la revisión final

Comprobar primero imagen limpia, socket Unix, recursos y ausencia de red,
credenciales, montajes indebidos y residuos entre intentos. Ejecutar los doce
casos reales de FEAT-010 a través del nuevo recorrido y compararlos con sus
referencias desde un proceso separado; registrar identidades y tiempos de la
integración. La evidencia de FEAT-011 se conserva y no sustituye esta ejecución.

Usar pytest/PostgreSQL para permisos, concurrencia real, conflictos, confirmación
atómica y fallos entre storage/base; Vitest/Testing Library para sesión, edición,
incertidumbre y navegación. Inyectar caídas, exceso de límites, pérdida de respuesta
y reinicio con datos ficticios; verificar que consultas y reconciliación no
relanzan trabajos. Ejecutar los controles existentes y regresiones de documentos,
acceso y perfil, más recorrido real en navegador a 360/1280 px y persistencia
con volúmenes. No atribuir a simulaciones calidad real del motor.

Registrar comandos reales, resultados, límites y evidencia en las futuras tareas
y documentación del módulo/entorno. Solicitar revisión independiente del SDD
completo antes de implementar y de código/evidencia antes de la revisión final
del usuario. La preparación actual no ejecuta estos controles de producto.

## 3. Fundamento técnico y estado de revisión

Fuentes oficiales consultadas el 2026-11-09:

- Django 5.2: [transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/),
  [bloqueos de filas](https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update)
  y [JSONField/JSONB](https://docs.djangoproject.com/en/5.2/ref/models/fields/#jsonfield).
- Python 3.13: [socket Unix](https://docs.python.org/3.13/library/socket.html#socket.AF_UNIX)
  y [subprocesos](https://docs.python.org/3.13/library/subprocess.html#subprocess.Popen).
- Docker: [red none](https://docs.docker.com/engine/network/drivers/none/),
  [límites de recursos](https://docs.docker.com/engine/containers/resource_constraints/),
  [tmpfs](https://docs.docker.com/engine/storage/tmpfs/) y
  [servicios/reinicio Compose](https://docs.docker.com/reference/compose-file/services/#restart).
- RapidOCR: [versión 3.10.0](https://github.com/RapidAI/RapidOCR/releases)
  y [uso compatible con 3.10](https://github.com/RapidAI/RapidOCRDocs/blob/main/docs/install_usage/rapidocr/usage.en.md);
  [API PDFium](https://pypdfium2.readthedocs.io/en/stable/python_api.html) y
  [ONNX Runtime](https://onnxruntime.ai/docs/api/python/api_summary.html).

El tmpfs cuenta dentro de la memoria del contenedor; 4 GiB de límite no garantizan
memoria libre en la VM. PDFium se usa secuencialmente en un proceso por intento.
Se conservan las versiones fijadas de la evaluación; la documentación estable
de PDFium muestra una versión posterior y no autoriza actualizar el lockfile.
La construcción y las comprobaciones futuras deberán demostrar compatibilidad
de los artefactos fijados. La viabilidad documental no acredita ejecución.

## 4. Revisión técnica preliminar — 2026-11-09

`technical-reviewer` examinó este plan, la spec aprobada, constitución, fuentes
pertinentes de FEAT-009–011 y cambios de estado frente a `main` `23a71ff`.
Contrastó código y pruebas acotados de documentos, perfiles, salud, sesión y
extractor, además de documentación oficial de reinicio y tmpfs.

Resultado: **sin hallazgos confirmados, bloqueos técnicos demostrables ni decisiones
humanas adicionales indispensables para este plan de alto nivel**. No identificó
redundancia sustancial con la spec ni detalle desproporcionado. La persistencia,
concurrencia, protección de confirmados y separación del extractor son coherentes
documentalmente con el alcance aprobado.

Se mantiene pendiente demostrar en la futura integración el reinicio tras éxito
o fallo, disponibilidad del socket, retirada de descendientes y ausencia de
residuos entre intentos. Se explicitó la comprobación de disponibilidad y de
intentos cortos conforme a las condiciones de reinicio. No se acredita ejecución
de ese mecanismo por la revisión documental.

El revisor no modificó archivos ni ejecutó suites, builds, instalaciones, servicios
o migraciones. Inspeccionó fuentes y ejecutó `git diff --check` sobre los cambios
versionados; el formato de los documentos nuevos fue comprobado por el principal.
Los seis documentos y 200 enlaces/anclas verificados son evidencia del principal.
Los permisos son heredados y no acreditan sandbox independiente de solo lectura.
No sustituye la posterior revisión del SDD completo ni aprueba el plan.

## 5. Aprobación del plan y autorización de tareas — 2026-11-09

El usuario indica «Plan.md queda aprobado» y solicita crear exclusivamente
`tasks.md` a partir de esta hoja de ruta y la especificación aprobada, con tareas
pequeñas, ordenadas y verificables, cada una con resultado observable. Pide no
introducir decisiones nuevas y detener el desglose para consultarle si falta
alguna decisión necesaria.

Se registra la aprobación del plan completo. La autorización permite preparar
el desglose, no lo aprueba anticipadamente ni autoriza implementar código.
La revisión independiente del SDD completo corresponde antes de solicitar la
aprobación humana que permita implementar.

Preparadas [sesenta tareas](tasks.md) pendientes desde las dos fuentes aprobadas,
con resultados observables, dependencias y cobertura de los doce criterios.
El desglose queda en borrador para revisión humana, sin implementación iniciada.

## 6. Revisión técnica del SDD completo — 2026-11-09

Se delegó a `technical-reviewer` la revisión íntegra de spec, plan y tasks y
sus referencias de estado frente a `main` `23a71ff`. Contrastó constitución,
reglas SDD, dependencias documentales/evaluación y fragmentos pertinentes de
servicios, pruebas y extractor existentes.

Resultado: **sin hallazgos confirmados, bloqueos técnicos demostrables ni decisiones
humanas adicionales indispensables para completar el desglose**. Las sesenta
tareas mantienen las decisiones aprobadas, con alcance acotado, dependencias
ordenadas y resultados observables. La cobertura incluye permisos, integridad,
concurrencia, recuperación, revisión, confirmados, interfaz y evidencia.

La disponibilidad/reinicio del servicio, retirada de descendientes, ausencia de
residuos y compatibilidad de artefactos requieren ejecución futura, contemplada
en T07, T43 y T52–T54; no se presentan como verificadas por esta revisión.

El revisor comprobó formato de siete documentos, sesenta tareas pendientes y
163 dependencias válidas hacia tareas anteriores, sin ciclos; inspeccionó la
matriz de los doce criterios y ejecutó `git diff --check` sobre cambios versionados.
Los 206 enlaces/anclas verificados son evidencia aportada por el principal.
No modificó archivos ni ejecutó suites, builds, instalaciones, migraciones o
servicios. Los permisos son heredados, sin garantizar sandbox independiente
de solo lectura. No aprueba las tareas ni autoriza implementar o cerrar la feature.

## 7. Aprobación e inicio de implementación — 2026-11-09

El usuario indica «feat012 aprobada, marcala e implementala». Se registra la
aprobación del SDD completo, incluidas las tareas, y la autorización para
implementar y verificar su alcance. La revisión independiente del diseño ya
está registrada sin hallazgos en el plan, sección 6. La autorización no
constituye revisión final ni cierre, ni autoriza publicación o integración.
