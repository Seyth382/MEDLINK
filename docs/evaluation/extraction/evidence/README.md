# Evidencia compactada de FEAT-011

Compactación autorizada por el usuario el 2026-11-09 con «compactemos».
Los resultados y la aprobación de la feature se conservan sin cambios.

[Archivo ZIP completo](FEAT-011-20261109.zip) · [Manifiesto de integridad](manifest.json)

El ZIP conserva **2.008 archivos de ejecuciones** y cinco documentos previos a
compactar (2.013 miembros en total), byte a byte. Ocupa 4,910,340 bytes
frente a 15,376,731 bytes de contenido original. Los hashes SHA-256
individuales, tamaños y origen de cada resumen están en el manifiesto. Se
comprobaron CRC, todos los hashes, reconstrucción determinista del ZIP y una
restauración completa en un temporal vacío.

SHA-256 del ZIP:

```text
f924e4fe5a86180d18a6426798a5f2f716c204343e46de284393b6f8d4a4dd33
```

Los 35 JSON de `summaries/` son copias idénticas a miembros del ZIP: permiten
leer informes, manifiestos y aprobaciones desde el repositorio. Sus rutas de
predicciones y lecturas crudas describen el árbol archivado; para inspeccionarlas
se restaura el ZIP. El manifiesto vincula cada resumen con su miembro y hash.
Las carpetas `runs/` descomprimidas se mantienen locales y están ignoradas por
Git; las nuevas ejecuciones tampoco agregan cientos de archivos al diff.
La conservación versionable se apoya en este ZIP y sus hashes, no en la caché local.
Para conservar una ejecución posterior, preparar un paquete nuevo con su
manifiesto e índice; mantener este paquete cerrado sin sobrescribirlo.

## Restaurar y verificar

Desde la raíz del repositorio, con Python 3 de la biblioteca estándar:

```sh
python3 -m zipfile -t docs/evaluation/extraction/evidence/FEAT-011-20261109.zip
```

Para restaurar en macOS/Linux, usar un destino nuevo. El `mkdir` sin `-p`
impide continuar si ya existe:

```sh
mkdir /private/tmp/medlink-feat011-evidence && python3 -m zipfile -e docs/evaluation/extraction/evidence/FEAT-011-20261109.zip /private/tmp/medlink-feat011-evidence
```

Se recuperan `runs/<identificador>/` y `snapshots-before-compaction/`, con
nombres y contenidos originales. Este último directorio conserva los cinco
textos anteriores como instantáneas para auditoría; los enlaces de uso actual
están en la documentación del repositorio. No extraer sobre evidencia existente.
Los informes restaurados son evidencia cerrada: para otra comparación seguir
el procedimiento de copia derivada, sin sobrescribirlos.

Para verificar también SHA-256 del paquete y de los archivos restaurados:

```sh
python3 - <<'VERIFY'
import hashlib
import json
from pathlib import Path

base = Path('docs/evaluation/extraction/evidence')
manifest = json.loads((base / 'manifest.json').read_text())
archive = base / manifest['archive']
assert hashlib.sha256(archive.read_bytes()).hexdigest() == manifest['archive_sha256']
restored = Path('/private/tmp/medlink-feat011-evidence')
for name, record in manifest['files'].items():
    file = restored / name
    assert file.stat().st_size == record['bytes'], name
    assert hashlib.sha256(file.read_bytes()).hexdigest() == record['sha256'], name
print('Archivo y 2013 miembros verificados')
VERIFY
```

No se requiere OCR, Docker, cuentas ni red para recuperar e inspeccionar la
evidencia. Las instrucciones de procesamiento siguen en la [guía](../README.md).

## Contenido por ejecución

