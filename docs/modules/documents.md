# Documentos personales

FEAT-009 permite cargar un original, consultar el listado propio y su detalle y
descargar los mismos bytes. La interfaz está en `/documentos`,
`/documentos/nuevo` y `/documentos/:documentId`. No exige completar el perfil.
La carga conserva el original; FEAT-012 añade extracción/revisión y FEAT-013
consulta del historial confirmado mediante contratos propios. FEAT-017 añade
[compartición selectiva](sharing.md) desde el detalle y una sección de recibidos,
con API separada. No hay visor, edición o eliminación de originales.

## Recorrido y contrato

El menú y la tarjeta «Documentos» del dashboard abren el listado. El
formulario pide un archivo, título y categoría; la fecha del documento es
opcional. Las reglas aprobadas están en la
[spec](../../spec/features/FEAT-009-documentos-personales/spec.md).

| Operación | Endpoint y resultado |
|---|---|
| Listar | `GET /api/documents/?page=1`: `count`, `next`, `previous`, `results`; 20 por página, orden por carga e ID descendentes. |
| Cargar | `POST /api/documents/`: multipart con `file`, `title`, `category`, `document_date` opcional. 201 para creación y 200 para reutilización; cuerpo `{document, reused}`. |
| Detalle | `GET /api/documents/{id}/`: metadatos propios. |
| Descargar | `GET /api/documents/{id}/download/`: adjunto autenticado, tipo detectado, tamaño y `nosniff`. |

Los metadatos expuestos son `id`, `title`, `category`, `document_date`,
`original_name`, `format`, `size` y `uploaded_at`. La fecha documental sin hora
no se sustituye por la de carga. No se exponen digest, claves o intentos técnicos.
Todos los endpoints requieren sesión, filtran titularidad antes de devolver
metadatos o abrir el archivo y llevan `Cache-Control: no-store`. Personal y
superusuario no obtienen acceso ajeno. Identificador ajeno, inexistente o mal
formado reciben el mismo 404. POST exige CSRF; campos desconocidos o repetidos
no permiten asignar titular ni metadatos técnicos.

La API mantiene `{code, message, errors?}`: validación 400, tamaño excedido 413,
carga vigente 409 (`upload_in_progress`), capacidad de validación agotada 503
(`validation_busy`), integridad no comprobable 503 (`integrity_error`) e
infraestructura 503 (`unavailable`). Un original inaccesible o alterado devuelve
503 `original_unavailable`, conservando los metadatos para un reintento explícito.

## Recepción y validación

[`uploads.py`](../../src/backend/apps/documents/uploads.py) instala antes de CSRF
un handler exclusivo para POST de documentos. Cuenta archivos y bytes durante
la recepción, limita a uno y a 10 MiB inclusive, escribe en temporales privados
sin nombres proporcionados por el usuario y cierra las salidas controladas.
Los metadatos se validan con serializers estrictos.

[`validation.py`](../../src/backend/apps/documents/validation.py) ejecuta
[`inspect_file.py`](../../src/backend/apps/documents/inspect_file.py) en otro
proceso: Pillow 13.0.0 verifica y decodifica JPEG/PNG; pypdf 7.0.0 abre en modo
estricto y recorre objetos y flujos alcanzables, sin extraer texto. Se rechazan
PDF cifrados, imágenes sobre 40 000 000 píxeles y PDF sobre 300 páginas. El hijo
aplica 512 MiB de espacio de direcciones en Linux; el padre impone 15 segundos,
termina y recoge al hijo. stdout/stderr van a DEVNULL y las advertencias de
parser producen rechazo sin imprimir contenido. Dos locks de filesystem limitan
validadores simultáneos por instancia entre procesos e hilos, sin espera.
Es aislamiento de recursos; no constituye un sandbox de seguridad del parser.

## Persistencia y recuperación

[`Document` y `UploadAttempt`](../../src/backend/apps/documents/models.py)
separan documento reservado, guardado y fallido de los intentos técnicos. Una
restricción única por titular y SHA-256 evita duplicar contenido. Las relaciones
PROTECT impiden borrados en cascada. No se registran modelos médicos en admin.

[`services.py`](../../src/backend/apps/documents/services.py) coordina:

1. Validar y calcular tamaño/SHA-256 fuera de transacciones.
2. Reservar documento e intento con bloqueos cortos y token. La reserva dura
   300 segundos, margen operativo frente a validación y E/S; expirar no publica.
