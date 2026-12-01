# FEAT-024 — Evidencia de Medicamentos por tratamiento

Verificación del 2026-11-30 con cuentas y datos ficticios.

## Backend

Pasaron las 653 pruebas de backend con PostgreSQL aislado, incluidas las
cinco de Medicamentos. Cubren la titularidad de ambos recursos, sesión, CSRF,
duplicados, recuperación, concurrencia, paginación y datos anteriores.
Ruff, formato, comprobación de Django con PostgreSQL y
`makemigrations --check --dry-run` pasaron. La migración
`health.0007_treatment_medication` crea la tabla de medicamentos. El ensayo
aplicó esta migración en un PostgreSQL aislado. También se aplicó explícitamente
en el desarrollo local, donde pasó `migrate --check`. La ruta de Medicamentos
y la consulta de sesión sin autenticar respondieron 200 a través de Vite.

La primera ejecución temática pasó cuatro casos y detectó un error en el
fixture del quinto. El fixture intentaba sustituir una declaración previa por
«No» sin confirmar el retiro que exige el perfil. La prueba ahora corrige la
declaración usando el ID guardado para comprobar la independencia de ambas
escrituras.

```sh
docker compose --profile test run --rm tests sh -c 'ruff check . && ruff format --check . && python manage.py check --database default && python manage.py makemigrations --check --dry-run && pytest -q'
```

## Frontend

Pasaron 371 pruebas de 18 archivos, lint, formato, tipos y build. Se cubren
la entrada desde el menú y la tarjeta de Inicio, lista y selector paginados,
alta, edición, foco, fallos, cambio de cuenta y recuperación sin duplicados.
Las pruebas incluyen los nombres con espacios Unicode y las regresiones de
Exámenes, Historial, Inicio y perfil. Se actualizó el extremo del ciclo de
teclado en una prueba del menú, que desde este cambio termina en Medicamentos.

```sh
docker compose exec -T frontend sh -c 'pnpm lint && pnpm format:check && pnpm typecheck && pnpm test --maxWorkers=1 && pnpm build'
```

## Navegador

Chromium 158.0.8127.18 sobre la instancia aislada `medlink-feat024` con dos
cuentas ficticias. El recorrido comprobó Inicio, acceso por teclado, alta y
edición con cambio de tratamiento, foco devuelto a la ficha, detalle de
Historial, Atrás, recarga y navegación por el menú. Inicio mantuvo una entrada
declarada y la nueva lista solo mostró el medicamento vinculado.

La segunda cuenta abrió una lista vacía mediante la URL directa y recibió
404 al consultar el detalle privado de la otra cuenta. Desde su formulario
vacío, el enlace a Historial quedó disponible y Guardar deshabilitado. Sin
sesión, la ruta redirigió a Ingresar. El recorrido terminó sin errores de página.

Una comprobación posterior modificó la ficha mientras el formulario seguía
abierto. El siguiente guardado recibió 409. El formulario y el listado
mostraron el estado vigente, y al cancelar se devolvió el foco a «Editar
medicamento».

Tras los ajustes de la revisión técnica se repitieron dos casos en Chromium.
Se interrumpió el envío inicial del alta, la consulta de recuperación
devolvió 404 y, después de un registro concurrente, el reintento devolvió 400
por nombre repetido. El formulario permitió corregir el nombre sin salir,
conservó la clave para el reintento y usó otra con el nombre corregido. Al
registrar desde la página 2, la ficha y la confirmación aparecieron en la
primera página. La confirmación no reapareció al volver con Atrás y Adelante.
Una revalidación de sesión provocada al recuperar el foco conservó la ficha y
omitió la confirmación ya mostrada.

| Vista | Ventana (px) | Ancho del documento (px) |
| --- | ---: | ---: |
| Formulario | 360 | 360 |
| Formulario | 1280 | 1280 |
| Listado | 360 | 360 |
| Listado | 1280 | 1280 |

Se inspeccionaron las capturas con nombres largos. [Formulario en móvil](formulario-360.png)
y [listado en escritorio](listado-1280.png).

## Alcance de la verificación

El recorrido visual cubre dos tamaños de ventana en Chromium. La verificación
de fallos de escritura y concurrencia se apoya en las suites automatizadas.

## Ajuste de revisión final — 2026-11-30

La suite temática de Medicamentos pasó sus 10 casos en PostgreSQL aislado.
Incluye tratamiento nulo, unicidad en base, vínculo y desvínculo,
concurrencia de altas y ediciones, privacidad entre cuentas y conservación
de fichas y huellas de `health.0007` al aplicar `health.0008`.
La consulta de Inicio se comprobó con más de una página de fichas,
coincidencias Unicode, declaraciones largas y multilínea y estados de perfil.
La suite completa de backend pasó 658 pruebas. Ruff, formato, Django check y
`makemigrations --check --dry-run` también pasaron.

En el primer control de interfaz, dos pruebas del formulario esperaban la
lista previa en vez de esperar su recarga. Los fixtures de búsqueda y del
perfil también necesitaban responder a la nueva consulta de Medicamentos.
Se actualizaron las pruebas para esperar el resultado confirmado y reflejar
el nuevo contrato.

Pasaron las 376 pruebas de frontend, lint, formato, tipos y build. Vite mostró
un aviso de tamaño para el paquete principal de 501,26 kB minificado.

La migración `health.0008_optional_medication_treatment` también se aplicó en
desarrollo local y pasó `migrate --check`. La ruta de Medicamentos respondió
200 y el resumen sin sesión respondió 403 `session_required` a través de Vite.

