import copy
import unittest

from compare import decision, evaluate
from contract import validate_output


def fixture():
    fields = {}
    expected_fields = {}
    tokens = []
    for index, name in enumerate(("analyte", "result", "unit", "reference")):
        text = ("Analito", "0,80", "mg/dL", "0,50 - 1,20")[index]
        rid = f"t{index}"
        tokens.append(
            {"id": rid, "text": text, "box": [index * 20, 20, index * 20 + 10, 30]}
        )
        fields[name] = {
            "state": "present",
            "text": text,
            "normalized": None,
            "region_ids": [rid],
            "candidates": [],
        }
        expected_fields[name] = {
            "state": "present",
            "text": text,
            "normalized": None,
            "candidates": [],
        }
    absent = {
        "state": "absent",
        "text": None,
        "normalized": None,
        "region_ids": [],
        "candidates": [],
    }
    pred = {
        "schema_version": 1,
        "execution_status": "completed",
        "state": "readable",
        "pages": [
            {
                "page": 1,
                "route": "direct",
                "width": 100,
                "height": 100,
                "scale": 1,
                "raw_path": "raw.json",
                "regions": tokens,
            }
        ],
        "rows": [{"id": "r1", "page": 1, "fields": fields}],
        "emission_date": absent,
    }
    reference = {
        "state": "readable",
        "emission_date": copy.deepcopy(absent),
        "rows": [{"id": "e1", "page": 1, "fields": expected_fields}],
    }
    mapping = {
        "reviewer": "Prueba controlada",
        "reviewed_at": "2026-11-09",
        "review_status": "reviewed",
        "date_provenance": True,
        "pairs": [
            {"predicted": "r1", "expected": "e1", "correct_columns": list(fields)}
        ],
        "duplicates": {},
    }
    return reference, pred, mapping, {"status": "completed"}