3. Registrar una clave UUID por intento antes de escribir el original, guardar
   sin sobrescribir y conservar la clave devuelta por el storage.
4. Releer tamaño y digest y publicar bajo bloqueo solo si el token sigue vigente.

Los originales viven en `PRIVATE_STORAGE_ROOT/documents/`; los temporales, en
`document-temporary/`. No hay ruta pública. Repetir contenido comprueba también
tamaño y bytes, reutiliza el registro y conserva sus primeros metadatos. Otra
cuenta obtiene una copia propia. Un fallo después de reservar conserva la
inconsistencia para diagnóstico; una reserva vigente no permite otro envío.

El [comando de recuperación](../development/documents.md) diagnostica sin cambios
por defecto. Su modalidad explícita recupera un original íntegro de un intento
validado vencido o libera la reserva incompleta. Comprueba de nuevo estado y token
bajo bloqueo, sin actuar sobre intentos vigentes ni borrar archivos. Un intento
antiguo no puede publicar sobre el vigente o un documento guardado. Las descargas
comprueban tamaño y SHA-256 antes de entregar bytes; la pérdida de acceso no
elimina el registro.

## Coordinación de interfaz y evidencia

[`DocumentsPage`](../../src/frontend/src/features/documents/DocumentsPage.tsx)
se monta solo con sesión comprobada y se identifica por cuenta y ubicación.
Al retirar la vista se abortan lecturas y se descartan resultados tardíos.
La escritura usa `useAccess.privateWrite`; bloqueo, CSRF y reconciliación de
sesión continúan en el coordinador existente. No se guardan metadatos o archivos
en URL, historial o almacenamiento web.

El borrador del formulario usa `useDocumentUpload`, identificado por cuenta y
ubicación, junto al coordinador de acceso. El usuario puede arrastrar un
original al recuadro o usar el selector de archivos. El nombre aparece en el
recuadro y el envío se inicia al pulsar «Guardar documento» con los metadatos
requeridos. Si se sueltan varios archivos, es necesario seleccionar uno de nuevo.

Si el selector nativo devuelve el foco antes de entregar el archivo, la
comprobación de sesión retira la vista y conserva en memoria esa selección en
curso y sus metadatos hasta comprobar la misma cuenta. Un listener directo del
input recibe el `change` aunque el formulario se haya desmontado. El nuevo
formulario recupera la selección solo con la cuenta y ubicación originales
comprobadas. Se descarta ante otra cuenta, sesión denegada, error de
comprobación, navegación, ocultación o abandono.

Al arrastrar un archivo, la ventana puede recuperar el foco justo antes o
después de soltarlo. Si la comprobación ya retiró el formulario, se recibe la
entrega únicamente en el área que ocupaba el recuadro. La selección y los
metadatos reaparecen al comprobar la misma cuenta y ubicación. El formulario
se retira durante la comprobación en ambos casos.


Ante un resultado incierto, el formulario bloquea otro envío y ofrece consultar
el listado; el usuario puede volver después a cargar explícitamente. No hay
reenvíos automáticos. Una descarga comprueba estado, tipo y tamaño, y solo una
vista vigente genera la URL de Blob; la libera al terminar o desmontarse.
El cliente comparte la interpretación de errores HTTP con los consumidores JSON,
conservando su contrato.

[Las tareas](../../spec/features/FEAT-009-documentos-personales/tasks.md#13-evidencia-de-implementación--2026-11-07)
registran 163 pruebas backend, 109 frontend, controles, copia limpia, concurrencia,
recuperación, recreación de servicios y recorrido real a 360/1280 px. Las
[capturas](../evidence/FEAT-009/README.md) distinguen API real y fallos controlados.
Windows y la matriz real de navegadores/teléfonos siguen diferidos. El usuario
aprobó la revisión final y cerró la feature el 2026-11-07; registro en
[tareas, sección 16](../../spec/features/FEAT-009-documentos-personales/tasks.md#16-revisión-final-y-cierre--2026-11-07).

## Relación con Compartición

Los endpoints anteriores siguen limitados al titular. `delivery.py` concentra
apertura, comprobación de integridad y respuesta adjunta para contextos previamente
autorizados. Compartición revalida además el permiso tras la E/S y cierra el
archivo ante rechazo. Sus recibidos no se mezclan con documentos propios ni
habilitan procesamiento; [contratos y recuperación](sharing.md).
