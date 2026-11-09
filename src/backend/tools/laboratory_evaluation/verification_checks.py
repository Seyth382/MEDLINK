"""Regresiones de identidad, procedencia y abstención; sin Django ni base de datos."""

import copy
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from .common import DATASET, ROOT, digest, local_path, read_json
from .generate import generate
from .verify import child, reference, verify


class VerificationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "dataset"
        shutil.copytree(DATASET, self.root)

    def write(self, relative, data):
        (self.root / relative).write_text(json.dumps(data), encoding="utf-8")

    def test_reviewed_dataset_passes_real_inspection(self):
        verify(self.root)

    def test_modified_original_is_rejected(self):
        path = self.root / "files/LAB-01.pdf"
        path.write_bytes(path.read_bytes() + b"changed")
        with self.assertRaisesRegex(ValueError, "Archivo modificado"):
            verify(self.root)

    def test_modified_reference_is_rejected(self):
        path = self.root / "references/LAB-01.json"
        path.write_text(path.read_text() + " ")
        with self.assertRaisesRegex(ValueError, "Referencia modificada"):
            verify(self.root)

    def test_updating_catalog_does_not_renew_visual_review(self):
        catalog = read_json(self.root / "catalog.json")
        catalog["cases"][0]["purpose"] = "Contenido cambiado"
        self.write("catalog.json", catalog)
        with self.assertRaisesRegex(ValueError, "Revisión visual invalidada"):
            verify(self.root)

    def test_duplicate_and_missing_cases_are_rejected(self):
        for mode in ("duplicate", "missing"):
            with self.subTest(mode=mode):
                catalog = read_json(DATASET / "catalog.json")
                if mode == "duplicate":
                    catalog["cases"][1] = catalog["cases"][0]
                else:
                    catalog["cases"].pop()
                self.write("catalog.json", catalog)
                with self.assertRaisesRegex(ValueError, "Casos faltantes"):
                    verify(self.root)

    def test_wrong_dataset_version_is_rejected(self):
        catalog = read_json(self.root / "catalog.json")
        catalog["dataset_version"] = "2.0.0"
        self.write("catalog.json", catalog)
        with self.assertRaisesRegex(ValueError, "Versión de catálogo"):
            verify(self.root)

    def test_absence_cannot_carry_an_invented_value(self):
        case = read_json(DATASET / "catalog.json")["cases"][6]
        ref = read_json(DATASET / case["reference"])
        ref["rows"][0]["fields"]["unit"]["text"] = "mg/dL"
        with self.assertRaisesRegex(ValueError, "Valor sin soporte"):
            reference(ref, case)

    def test_conflict_cannot_be_resolved_to_one_candidate(self):
        case = read_json(DATASET / "catalog.json")["cases"][11]
        ref = read_json(DATASET / case["reference"])
        ref["emission_date"]["candidates"] = ref["emission_date"]["candidates"][:1]
        with self.assertRaisesRegex(ValueError, "Conflicto sin candidatos"):
            reference(ref, case)

    def test_duplicate_rows_and_incorrect_provenance_are_rejected(self):
        case = read_json(DATASET / "catalog.json")["cases"][4]
        original = read_json(DATASET / case["reference"])
        ref = copy.deepcopy(original)
        ref["rows"][1] = copy.deepcopy(ref["rows"][0])
        with self.assertRaisesRegex(ValueError, "Fila repetida"):
            reference(ref, case)
        ref = copy.deepcopy(original)
        ref["rows"][2]["fields"]["result"]["source"]["page"] = 1
        with self.assertRaisesRegex(ValueError, "Página de campo incorrecta"):
            reference(ref, case)

    def test_generation_preserves_existing_output_and_reviewed_dataset(self):
        path = Path(self.temp.name) / "output"
        path.mkdir()
        sentinel = path / "keep.txt"
        sentinel.write_text("conservar")
        before = digest(DATASET / "catalog.json")
        with self.assertRaisesRegex(ValueError, "destino debe estar vacío"):
            generate(path)
        self.assertEqual(sentinel.read_text(), "conservar")
        with self.assertRaisesRegex(ValueError, "fuera del repositorio"):
            generate(DATASET / "files")
        self.assertEqual(digest(DATASET / "catalog.json"), before)

    def test_path_escape_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "fuera del conjunto"):
            local_path(self.root, "../outside")

    def test_timeout_kills_and_reaps_inspector(self):
        with patch("subprocess.Popen") as popen:
            process = popen.return_value
            process.communicate.side_effect = [
                subprocess.TimeoutExpired("inspector", 15),
                (b"", b""),
            ]
            process.poll.return_value = -9
            with self.assertRaisesRegex(ValueError, "15 segundos"):
                child(Path(__file__), Path("unused"))
            process.kill.assert_called_once()
            self.assertEqual(process.communicate.call_count, 2)

    def test_inspector_failure_is_not_success(self):
        path = Path(self.temp.name) / "invalid.pdf"
        path.write_bytes(b"%PDF-invalid")
        code, _ = child(ROOT / "src/backend/apps/documents/inspect_file.py", path)
        self.assertNotEqual(code, 12)


if __name__ == "__main__":
    unittest.main()
