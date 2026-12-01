"""Unit tests for word_frequency.py (standard library only).

Run from the repository root:
    python -m unittest discover -s word-frequency -v
"""

import io
import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import word_frequency as wf  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "word_frequency.py")
SAMPLE = os.path.join(HERE, "samples", "lumu.txt")


def run_script(*args, stdin=None):
    return subprocess.run([sys.executable, SCRIPT, *args], input=stdin,
                          capture_output=True, text=True, encoding="utf-8")


class ExampleFromTheTest(unittest.TestCase):
    """The example given in the SDET test."""

    def test_words_and_characters(self):
        words, characters, _ = wf.analyze(open(SAMPLE, encoding="utf-8").read())
        self.assertEqual(words, 16)
        self.assertEqual(characters, 116)

    def test_frequencies_in_descending_order(self):
        _, _, ranking = wf.analyze(open(SAMPLE, encoding="utf-8").read())
        # Note: the example in the test says "and: 1", but "and" appears twice
        # in the text ("attacks and adversaries" is in both lines).
        self.assertEqual(ranking, [("lumu", 6), ("illuminates", 3), ("attacks", 2),
                                   ("and", 2), ("adversaries", 2), ("all", 1)])
        counts = [count for _, count in ranking]
        self.assertEqual(counts, sorted(counts, reverse=True))

    def test_printed_output(self):
        result = run_script(SAMPLE)
        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stdout.splitlines(), [
            "16 words",
            "116 characters",
            "",
            "lumu:        6",
            "illuminates: 3",
            "attacks:     2",
            "and:         2",
            "adversaries: 2",
            "all:         1",
        ])


class Words(unittest.TestCase):

    def test_case_insensitive(self):
        self.assertEqual(wf.split_words("Lumu LUMU lumu"), ["lumu"] * 3)

    def test_punctuation_is_ignored(self):
        self.assertEqual(wf.split_words("Hello, world! (hello)... world?"),
                         ["hello", "world", "hello", "world"])

    def test_contractions_and_hyphens_are_one_word(self):
        self.assertEqual(wf.split_words("don't it’s well-known"),
                         ["don't", "it's", "well-known"])

    def test_loose_hyphens_and_quotes_are_not_words(self):
        self.assertEqual(wf.split_words("a - b 'quoted' end-"), ["a", "b", "quoted", "end"])

    def test_accents_and_numbers(self):
        self.assertEqual(wf.split_words("café niño 2026"), ["café", "niño", "2026"])

    def test_whitespace_of_any_kind(self):
        self.assertEqual(wf.split_words("  one\ttwo\n\nthree\r\nfour  "),
                         ["one", "two", "three", "four"])

    def test_empty_text(self):
        self.assertEqual(wf.analyze(""), (0, 0, []))


class Characters(unittest.TestCase):

    def test_spaces_and_punctuation_count(self):
        self.assertEqual(wf.count_characters("a b, c!"), 7)

    def test_line_breaks_do_not_count(self):
        self.assertEqual(wf.count_characters("ab\ncd\r\nef\n"), 6)

    def test_tab_counts_as_one(self):
        self.assertEqual(wf.count_characters("a\tb"), 3)


class Ordering(unittest.TestCase):

    def test_ties_keep_first_appearance_order(self):
        _, _, ranking = wf.analyze("beta alpha gamma alpha beta gamma")
        self.assertEqual(ranking, [("beta", 2), ("alpha", 2), ("gamma", 2)])

    def test_most_frequent_first(self):
        _, _, ranking = wf.analyze("c b c a b c")
        self.assertEqual(ranking, [("c", 3), ("b", 2), ("a", 1)])


class CommandLine(unittest.TestCase):

    def test_top_option(self):
        lines = run_script(SAMPLE, "--top", "2").stdout.splitlines()
        self.assertEqual(lines[3:], ["lumu:        6", "illuminates: 3"])

    def test_bars_option(self):
        out = run_script(SAMPLE, "--bars").stdout
        self.assertIn("Histogram", out)
        self.assertIn("lumu        | ****** 6", out)

    def test_standard_input(self):
        result = run_script("-", stdin="hello hello world")
        self.assertEqual(result.stdout.splitlines()[:2], ["3 words", "17 characters"])

    def test_missing_file(self):
        result = run_script("does-not-exist.txt")
        self.assertEqual(result.returncode, 1)
        self.assertIn("file not found", result.stderr)

    def test_not_utf8_file(self):
        with tempfile.NamedTemporaryFile(delete=False, suffix=".txt") as tmp:
            tmp.write(b"\xff\xfe\x00bad")
        try:
            result = run_script(tmp.name)
            self.assertEqual(result.returncode, 1)
            self.assertIn("not a UTF-8", result.stderr)
        finally:
            os.remove(tmp.name)

    def test_invalid_top(self):
        self.assertNotEqual(run_script(SAMPLE, "--top", "0").returncode, 0)


class Performance(unittest.TestCase):

    def test_large_text_is_linear_enough(self):
        text = ("lumu illuminates attacks and adversaries " * 200_000)  # 1M words
        words, _, ranking = wf.analyze(text)
        self.assertEqual(words, 1_000_000)
        self.assertEqual(ranking[0], ("lumu", 200_000))


if __name__ == "__main__":
    unittest.main()
