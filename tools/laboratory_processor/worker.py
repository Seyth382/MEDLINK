"""Un proceso nuevo por entrada; ningún contenido se escribe en logs."""

import errno
import sys
from pathlib import Path


def main():
    from contract import read_json, validate_output
    from extractor.readers import read_document
    from extractor.structure import structure
    from limits import ResourceLimit, write_json

    try:
        out = Path("/tmp/output")
        pages = read_document(
            Path(sys.argv[1]), "rapidocr", read_json("/tool/config.json"), out
        )
        write_json(out / "prediction.json", validate_output(structure(pages)))
    except ResourceLimit:
        return 3
    except OSError as exc:
        return 3 if exc.errno == errno.ENOSPC else 2
    except Exception:
        # Frontera del proceso aislado: el supervisor publica solo un código técnico.
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
