import unittest

from extractor.structure import calendar, structure


def page(lines):
    tokens = []
    for y, cells in enumerate(lines, 1):
        for index, (x, text) in enumerate(cells):
            tokens.append(
                {
                    "id": f"t{y}-{index}",
                    "text": text,
                    "box": [x, y * 20, x + 40, y * 20 + 10],
                }
            )
    return {"page": 1, "route": "direct", "width": 600, "regions": tokens}


class StructureTests(unittest.TestCase):
    def test_table_keeps_repeated_rows_and_literal_values(self):
        data = structure(
            [
                page(
                    [
                        [(10, "Fecha de emisión: 14 de octubre de 2026")],
                        [
                            (10, "Determinación"),
                            (200, "Resultado"),
                            (350, "Unidad"),
                            (450, "Referencia"),
                        ],
                        [(10, "Analito X"), (200, "0,80"), (350, "mg/dL")],
                        [(10, "Analito X"), (200, ">5.0"), (450, "<4")],
                    ]
                )
            ]
        )
        self.assertEqual(len(data["rows"]), 2)
        self.assertEqual(data["rows"][0]["fields"]["result"]["text"], "0,80")
        self.assertEqual(data["rows"][0]["fields"]["reference"]["state"], "absent")
        self.assertEqual(data["rows"][1]["fields"]["unit"]["state"], "absent")
        self.assertEqual(data["emission_date"]["normalized"], "2026-10-14")

    def test_sample_date_does_not_become_emission(self):
        result = structure([page([[(10, "Fecha de muestra: 12 de octubre de 2026")]])])
        self.assertEqual(result["emission_date"]["state"], "absent")

    def test_conflicting_explicit_dates_remain_candidates(self):
        result = structure(
            [
                page(
                    [
                        [(10, "Fecha de emisión: 14 de octubre de 2026")],
                        [(10, "Fecha de emisión: 15 de octubre de 2026")],
                        [
                            (10, "Determinación"),
                            (200, "Resultado"),
                            (350, "Unidad"),
                            (450, "Referencia"),
                        ],
                        [(10, "Analito X"), (200, "0")],
                    ]
                )
            ]
        )
        self.assertEqual(result["state"], "date_conflict")
        self.assertIsNone(result["emission_date"]["text"])
        self.assertEqual(len(result["emission_date"]["candidates"]), 2)

    def test_negative_content_states(self):
        self.assertEqual(
            structure([page([[(10, "Sin datos")]])])["state"], "no_content"
        )
        self.assertEqual(structure([page([[(10, "Receta")]])])["state"], "out_of_scope")
        unreadable = page([[(10, "Fragmentos")]])
        unreadable["route"] = "ocr"
        self.assertEqual(structure([unreadable])["state"], "unreadable")

    def test_invalid_calendar_not_invented(self):
        self.assertIsNone(calendar("Fecha de emisión: 31 de febrero de 2026"))


if __name__ == "__main__":
    unittest.main()