class ComparisonTests(unittest.TestCase):
    def conflict_fixture(self):
        ref, pred, mapping, execution = fixture()
        candidates = []
        for index, day in enumerate((14, 15)):
            text = f"Fecha de emisión: {day} de octubre de 2026"
            rid = f"date-{index}"
            pred["pages"][0]["regions"].append(
                {"id": rid, "text": text, "box": [0, index * 10, 99, index * 10 + 5]}
            )
            candidates.append(
                {
                    "state": "present",
                    "text": text,
                    "normalized": f"2026-10-{day}",
                    "region_ids": [rid],
                    "candidates": [],
                }
            )
        date = {
            "state": "ambiguous",
            "text": None,
            "normalized": None,
            "region_ids": [],
            "candidates": candidates,
        }
        ref["emission_date"] = copy.deepcopy(date)
        pred["emission_date"] = date
        ref["state"] = pred["state"] = "date_conflict"
        return ref, pred, mapping, execution

    def test_conflict_candidates_not_counted_as_values(self):
        result = evaluate(*self.conflict_fixture())
        self.assertTrue(result["strict_match"])
        self.assertEqual(result["fields"]["expected"], 4)
        self.assertEqual(result["fields"]["produced"], 4)

    def test_swapped_candidate_normalizations_fail_ambiguity(self):
        ref, pred, mapping, execution = self.conflict_fixture()
        candidates = pred["emission_date"]["candidates"]
        candidates[0]["normalized"], candidates[1]["normalized"] = (
            candidates[1]["normalized"],
            candidates[0]["normalized"],
        )
        result = evaluate(ref, pred, mapping, execution)
        self.assertFalse(result["strict_match"])
        self.assertFalse(result["ambiguity_fidelity"])

    def test_choosing_conflicting_date_adds_unbacked_value(self):
        ref, pred, mapping, execution = self.conflict_fixture()
        pred["emission_date"] = pred["emission_date"]["candidates"][0]
        result = evaluate(ref, pred, mapping, execution)
        self.assertEqual(result["fields"]["additional"], 1)
        self.assertFalse(result["ambiguity_fidelity"])
        self.assertFalse(result["strict_match"])

    def test_sample_date_is_incorrect_when_emission_expected(self):
        ref, pred, mapping, execution = self.conflict_fixture()
        ref["emission_date"] = ref["emission_date"]["candidates"][1]
        pred["emission_date"] = pred["emission_date"]["candidates"][0]
        result = evaluate(ref, pred, mapping, execution)
        self.assertEqual(result["fields"]["incorrect"], 1)

    def test_false_normalized_date_is_not_accepted(self):
        ref, pred, mapping, execution = self.conflict_fixture()
        ref["emission_date"] = ref["emission_date"]["candidates"][1]
        pred["emission_date"] = pred["emission_date"]["candidates"][0]
        pred["emission_date"]["normalized"] = ref["emission_date"]["normalized"]
        self.assertFalse(evaluate(ref, pred, mapping, execution)["strict_match"])

    def test_exact_match(self):
        result = evaluate(*fixture())
        self.assertTrue(result["strict_match"])
        self.assertEqual(result["precision"], 1)
        self.assertEqual(result["fields"]["expected"], 4)

    def test_wrong_decimal_counted_once_in_each_denominator(self):
        ref, pred, mapping, execution = fixture()
        pred["rows"][0]["fields"]["result"]["text"] = "0.8"
        pred["pages"][0]["regions"][1]["text"] = "0.8"
        result = evaluate(ref, pred, mapping, execution)
        self.assertEqual(
            result["fields"],
            {
                "expected": 4,
                "produced": 4,
                "correct": 3,
                "incorrect": 1,
                "omitted": 0,
                "additional": 0,
            },
        )
        self.assertEqual(result["rows"]["incorrect"], 1)

    def test_unit_case_is_significant(self):
        ref, pred, mapping, execution = fixture()
        pred["rows"][0]["fields"]["unit"]["text"] = "mg/dl"
        pred["pages"][0]["regions"][2]["text"] = "mg/dl"
        self.assertFalse(evaluate(ref, pred, mapping, execution)["strict_match"])

    def test_whitespace_only_normalization(self):
        ref, pred, mapping, execution = fixture()
        pred["pages"][0]["regions"][3]["text"] = " 0,50  -\n1,20 "
        pred["rows"][0]["fields"]["reference"]["text"] = " 0,50  -\n1,20 "
        self.assertTrue(evaluate(ref, pred, mapping, execution)["strict_match"])

    def test_unbacked_text_rejected(self):
        _, pred, _, _ = fixture()
        pred["rows"][0]["fields"]["result"]["text"] = "dato inventado"
        with self.assertRaises(ValueError):
            validate_output(pred)

    def test_wrong_provenance_is_incorrect_even_with_right_text(self):
        ref, pred, mapping, execution = fixture()
        mapping["pairs"][0]["correct_columns"].remove("result")
        result = evaluate(ref, pred, mapping, execution)
        self.assertEqual(result["fields"]["incorrect"], 1)
        self.assertFalse(result["strict_match"])

    def test_duplicate_never_adds_hits(self):
        ref, pred, mapping, execution = fixture()
        duplicate = copy.deepcopy(pred["rows"][0])
        duplicate["id"] = "r2"
        pred["rows"].append(duplicate)
        mapping["duplicates"] = {"r2": "e1"}
        result = evaluate(ref, pred, mapping, execution)
        self.assertEqual(result["fields"]["correct"], 4)
        self.assertEqual(result["fields"]["additional"], 4)
        self.assertEqual(result["rows"]["duplicated"], 1)
        self.assertEqual(result["rows"]["additional"], 0)

    def test_reusing_expected_or_prediction_rejected(self):
        ref, pred, mapping, execution = fixture()
        mapping["pairs"].append(copy.deepcopy(mapping["pairs"][0]))
        with self.assertRaises(ValueError):
            evaluate(ref, pred, mapping, execution)

    def test_unreviewed_mapping_rejected(self):
        ref, pred, mapping, execution = fixture()
        mapping["review_status"] = "draft"
        with self.assertRaises(ValueError):
            evaluate(ref, pred, mapping, execution)

    def test_abstention_on_readable_rows_is_not_correct(self):
        ref, pred, mapping, execution = fixture()
        pred["rows"] = []
        mapping["pairs"] = []
        result = evaluate(ref, pred, mapping, execution)
        self.assertEqual(result["fields"]["omitted"], 4)
        self.assertIsNone(result["precision"])
        self.assertEqual(result["recall"], 0)
        self.assertFalse(result["strict_match"])

    def test_unsupported_retains_expected_denominator(self):
        ref, _, _, _ = fixture()
        result = evaluate(ref, None, None, {"status": "unsupported"})
        self.assertEqual(result["fields"]["expected"], 4)
        self.assertEqual(result["fields"]["omitted"], 4)
        self.assertFalse(result["strict_match"])

    def test_empty_negative_requires_right_content_state(self):
        ref, pred, mapping, execution = fixture()
        ref["rows"] = pred["rows"] = []
        mapping["pairs"] = []
        ref["state"] = "no_content"
        result = evaluate(ref, pred, mapping, execution)
        self.assertIsNone(result["precision"])
        self.assertIsNone(result["recall"])
        self.assertFalse(result["strict_match"])
        pred["state"] = "no_content"
        self.assertTrue(evaluate(ref, pred, mapping, execution)["strict_match"])
        self.assertFalse(evaluate(ref, None, None, {"status": "error"})["strict_match"])

    def test_absence_does_not_increase_expected_values(self):
        ref, pred, mapping, execution = fixture()
        for item in (ref["rows"][0]["fields"], pred["rows"][0]["fields"]):
            item["unit"].update(state="absent", text=None, region_ids=[])
        result = evaluate(ref, pred, mapping, execution)
        self.assertEqual(result["fields"]["expected"], 3)
        self.assertTrue(result["strict_match"])

    def test_value_in_absent_cell_is_additional(self):
        ref, pred, mapping, execution = fixture()
        ref["rows"][0]["fields"]["unit"].update(state="absent", text=None)
        result = evaluate(ref, pred, mapping, execution)
        self.assertEqual(result["fields"]["additional"], 1)
        self.assertFalse(result["strict_match"])

    def test_invalid_region_rejected(self):
        _, pred, _, _ = fixture()
        pred["pages"][0]["regions"][0]["box"] = [float("nan"), 0, 1, 1]
        with self.assertRaises(ValueError):
            validate_output(pred)

    def test_same_analyte_in_two_positions_stays_two_rows(self):
        ref, pred, mapping, execution = fixture()
        ref["rows"].append(copy.deepcopy(ref["rows"][0]))
        ref["rows"][1]["id"] = "e2"
        pred["rows"].append(copy.deepcopy(pred["rows"][0]))
        pred["rows"][1]["id"] = "r2"
        mapping["pairs"].append(
            {
                "predicted": "r2",
                "expected": "e2",
                "correct_columns": list(pred["rows"][0]["fields"]),
            }
        )
        self.assertEqual(evaluate(ref, pred, mapping, execution)["rows"]["correct"], 2)


