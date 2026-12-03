# FEAT-009 — Plan técnico de documentos personales

Estado del documento: Aprobado como plan técnico de la feature.
Fecha de preparación: 2026-11-07.
Base: [spec.md](spec.md), aprobada por el usuario el 2026-11-07.
Aprobación del plan completo: Usuario, 2026-11-07.
Revisión final y cierre de la feature: Aprobados por el usuario, 2026-11-07;
registro en [tasks.md, sección 16](tasks.md#16-revisión-final-y-cierre--2026-11-07).

## 1. Enfoque y decisiones técnicas

Incorporar documentos al monolito modular y al frontend existentes, según la
[arquitectura](../../constitution/architecture.md), el
[stack](../../constitution/tech-stack.md) y las
[convenciones](../../constitution/conventions.md). Las reglas, campos, pantallas
y criterios de aceptación permanecen en la spec.

Antes de redactar este plan, el usuario confirmó bibliotecas, modalidad de
validación, límites y recuperación; su alcance está en la
[spec, sección 13](spec.md#13-aclaraciones-confirmadas-para-el-plan--2026-11-07).
La tabla concreta esas confirmaciones con las elecciones de implementación
propuestas, incluidas las versiones seleccionadas por el agente principal.

| Área | Decisión para la implementación |
|---|---|
| Validación | Añadir Pillow 13.0.0 y pypdf 7.0.0 al backend mediante uv; inspección local síncrona en un proceso separado. Conservar el resto de versiones fijadas y el frontend sin dependencias nuevas. |
| Recursos | Aplicar los límites confirmados de píxeles, páginas, tiempo y memoria mediante validadores y controles del proceso en el contenedor Linux de Compose. |
| Recuperación | Reenvío explícito y comando Django bajo demanda; mantener los servicios actuales de Compose. |

Las versiones nuevas se seleccionaron por consulta documental oficial compatible
con Python 3.13. Su instalación, resolución conjunta y actualización de `uv.lock`
corresponden a la implementación autorizada, no a esta preparación.

## 2. Hoja de ruta técnica

### 1. Incorporar persistencia y almacenamiento privado

Crear `apps.documents` con un registro de documento y sus intentos técnicos de
carga relacionados. El documento conserva titular, identidad de contenido,
metadatos publicados y referencia al original; cada intento conserva su reserva,
clave privada, metadatos propuestos, estado y vencimiento. No son intentos de
extracción ni antecedentes de salud.

Aplicar migraciones aditivas, relaciones que protejan documentos frente a
borrados en cascada y unicidad en PostgreSQL por titular y SHA-256 del contenido.
Usar SHA-256 calculado en backend, tamaño y una comparación de bytes antes de
reutilizar un candidato; una discrepancia se trata como error de integridad,
sin asociar el archivo al documento existente.

Configurar un storage Django específico sobre `PRIVATE_STORAGE_ROOT`, sin
publicación de archivos. Usar claves internas únicas por intento y escritura
sin sobrescritura; conservar la clave realmente devuelta por el storage.
Mantener el volumen privado existente y separar temporales de originales.

### 2. Preparar recepción y validación acotadas

Recibir `multipart/form-data` con DRF y un manejador de carga que limite bytes y
número de archivos durante la lectura. El umbral de memoria de Django no se
usará como sustituto del límite de tamaño. Validar metadatos con serializers y
calcular tamaño y digest sobre el archivo completo, sin cargarlo entero en RAM.

Ejecutar la inspección sobre un temporal privado: Pillow con formatos JPEG/PNG
restringidos, comprobación estructural y decodificación, y pypdf en modo estricto
con rechazo de cifrado y recorrido de estructura, páginas y flujos alcanzables.
No reparar, reexportar ni extraer texto; conservar los bytes recibidos.

El proceso validador aplica los límites de la spec; el padre impone el plazo,
termina y recoge al hijo si se excede. Acotar también su salida y la concurrencia
de validadores por instancia, sin esperar indefinidamente ni mantener una
transacción abierta. Suprimir salidas de las bibliotecas con datos del archivo y
traducir fallos a códigos controlados. Retirar los temporales del intento al
terminar; una interrupción debe dejar residuos detectables por reconciliación.

### 3. Coordinar guardado, concurrencia y reconciliación

Tras validar, reservar el documento y un intento mediante transacciones cortas,
restricción única y bloqueo de filas. Una reserva tiene token y vencimiento:
otro envío del mismo contenido reutiliza el documento guardado o recibe conflicto
recuperable mientras haya un intento vigente. Los metadatos se publican solo al
completar el guardado, conservando los del primer intento confirmado.

Registrar la clave prevista antes de escribir el archivo; guardarlo fuera de
la transacción y comprobar tamaño y digest al releerlo. Publicar el estado
guardado en otra transacción únicamente si el intento sigue siendo el vigente.
Un intento vencido o sustituido no puede publicar ni sobrescribir el archivo de
otro. Separar documento reservado, guardado y carga fallida en las consultas.

Implementar un comando de diagnóstico sin cambios por defecto y una modalidad
explícita de reconciliación para intentos vencidos. Con las mismas comprobaciones
de integridad y reserva, podrá completar el registro de un original íntegro ya
validado o liberar una reserva incompleta para un reenvío explícito. No actuará
sobre intentos vigentes ni borrará archivos. Informará originales inaccesibles,
temporales huérfanos y claves no referenciadas mediante identificadores técnicos,
sin publicar metadatos personales. La retirada de residuos tras una interrupción
se tratará de forma explícita y separada, sin eliminar originales confirmados.

### 4. Exponer la API privada de documentos

Definir listado/carga en `/api/documents/`, detalle en `/api/documents/{id}/` y
descarga en `/api/documents/{id}/download/`. Reutilizar sesiones, CSRF y formato
de errores; obtener titularidad de `request.user` y filtrar antes de serializar
o abrir el archivo. Mantener la misma respuesta para identificador ajeno e
inexistente y no exponer claves de storage ni identificadores de contenido.

Usar paginación DRF con orden estable por fecha de carga e identificador. La
carga distinguirá creación (201), reutilización (200), reserva en curso (409),
validación rechazada (400), tamaño excedido (413) y fallo de infraestructura
(503), con errores depurados y reintentos explícitos. No escribir desde GET.

Abrir el original autorizado y entregarlo como adjunto mediante `FileResponse`,
con nombre seguro, tipo detectado, tamaño y cabeceras `no-store` y `nosniff`.
Comprobar disponibilidad antes de responder y conservar el registro ante fallo.
Las respuestas de metadatos también tendrán `Cache-Control: no-store`.

### 5. Integrar pantallas, sesión y transferencia de archivos

Crear `features/documents/` para cliente API, estado y pantallas; registrar las
rutas aprobadas en `App` y habilitar sus accesos del dashboard. Reutilizar sus
recursos visuales y extraer solo composición realmente compartida.

Usar `FormData` sin fijar manualmente el boundary multipart. Coordinar la carga
con `useAccess.privateWrite` para CSRF, bloqueo y vigencia; el cliente actual
de `shared/http.ts` solo maneja JSON, por lo que se compartirá únicamente la
interpretación de errores necesaria sin alterar los consumidores existentes.

Asociar lecturas, archivo seleccionado y resultados a cuenta, ubicación e
intento en memoria. Invalidarlos al retirar la vista privada; reconciliar una
respuesta incierta por listado y permitir después un reenvío explícito. Descargar
mediante `fetch` autenticado, comprobar estado y tamaño y generar un Blob solo
si sigue vigente el contexto; liberar la URL temporal al terminar o desmontar.

Corrección de implementación del 2026-11-10, tras el bloqueo reportado por el
usuario ([tareas, sección 18](tasks.md#18-corrección-del-selector-nativo--2026-11-10)):
la selección nativa en curso y sus metadatos se conservan transitoriamente en
memoria durante la revalidación causada por el retorno del selector. La vista
se retira igualmente y solo se restaura tras comprobar la misma cuenta y
ubicación. Otras causas de salida, error o cambio de contexto invalidan el
borrador y los listeners pendientes; no se omiten comprobaciones de sesión.

La selección por arrastre usa el mismo borrador. Si la ventana recupera el foco
durante el arrastre, se retira la vista privada y se recibe el archivo solo en
el área que ocupaba el recuadro. Si el foco vuelve inmediatamente después de
soltarlo, se conserva la selección hasta confirmar la cuenta original. Ambas
variantes respetan el mismo alcance de cuenta y ubicación que el selector.

### 6. Verificar y documentar el recorrido integrado

Usar pytest/pytest-django con PostgreSQL y storage aislados para permisos, CSRF,
unicidad concurrente, bytes, límites y fallos en cada frontera de persistencia.
Comprobar vencimiento, reconciliación y ausencia de efectos de intentos antiguos,
incluidos temporales tras interrupción. Las pruebas frontend cubrirán estados,
multipart, descarga y respuestas obsoletas con Vitest/Testing Library existentes.

Ejecutar los controles del README y comprobar en desarrollo y preview el recorrido
con cuentas/archivos ficticios, persistencia al recrear servicios y presentación
a los anchos de la spec. Repetir la instalación en copia limpia para verificar
las nuevas dependencias y lockfile. Registrar resultados y límites por criterio
en las futuras tareas; actualizar navegación, funcionamiento del módulo, comandos
reales de recuperación, README, roadmap y changelog. Obtener después revisión
técnica independiente de implementación y entregar para revisión final del usuario.

## 3. Fundamento y estado de revisión

Consultados el 2026-11-07: [Pillow 13.0.0](https://pypi.org/project/pillow/13.0.0/)
y su [validación de imágenes](https://pillow.readthedocs.io/en/stable/reference/Image.html),
[pypdf 7.0.0](https://pypi.org/project/pypdf/7.0.0/) y su
[modo estricto](https://pypdf.readthedocs.io/en/stable/user/robustness.html);
compatibilidad declarada con Python 3.13, sin instalación acreditada.
La recepción y persistencia se apoyan en las guías Django 5.2 de
[cargas](https://docs.djangoproject.com/en/5.2/topics/http/file-uploads/),
[storage](https://docs.djangoproject.com/en/5.2/ref/files/storage/) y
[transacciones](https://docs.djangoproject.com/en/5.2/topics/db/transactions/).
Los límites del proceso usan [resource de Python 3.13](https://docs.python.org/3.13/library/resource.html)
y su [gestión de subprocesos](https://docs.python.org/3.13/library/subprocess.html)
en Linux; el proceso separado acota recursos, sin acreditar un sandbox de seguridad.

Revisión del principal: secuencia técnica derivada de la spec, sin repetir su
catálogo de datos, presentación ni criterios de aceptación. No se ejecutaron
pruebas, instalaciones o servicios ni se modificaron fuentes o lockfiles.
La aprobación posterior del plan y preparación de `tasks.md` se registran en
la sección 5. La revisión SDD completa precederá a la autorización humana para
implementar.

## 4. Revisión preliminar independiente — 2026-11-07

El agente configurado `technical-reviewer`, seleccionado con contexto nuevo,
contrastó spec, plan, constitución y dependencias pertinentes de código y pruebas.
Informe: **sin hallazgos demostrables, bloqueos técnicos, redundancia sustancial
con la spec ni nuevas decisiones necesarias para presentar el plan**. Señaló
como concreción posterior las transiciones de reserva, concurrencia y saturación
de validadores, inspección estructural y tratamiento de residuos. Las tareas y
la implementación deberán aportar la evidencia correspondiente.

Solo inspeccionó, sin editar o ejecutar controles de aplicación. Recibió del
principal la comprobación de seis documentos, 146 enlaces locales/anclas,
trece criterios conservados, fuentes y lockfiles sin cambios y diff correcto.
La restricción de lectura fue de comportamiento sobre el sandbox heredado,
sin aislamiento independiente acreditado. Esta revisión preliminar no sustituye
la del SDD completo ni aprueba el plan, las tareas o la implementación.

## 5. Aprobación y preparación de tareas — 2026-11-07

El usuario indica «Plan.md queda aprobado» y autoriza crear únicamente
[tasks.md](tasks.md) a partir de spec y plan, con tareas pequeñas, ordenadas,
verificables y con resultado observable, sin introducir decisiones nuevas.
Solicita consultar cualquier decisión faltante antes de incorporarla.

Se registra la aprobación completa de este plan y se prepara el desglose de
52 tareas pendientes. Las tareas no están aprobadas y la implementación no
está autorizada. El desglose conserva las reglas y decisiones de las fuentes;
no fija nuevos contratos, herramientas o valores de configuración.

## 6. Revisión del diseño SDD completo — 2026-11-07

Se delegó una nueva revisión al agente configurado `technical-reviewer`, con
contexto independiente y el encargo de contrastar spec, plan y las 52 tareas
con la constitución y las dependencias pertinentes de código, contratos y
pruebas existentes. Informe: **sin hallazgos demostrables, bloqueos técnicos,
desviaciones de alcance ni decisiones adicionales necesarias**.

El revisor confirmó derivación desde las dos fuentes aprobadas, resultados
observables, granularidad, orden, dependencias y cobertura de CA-01–CA-13.
Vencimiento, capacidad de validadores y paginación permanecen como concreciones
operativas del enfoque aprobado, sin valores nuevos introducidos en las tareas;
su implementación deberá justificar las garantías correspondientes. No hubo
hallazgos que corregir ni riesgos cuya aceptación solicitar.

Solo inspeccionó documentos, código y pruebas: no editó ni ejecutó suites,
instalaciones, builds, servicios o migraciones. Recibió del principal controles
correctos sobre siete documentos UTF-8/LF, 152 enlaces locales/anclas,
T01–T52 pendientes con resultados y dependencias previas sin ciclos, criterios,
diff y fuentes/Compose sin cambios. Tras registrar el informe, la comprobación
documental final comprende 153 enlaces locales/anclas.

La carpeta SDD todavía no está versionada; se revisó íntegra sin una versión
anterior registrada. La restricción de lectura fue de comportamiento sobre el
sandbox heredado, sin aislamiento independiente acreditado. Esta revisión
permite presentar las tareas al usuario; no las aprueba, no autoriza implementar
ni cierra la feature. Las garantías de funcionamiento requieren evidencia futura.

## 7. Implementación y evidencia — 2026-11-07

La implementación autorizada conserva este enfoque. Las concreciones operativas,
resultados por criterio, controles, recuperación y límites se registran en
[tasks.md, sección 13](tasks.md#13-evidencia-de-implementación--2026-11-07).
La revisión técnica y la entrega no sustituyen el cierre final del usuario.
