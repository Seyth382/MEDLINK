# FEAT-022 — Evidencia de Exámenes

Comprobaciones del 2026-11-23, exclusivamente con cuentas y documentos ficticios.

## Backend

- Pasan las seis pruebas temáticas de `apps/health/tests/test_exams.py` en
  PostgreSQL aislado del proyecto Compose `medlink-feat022`: selección propia,
  categorías y guardado, confirmación, pertenencia múltiple, vínculos cruzados,
  recuentos y páginas, métodos de escritura rechazados, sesión real e inactividad,
  original no consultado y una consulta de colección. La prueba concurrente usa
  otra conexión para renombrar y quitar un vínculo después del SELECT; la respuesta
  conserva el estado anterior completo y la siguiente lectura refleja el nuevo.
- Ruff, formato Python y Django check pasaron. `makemigrations --check --dry-run`
  devuelve «No changes detected». No se aplican migraciones de esta feature.
- Una ejecución inicial detectó un fixture compartido incompleto (`granted_at`
  y referencias obligatorias), corregido; la suite temática final ampliada pasa 6/6, incluyendo error de base de datos sin vacío falso.
- La suite backend general inicial terminó con **637 correctas y 1 fallida**
  en 1166,73 s. El único fallo fue el fixture citado, corregido durante esa
  ejecución y verificado después con 6/6 pruebas temáticas. No se repitió la
  suite general completa sobre el estado final; se conservan ambos resultados.
  Una segunda ejecución temática que compartía esa base se detuvo y se trasladó
  a un proyecto separado para evitar interferencia.

Comando temático final:

```sh
docker compose -p medlink-feat022 --profile test run --rm tests sh -c 'ruff format apps/health/tests/test_exams.py && ruff check . && pytest apps/health/tests/test_exams.py -q'
```

## Frontend

Lint, formato y tipos pasaron. La primera suite sin límite de workers tuvo
fallos de tiempos de espera y se interrumpió. La repetición con dos workers
terminó con 335 pruebas correctas y 12 fallidas, con tiempos de espera en varias
pantallas. Se pausó temporalmente la suite backend propia para repetir Vitest
en serie, sin modificar tiempos de espera ni pruebas de producto. El resultado
serial terminó con 346/347 correctas; el único fallo era la expectativa previa
que impedía el enlace Exámenes del menú. Se actualizó al comportamiento aprobado.
Una opción de consulta no admitida en Testing Library fue detectada por tipos
y retirada. El control final pasó lint, formato, tipos y build, y 22/22 pruebas
afectadas: 13 de Exámenes y 9 del dashboard. Incluyen cambio entre cuentas con
respuesta tardía, asociaciones múltiples y página inválida del servidor. Los
otros 16 archivos habían pasado en la regresión serial.

```sh
docker compose exec frontend sh -c 'pnpm exec vitest run --maxWorkers=1 && pnpm build'
```

## Navegador

[Mediciones de Chromium 158.0.8127.18](browser.json), cuatro recorridos en
`medlink-feat021-browser`, entorno aislado ya existente de datos ficticios.
Puertos 5186 (desarrollo) y 4186 (preview), con base y originales propios.
Se prepararon 24 exámenes ficticios adicionales, hasta 26 propios, con cero
o dos tratamientos y nombres largos dentro del límite de 100 caracteres.

Se comprobaron Inicio → Exámenes, enlaces directos, recarga, Atrás,
paginación por teclado, detalle de tratamiento, detalle documental y descarga
real del original ficticio. Cuatro mediciones a 360/1280 px no presentan
ancho horizontal excedido. La nueva sesión de preview conserva los vínculos.
El recorrido adicional quitó una asociación mediante la API vigente, comprobó
la nueva consulta y restauró el vínculo; una segunda cuenta no recibió el
examen propio del titular al manipular parámetros.

Capturas inspeccionadas visualmente:

- [Desarrollo móvil](examenes-dev-360.png).
- [Preview escritorio](examenes-preview-1280.png).
- [Desarrollo escritorio](examenes-dev-1280.png).
- [Preview móvil](examenes-preview-360.png).

El primer intento de navegador señaló un ejecutable ausente; se utilizó el
Chromium ya disponible en el equipo. Se corrigió el selector del ensayo para
usar el botón existente «Descargar original». No implicó cambios del producto.
La preparación inicial del nombre de tratamiento superaba 100 caracteres y fue
rechazada; se corrigió el dato ficticio. El ensayo final completó los recorridos.

## Límites

No se acredita la matriz diferida de dispositivos/navegadores reales. Las
pruebas unitarias no sustituyen la inspección visual. Revisión técnica del código
completada sin hallazgos, con seguimiento tras el resultado general. La
regresión de cierre abarcó los módulos afectados. La revisión final y el
cierre se aprobaron el 2026-11-28. [Resultados de cierre](../FEAT-023/README.md#regresión-de-cierre-de-feat-022-y-feat-023).
