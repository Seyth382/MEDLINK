"""Subproceso acotado: inspección estructural, sin extraer valores de salud."""

import json
import resource
import sys


def main(path):
    resource.setrlimit(resource.RLIMIT_AS, (512 * 1024 * 1024,) * 2)
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
    from pypdf import PdfReader
    from pypdf.generic import ContentStream

    reader = PdfReader(path, strict=True)
    pages = []
    for page in reader.pages:
        content = page.get_contents()
        # Un ContentStream válido puede ser un diccionario vacío (bool falso).
        operations = (
            ContentStream(content, reader).operations if content is not None else []
        )
        pages.append(
            {
                "text_operations": sum(
                    op in {b"Tj", b"TJ", b"'", b'"'} for _, op in operations
                ),
                "images": len(page.images),
            }
        )
    print(json.dumps(pages))


if __name__ == "__main__":
    main(sys.argv[1])
