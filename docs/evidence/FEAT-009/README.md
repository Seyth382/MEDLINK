# Evidencia de FEAT-009 — 2026-11-07

Recorrido en el navegador integrado de Codex de macOS, con API Django real,
PostgreSQL y originales locales privados. Cuentas y archivos exclusivamente
ficticios. No acredita Windows, Chrome/Edge/Firefox/Safari ni teléfonos físicos.
Las medidas indicadas son píxeles CSS; se restableció el viewport al terminar.

| Capturas | Comprobación observada |
|---|---|
| `dev-empty-1280.jpg` | Vacío propio, sin exigir perfil completo. |
| `dev-upload-1280.jpg`, `dev-upload-360.jpg` | Formulario, etiquetas, ayuda y acciones. |
| `dev-saved-1280.jpg`, `dev-detail-360.jpg` | PNG guardado y detalle. La primera captura antecede al ajuste de tamaño: los archivos pequeños ahora muestran bytes/KiB en vez de redondear a 0 MiB. |
| `dev-reused-360.jpg` | Mismo PNG con título y categoría nuevos reutiliza el original y conserva sus datos. |
| `dev-saved-jpeg-360.jpg`, `dev-saved-pdf-360.jpg` | JPEG y PDF guardados. |
| `dev-list-1280.jpg`, `dev-list-360.jpg` | Orden de los tres originales iniciales. |
| `dev-invalid-1280.jpg` | Archivo ficticio inválido rechazado por backend; error asociado al archivo. |
| `preview-list-1280.jpg`, `preview-upload-1280.jpg`, `preview-upload-360.jpg` | Build servido con Vite preview. |
| `preview-long-detail-1280.jpg`, `preview-long-detail-360.jpg` | Título de 160 caracteres y nombre largo: envuelven contenido y mantienen descarga visible. |
| `preview-uncertain-360.jpg`, `preview-recovered-list-360.jpg` | Respuesta perdida después de guardar realmente; incertidumbre y recuperación mediante consulta, sin reenviar. |
| `preview-original-error-360.jpg` | Error de descarga controlado; conserva metadatos y acción para reintentar. |
| `dev-final-list-1280.jpg` | Listado final con los cinco documentos ficticios del recorrido. |

Desarrollo se comprobó en `127.0.0.1:5175`; preview normal, en `:4175`.
El puerto `:4176` usó el mismo build con proxy temporal de pruebas a `:8019`:
reenvió la carga real a Django y cerró la conexión después de leer su respuesta.
El contador del proxy registró **1 POST y 1 respuesta de guardado confirmada**;
la interfaz no mostró éxito y el documento apareció al consultar el listado.
El mismo proxy devolvió un 503 controlado solo para descarga; retirado el fallo,
se descargó el original idéntico. Es evidencia de interfaz ante fallo controlado;
la indisponibilidad/corrupción real del storage se verifica en pytest, sin mock
para los archivos de esa prueba. El proxy temporal no forma parte del producto.

Las descargas reales de PNG, JPEG y PDF se compararon con sus archivos de prueba
mediante `Buffer.compare`: los tres fueron idénticos. La descarga posterior a
recuperación también coincidió. En 360 px se comprobó `scrollWidth === 360` en
listado y detalle largo; en formulario de 1280 px, `scrollWidth === 1280`.
Tab desde título llegó a categoría a ambos anchos; Mayús+Tab volvió a título en
360 px. Los títulos recibieron foco al navegar. Detalle, Atrás, Adelante y recarga
conservaron el destino y comprobaron sesión. La lectura final de consola en la
página de desarrollo no devolvió errores/advertencias; no se extrapola a toda
la sesión ni a las respuestas de fallo deliberadas del proxy.

Antes/después de recrear PostgreSQL y backend conservando sus volúmenes se
compararon IDs, tamaños y SHA-256 de los tres documentos iniciales: idénticos.
Los dos documentos posteriores corresponden a contenido largo y respuesta perdida.
La evidencia de controles, copia limpia, pruebas y revisión técnica se registra
en [tasks.md](../../../spec/features/FEAT-009-documentos-personales/tasks.md#13-evidencia-de-implementación--2026-11-07).