El recorrido integrado usó Chromium 158.0.8127.18 en `medlink-feat024` con
cuentas ficticias. Desde Inicio, con dos nombres declarados, se abrió
Medicamentos, se guardó una ficha con «Sin tratamiento» y su total pasó de
0 a 1. La tarjeta de Inicio pasó de 2 a 3 y el nuevo medicamento apareció en
el Resumen de salud. Un segundo registro con un nombre Unicode equivalente
a uno declarado dejó dos fichas y tres nombres únicos en Inicio. Después se
vinculó y desvinculó la primera ficha y el total se mantuvo en dos.

Al recargar Inicio, la tarjeta y el resumen mostraron los mismos nombres.
Otra cuenta consultó el resumen propio vacío y recibió 404 para una ficha
ajena. El entorno con datos de la primera entrega mostró una ficha anterior
vinculada y una nueva sin tratamiento después de migrar y recargar. La prueba
visual usó la versión actualizada del cliente para esa recarga.

Ensayo adicional de compatibilidad. Chromium volvió a enviar una operación
ficticia de alta guardada por la entrega anterior y la API respondió 200 con
su vínculo original. Para comprobar la transición del cliente, el ensayo
sirvió el módulo de lista con el lector anterior de `treatment` en la
primera carga. Reprodujo el error al recibir `null` y, al recargar con el
módulo actualizado, mostró las fichas con y sin vínculo. Se reprodujo el
lector anterior en el navegador, con el resto de la aplicación actualizada.

| Vista | Ventana (px) | Ancho del documento (px) |
| --- | ---: | ---: |
| Medicamentos | 360 | 360 |
| Medicamentos | 1280 | 1280 |
| Inicio | 360 | 360 |
| Inicio | 1280 | 1280 |

[Ficha sin tratamiento en móvil](ajuste-medicamentos-360.png) y
[recuento y resumen en Inicio](ajuste-inicio-1280.png).

## Eliminación de fichas — 2026-12-01

En PostgreSQL aislado pasaron los 16 casos de Medicamentos y eliminación.
Se comprobó la reversión conjunta de la ficha y el comprobante ante un fallo
de base de datos, la repetición de comandos, las escrituras concurrentes y
la lectura del alta intercalada con el borrado. También pasó la migración
desde `health.0008` con fichas ficticias vinculadas y sin vínculo.
Ruff, formato, Django check y `makemigrations --check --dry-run` pasaron.
La suite completa pasó 664 pruebas de backend.

Los 22 casos de la pantalla de Medicamentos pasaron en Vitest. Incluyen
foco y cancelación, regreso automático desde una página retirada después
de un 503, descarte de una respuesta tardía tras navegar, y solicitudes
de escritura y lectura pendientes hasta sus respectivos plazos de 15
segundos. El reintento manual comprueba el estado con GET sin repetir el
POST. Un caso de 404 detectó que el diálogo conservaba la acción de borrar
cuando la ficha ya no estaba disponible. Se corrigió y se repitió la prueba.
Pasaron las 384 pruebas de frontend, lint, formato, tipos y build. Vite
informó un aviso de tamaño de 505,60 kB minificados para el paquete principal.

`health.0009_medication_deletion` se aplicó en la aplicación aislada y
en desarrollo local. El plan de la migración contiene una operación para
crear el modelo del comprobante. `migrate --check` pasó en desarrollo local.
Por Vite, la ruta HTML de Medicamentos respondió 200 y el resumen sin
sesión devolvió 403 `session_required`.

En Chromium 158.0.8127.18, con cuentas y fichas ficticias, se canceló por
botón y Escape sin emitir un POST. El foco volvió al control de origen.
El borrado de una ficha vinculada redujo el listado de 21 a 20.
El regreso a la primera página y el aviso se conservaron al reintentar
tras un 503 y un `invalid_page`. El resultado persistió al recargar y
el indicador de Inicio bajó de 22 a 21.
Tras retirar una ficha sin vínculo, el listado bajó a 19 e Inicio conservó
21 nombres porque el cuestionario aún declaraba un nombre equivalente. El
Resumen de salud mostró los tres nombres más recientes de las fichas
disponibles. La respuesta del cuestionario seguía visible para el titular.
Una segunda cuenta obtuvo 404 al intentar leer o escribir el comprobante
ajeno.

En un segundo recorrido se editó una ficha desde otra solicitud con la
confirmación abierta. El primer intento obtuvo 409, el diálogo mostró el
nombre vigente y requirió confirmarlo de nuevo. En ese segundo intento
Chromium perdió una respuesta 204 real y recuperó el comprobante por GET.
Un 404 simulado retiró la acción de borrar y el diálogo informó que el
resultado quedó sin confirmar.

La revisión de código encontró dos casos adicionales y se añadieron pruebas
de regresión. Ante un 403 `csrf_failed` con renovación pendiente, el plazo
de 15 segundos cancela la renovación, libera el diálogo y deja el aviso
del error sin repetir el borrado. Tras pasar automáticamente de la página
3 a la 2, salir y volver con Atrás a una página 2 retirada muestra la
página no disponible. La navegación manual descarta el regreso automático
y el aviso anterior.

| Ventana (px) | Ancho del documento (px) | Ancho del diálogo (px) |
| ---: | ---: | ---: |
| 360 | 360 | 322 |
| 1280 | 1280 | 512 |

[Confirmación en móvil](eliminacion-360.png)
y [confirmación en escritorio](eliminacion-1280.png).
