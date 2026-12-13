import datetime as dt
import unittest
from collections import Counter
from pathlib import Path
from scripts.season import generate, easter, theme


class SeasonTests(unittest.TestCase):
    def test_calendar(self):
        self.assertEqual(easter(2027), dt.date(2027, 3, 28))
        self.assertIn('prato', theme(dt.date(2027, 3, 29)))
        start = dt.date(2027, 1, 1)
        rows = generate(start, 365, set())
        future = rows[-365:]
        words = [row['word'] for row in future]
        self.assertEqual(len(set(words)), 365)
        self.assertTrue(set(words).isdisjoint(r['word'] for r in rows[-730:-365]))
        self.assertEqual(Counter(map(len, words)), {4: 55, 5: 182, 6: 128})
        for i, row in enumerate(future):
            self.assertEqual(row['puzzleId'], (start + dt.timedelta(days=i)).isoformat())
        for size in (4, 5, 6):
            guesses = set(Path(f'guesses/{size}.txt').read_text().split())
            self.assertTrue(all(len(w) == size and w.isascii() and w.isalpha() for w in guesses))
            self.assertTrue(guesses.issuperset(w for w in words if len(w) == size))
        extended = generate(dt.date(2028, 1, 1), 365, set(), rows)
        self.assertEqual(extended[:-365], rows)
        self.assertEqual(len(set(row['word'] for row in extended[-1095:])), 1095)
