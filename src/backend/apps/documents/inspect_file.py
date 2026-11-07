"""Inspección sin Django, con límites Linux y salida por código de retorno."""

import logging
import resource
import sys
import warnings

MEMORY_BYTES = 512 * 1024 * 1024
MAX_PIXELS = 40_000_000
MAX_PAGES = 300


def inspect_image(path):
    from PIL import Image, ImageFile

    Image.MAX_IMAGE_PIXELS = None  # Se comprueban dimensiones antes de decodificar.
    ImageFile.LOAD_TRUNCATED_IMAGES = False
    with Image.open(path, formats=["JPEG", "PNG"]) as image:
        if image.width * image.height > MAX_PIXELS:
            return 23
        kind = image.format
        image.verify()
    with Image.open(path, formats=["JPEG", "PNG"]) as image:
        for frame in range(getattr(image, "n_frames", 1)):
            image.seek(frame)
            if image.width * image.height > MAX_PIXELS:
                return 23
            image.load()
    return 10 if kind == "JPEG" else 11


def inspect_pdf(path):
    from pypdf import PdfReader
    from pypdf.generic import (
        ArrayObject,
        DictionaryObject,
        IndirectObject,
        StreamObject,
    )

    with open(path, "rb") as file:
        reader = PdfReader(file, strict=True)
        if reader.is_encrypted:
            return 22
        pages = reader.pages
        if not 0 < len(pages) <= MAX_PAGES:
            return 24
        # Fuerza objetos diferidos y flujos alcanzables, sin extraer texto o reescribir.
        stack = [reader.trailer, *pages]
        seen = set()
        while stack:
            obj = stack.pop()
            if isinstance(obj, IndirectObject):
                key = (obj.idnum, obj.generation)
                if key in seen:
                    continue
                seen.add(key)
                obj = obj.get_object()
                if obj is None:
                    return 20
            else:
                key = id(obj)
                if key in seen:
                    continue
                seen.add(key)
            if isinstance(obj, StreamObject):
                obj.get_data()
            if isinstance(obj, DictionaryObject):
                stack.extend(obj.values())
            elif isinstance(obj, ArrayObject):
                stack.extend(obj)
    return 12


def main(path):
    resource.setrlimit(resource.RLIMIT_AS, (MEMORY_BYTES, MEMORY_BYTES))
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))

    class RejectParserWarning(logging.Handler):
        def emit(self, record):
            raise ValueError("parser_warning")

    logging.basicConfig(handlers=[RejectParserWarning()], level=logging.WARNING)
    warnings.simplefilter("error")
    try:
        with open(path, "rb") as file:
            signature = file.read(8)
        if signature.startswith(b"%PDF-"):
            return inspect_pdf(path)
        if signature.startswith(b"\xff\xd8") or signature == b"\x89PNG\r\n\x1a\n":
            return inspect_image(path)
        return 20
    except MemoryError:
        return 25
    except Exception:
        # El límite del proceso es la frontera de errores del parser. Nunca se emiten
        # sus excepciones (pueden incluir contenido o metadatos del documento).
        return 20


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
