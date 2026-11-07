# Diagnóstico y recuperación de documentos

El [módulo](../modules/documents.md) describe estados y contrato. Ejecutar sobre
el entorno local configurado y migrado, con base y almacenamiento correctos.
Los comandos no aplican migraciones ni ejecutan borrados.

```sh
docker compose exec backend python manage.py check_documents
docker compose exec backend python manage.py check_documents --reconcile
```

La primera modalidad solo consulta registros y filesystem, sin crear directorios,
publicar documentos o liberar reservas. La segunda actúa únicamente sobre
intentos reservados cuyo plazo de 300 segundos venció. No hay servicio periódico.
Un reenvío explícito también puede reconciliar el intento vencido del mismo
contenido antes de reservar de nuevo.

| Salida técnica | Significado y tratamiento |
|---|---|
| `attempt UUID expired` | Reserva vencida; revisar con la modalidad explícita. |
| `attempt UUID recovered` | Se publicó el original íntegro, ya validado, del intento vencido. Consultar listado y descargar. |
| `attempt UUID released` | El original no está íntegro/disponible; la reserva se libera para un reenvío explícito. No se borra el archivo residual. |
| `attempt UUID unchanged` | El estado o token cambió concurrentemente; el comando no lo sustituye. |
| `document UUID original_unavailable` | Original guardado inaccesible o con integridad distinta. Restituir el acceso al mismo original; conservar los metadatos. |
| `temporary TOKEN orphan_candidate` | Temporal de recepción con antigüedad superior a 300 segundos. Es candidato, no garantía de que la recepción terminó. |
| `object TOKEN unreferenced` | Archivo sin referencia registrada. Revisar antes de cualquier tratamiento manual. |

UUID y TOKEN son identificadores técnicos. El comando no imprime título, nombre
original, ruta ni contenido. Sin incidencias no imprime filas. Si PostgreSQL o
el volumen no están disponibles, resolver primero esa infraestructura; no
interpretar un fallo de ejecución como diagnóstico sin incidencias.

La retirada de residuos tras interrupción requiere detener o comprobar los
escritores activos, ejecutar diagnóstico/reconciliación y relacionar las claves
con todos los documentos e intentos. En esta entrega solo se detectan: se
conservan para inspección. Cualquier borrado manual necesita alcance y
autorización explícitos; no hay comando de limpieza ni política de retención
implementada. Nunca retirar originales confirmados para resolver una reserva.

Las pruebas crean sus fixtures en recursos aislados; no usar documentos reales.
Para repetir la evidencia de recuperación con los casos controlados:

```sh
docker compose --profile test run --rm tests pytest apps/documents -q
```

Esta suite prepara su propia base y temporales. Invocar un comando de gestión
contra `medlink_tests` requiere migrarla previamente: pytest-django utiliza otra
base `test_medlink_tests` y no migra la base principal del servicio de pruebas.
La evidencia de comando con fallos, expiración y concurrencia está en sus tests;
la de operación y copia limpia, en las
[tareas](../../spec/features/FEAT-009-documentos-personales/tasks.md#13-evidencia-de-implementación--2026-11-07).

La reproducción de persistencia utiliza `docker compose up -d --force-recreate`
conservando los volúmenes. Registrar antes y después los IDs, tamaños y digest de
archivos ficticios y comprobar sus descargas. No usar `down -v` o `--volumes`.
Los volúmenes locales no constituyen respaldo ni una estrategia de producción.
