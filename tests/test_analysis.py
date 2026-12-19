import unittest

from quality_intel.analyze import summarize, themes, wilson


class AnalysisTests(unittest.TestCase):
    def test_wilson_bounds(self):
        low, high = wilson(20, 100)
        self.assertLess(low, 0.2)
        self.assertGreater(high, 0.2)
        self.assertGreaterEqual(low, 0)
        self.assertLessEqual(high, 1)

    def test_vertical_theme(self):
        review = {"title": "Wrong correction", "body": "The grammar feedback is incorrect."}
        self.assertIn("Tutor / speech quality", themes(review, "Language learning"))

    def test_subscription_theme(self):
        review = {"title": "Trial", "body": "I cancelled but was still charged weekly."}
        self.assertIn("Billing / subscription", themes(review, "AI photography"))

    def test_multilingual_and_card_billing(self):
        for body in ["No es gratis", "Tengo que pagar", "It asks for card information", "u need pro for everything"]:
            self.assertIn("Billing / subscription",themes({"title":"","body":body},"AI photography"))

    def test_summary_counts_negative_reviews(self):
        rows = [
            {"rating": 1, "title": "Crash", "body": "Not working"},
            {"rating": 2, "title": "Price", "body": "Too expensive"},
            {"rating": 5, "title": "Good", "body": "Works"},
        ]
        result = summarize(rows, "Storage utilities")
        self.assertEqual(result["n"], 3)
        self.assertEqual(result["negative"], 2)
        self.assertAlmostEqual(result["rate"], 2 / 3)


if __name__ == "__main__":
    unittest.main()