| Identificador | Archivos archivados | Contenido |
|---|---:|---|
| [20261109T123400Z-09ed30ee](#20261109t123400z-09ed30ee) | 538 | Corrida inicial local-v1, conservada y sustituida. |
| [20261109T124007Z-4bb07fab](#20261109t124007z-4bb07fab) | 672 | Corrida local-v2 y comparación provisional. |
| [20261109T124007Z-4bb07fab-human-review-01](#20261109t124007z-4bb07fab-human-review-01) | 673 | Revisión humana confirmada y evaluación final; mismos 72 intentos. |
| [preflight-045d51a5](#preflight-045d51a5) | 39 | Preparación: fallo de parámetros RapidOCR conservado. |
| [preflight-b00bcd39](#preflight-b00bcd39) | 4 | Preparación: comprobación inicial de interfaces conservada. |
| [preflight-c3beb266](#preflight-c3beb266) | 41 | Controles reales finales correctos, local-v2. |
| [preflight-fd3201fd](#preflight-fd3201fd) | 41 | Controles reales correctos previos, local-v1. |

## 20261109T123400Z-09ed30ee

Corrida inicial local-v1, conservada y sustituida.

- [completed.json](summaries/20261109T123400Z-09ed30ee/completed.json)
- [manifest.json](summaries/20261109T123400Z-09ed30ee/manifest.json)
- [probe/probe.json](summaries/20261109T123400Z-09ed30ee/probe/probe.json)
- [superseded.json](summaries/20261109T123400Z-09ed30ee/superseded.json)

Las predicciones, lecturas crudas, capturas y mapas de esta ejecución se
recuperan del ZIP con el procedimiento anterior.

## 20261109T124007Z-4bb07fab

Corrida local-v2 y comparación provisional.

- [comparison.json](summaries/20261109T124007Z-4bb07fab/comparison.json)
- [completed.json](summaries/20261109T124007Z-4bb07fab/completed.json)
- [evaluation-provisional.json](summaries/20261109T124007Z-4bb07fab/evaluation-provisional.json)
- [integrity-audit.json](summaries/20261109T124007Z-4bb07fab/integrity-audit.json)
- [manifest.json](summaries/20261109T124007Z-4bb07fab/manifest.json)
- [probe/probe.json](summaries/20261109T124007Z-4bb07fab/probe/probe.json)
- [rapidocr/report-1.json](summaries/20261109T124007Z-4bb07fab/rapidocr/report-1.json)
- [rapidocr/report-2.json](summaries/20261109T124007Z-4bb07fab/rapidocr/report-2.json)
- [rapidocr/report-3.json](summaries/20261109T124007Z-4bb07fab/rapidocr/report-3.json)
- [tesseract/report-1.json](summaries/20261109T124007Z-4bb07fab/tesseract/report-1.json)
- [tesseract/report-2.json](summaries/20261109T124007Z-4bb07fab/tesseract/report-2.json)
- [tesseract/report-3.json](summaries/20261109T124007Z-4bb07fab/tesseract/report-3.json)

Las predicciones, lecturas crudas, capturas y mapas de esta ejecución se
recuperan del ZIP con el procedimiento anterior.

## 20261109T124007Z-4bb07fab-human-review-01

Revisión humana confirmada y evaluación final; mismos 72 intentos.

- [comparison.json](summaries/20261109T124007Z-4bb07fab-human-review-01/comparison.json)
- [completed.json](summaries/20261109T124007Z-4bb07fab-human-review-01/completed.json)
- [evaluation-final.json](summaries/20261109T124007Z-4bb07fab-human-review-01/evaluation-final.json)
- [final-validation.json](summaries/20261109T124007Z-4bb07fab-human-review-01/final-validation.json)
- [human-approval.json](summaries/20261109T124007Z-4bb07fab-human-review-01/human-approval.json)
- [probe/probe.json](summaries/20261109T124007Z-4bb07fab-human-review-01/probe/probe.json)
- [rapidocr/report-1.json](summaries/20261109T124007Z-4bb07fab-human-review-01/rapidocr/report-1.json)
- [rapidocr/report-2.json](summaries/20261109T124007Z-4bb07fab-human-review-01/rapidocr/report-2.json)
- [rapidocr/report-3.json](summaries/20261109T124007Z-4bb07fab-human-review-01/rapidocr/report-3.json)
- [review-state.json](summaries/20261109T124007Z-4bb07fab-human-review-01/review-state.json)
- [tesseract/report-1.json](summaries/20261109T124007Z-4bb07fab-human-review-01/tesseract/report-1.json)
- [tesseract/report-2.json](summaries/20261109T124007Z-4bb07fab-human-review-01/tesseract/report-2.json)
- [tesseract/report-3.json](summaries/20261109T124007Z-4bb07fab-human-review-01/tesseract/report-3.json)

Las predicciones, lecturas crudas, capturas y mapas de esta ejecución se
recuperan del ZIP con el procedimiento anterior.

## preflight-045d51a5

Preparación: fallo de parámetros RapidOCR conservado.

- [probe/probe.json](summaries/preflight-045d51a5/probe/probe.json)

Las predicciones, lecturas crudas, capturas y mapas de esta ejecución se
recuperan del ZIP con el procedimiento anterior.

## preflight-b00bcd39

Preparación: comprobación inicial de interfaces conservada.

- [probe/probe.json](summaries/preflight-b00bcd39/probe/probe.json)

Las predicciones, lecturas crudas, capturas y mapas de esta ejecución se
recuperan del ZIP con el procedimiento anterior.

## preflight-c3beb266

Controles reales finales correctos, local-v2.

- [checks.json](summaries/preflight-c3beb266/checks.json)
- [probe/probe.json](summaries/preflight-c3beb266/probe/probe.json)

Las predicciones, lecturas crudas, capturas y mapas de esta ejecución se
recuperan del ZIP con el procedimiento anterior.

## preflight-fd3201fd

Controles reales correctos previos, local-v1.

- [checks.json](summaries/preflight-fd3201fd/checks.json)
- [probe/probe.json](summaries/preflight-fd3201fd/probe/probe.json)

Las predicciones, lecturas crudas, capturas y mapas de esta ejecución se
recuperan del ZIP con el procedimiento anterior.
