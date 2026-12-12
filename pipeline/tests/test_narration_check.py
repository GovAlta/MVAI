"""Unit cases for pipeline/narration_check.py.   python3 -m unittest discover -s pipeline/tests   (or: python3 pipeline/tests/test_narration_check.py)"""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from narration_check import check_spec, is_passive, screen_texts, summary_by_group  # noqa: E402


def findings(spec, rule=None):
    return [f for f in check_spec(spec) if rule is None or rule in f["rule"]]


class PassiveVoice(unittest.TestCase):
    STATES = ["A video is Unclassified.", "The render is done.", "The file is ready.", "The job is finished.", "The case is closed.",
              "The page is open.", "A signature is required.", "The button is red.", "The row is selected.", "The data is unchanged.",
              "In the Services panel, a check mark tells you that the service is done.", "The office is located in Edmonton.",
              "We are pleased to share the results.", "The video is Protected B."]
    PASSIVES = ["The form is sent by the clerk.", "The report was written last week.", "The claim is approved.", "Your work is saved.",
                "Each item is checked against the travel policy.", "Each card is signed.", "The sample is logged first.",
                "The case is closed by the officer.", "The render is done by the render pool.", "Every application was checked twice by hand.",
                "The money is owed to the supplier.", "The files were taken to the archive."]

    def test_states_are_not_passive(self):
        for s in self.STATES:
            self.assertFalse(is_passive(s), s)

    def test_real_passives_are_flagged(self):
        for s in self.PASSIVES:
            self.assertTrue(is_passive(s), s)

    def test_finding_level(self):
        sp = {"scenes": [{"type": "title", "narration": "The claim is approved by your manager. The video is Unclassified."}]}
        got = findings(sp, "passive voice")
        self.assertEqual(len(got), 1)
        self.assertEqual(got[0]["level"], "info")
        self.assertIn("approved", got[0]["text"])


class OnScreenDashes(unittest.TestCase):
    def test_footer_em_dash(self):
        got = findings({"footer": "Example data — fictional organisation", "scenes": [{"type": "title", "title": "Hello"}]}, "dash")
        self.assertEqual([(f["scene"], f["field"], f["level"], f["path"]) for f in got], [("video", "footer", "warn", "/footer")])

    def test_every_scene_field(self):
        sp = {"scenes": [{"type": "x", "title": "Plain", "caption": "One — two", "chips": ["A – B", "ok"],
                          "steps": [{"title": "a"}, {"title": "b"}, {"title": "c", "label": "Go — now"}],
                          "panel": {"note": "Note — here", "items": [{"text": "x"}]}}]}
        got = {f["field"]: f["path"] for f in findings(sp, "dash")}
        self.assertEqual(got, {"caption": "/scenes/0/caption", "chips[0]": "/scenes/0/chips/0",
                               "steps[2].label": "/scenes/0/steps/2/label", "panel.note": "/scenes/0/panel/note"})

    def test_skipped_fields_and_values(self):
        sp = {"assets": {"a": {"upload": "shot—x.png", "alt": "Home — page"}},
              "scenes": [{"type": "image", "id": "s—1", "image": "a", "narration": "Open the page now please.",
                          "titleCue": "page —", "quote": {"text": "We said — yes"}, "code": {"text": "a — b"},
                          "icon": "shield-check", "link": "https://example.com/a—b", "accent": "#1F4E9C",
                          "focus": [{"region": [0.1, 0.1, 0.2, 0.2], "label": "Totals"}]}]}
        self.assertEqual(findings(sp, "dash"), [])

    def test_url_file_css_values_skipped(self):
        vals = [f[2] for f in screen_texts({"a": "https://x.test/—", "b": "img.png", "c": "12px", "d": "#fff", "e": "icon:shield", "f": "Real text"})]
        self.assertEqual(vals, ["Real text"])

    def test_narration_dash_still_error(self):
        got = findings({"scenes": [{"type": "title", "narration": "The page opens — then you select Save."}]}, "dash")
        self.assertEqual([f["level"] for f in got], ["error"])

    def test_wording_rules_on_screen(self):
        got = findings({"scenes": [{"type": "x", "chips": ["Utilize the portal"], "footer": "A powerful tool"}]})
        rules = sorted(f["rule"] for f in got)
        self.assertEqual(rules, ['hype word "powerful"', 'unapproved word "utilize"'])
        self.assertTrue(all(f["level"] == "warn" for f in got))


class Groups(unittest.TestCase):
    def test_group_counts(self):
        res = findings({"scenes": [{"type": "t", "narration": "The page opens — then you select Save."}]})
        res.append({"level": "error", "rule": "placeholder", "scene": "spec", "field": "headline", "text": "FILL: x", "fix": "", "group": "spec"})
        g = summary_by_group(res)
        self.assertEqual(g["spec"]["error"], 1)
        self.assertGreaterEqual(g["writing"]["error"], 1)
        self.assertTrue(all(f.get("group") for f in res))


if __name__ == "__main__":
    unittest.main(verbosity=1)