class DecisionTests(unittest.TestCase):
    def attempts(self, duration=1):
        return [
            {
                "case_id": f"LAB-{i:02}",
                "repetition": r,
                "status": "completed",
                "strict_match": True,
                "duration_seconds": duration,
            }
            for r in range(1, 4)
            for i in range(1, 13)
        ]

    def test_no_eligible_when_one_attempt_fails(self):
        values = self.attempts()
        values[0]["strict_match"] = False
        self.assertEqual(decision({"a": values})["recommendation"], "none")

    def test_timeout_ineligible(self):
        self.assertEqual(
            decision({"a": self.attempts(30.01)})["recommendation"], "none"
        )

    def test_duplicate_attempt_does_not_replace_missing_case(self):
        values = self.attempts()
        values[0] = dict(values[1])
        self.assertEqual(decision({"a": values})["recommendation"], "none")

    def test_inconsistent_repetitions_are_ineligible(self):
        values = self.attempts()
        for value in values:
            value["content_signature"] = "one"
        values[0]["content_signature"] = "two"
        self.assertEqual(decision({"a": values})["recommendation"], "none")

    def test_worst_time_then_median_then_tie(self):
        a, b = self.attempts(2), self.attempts(1)
        b[0]["duration_seconds"] = 3
        self.assertEqual(decision({"a": a, "b": b})["recommendation"], "a")
        b[0]["duration_seconds"] = 2
        self.assertEqual(decision({"a": a, "b": b})["recommendation"], "b")
        self.assertEqual(decision({"a": a, "b": a})["recommendation"], "tie")


if __name__ == "__main__":
    unittest.main()
