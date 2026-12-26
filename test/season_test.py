import datetime as dt
import unittest
from collections import Counter
from pathlib import Path
from scripts.season import generate


class SeasonTests(unittest.TestCase):
    def test_calendar(self):
        # Synthetic fixture from allowed guesses, unrelated to editorial decisions.
        pools = [sorted(set(Path(f'guesses/{n}.txt').read_text().split()) -
                        set(Path('dict/parole.txt').read_text().split())) for n in (4, 5, 6)]
        catalog = dict(words=sum(pools, []), themes={
            f'{m+1:02}': sum([p[m*20:m*20+20] for p in pools], []) for m in range(12)
        })
        start = dt.date(2027, 1, 1)
        rows = generate(start, 365, catalog)
        future = rows[-365:]
        self.assertEqual(len(set(w['word'] for w in future)), 365)
        self.assertEqual(Counter(len(w['word']) for w in future), {4:91, 5:201, 6:73})
        self.assertEqual(sum(r['theme']=='stagione' for r in future), 110)
        extended = generate(dt.date(2028, 1, 1), 366, catalog, rows)
        self.assertEqual(extended[:-366], rows)
        self.assertEqual(extended[-1]['puzzleId'], '2028-12-31')
        self.assertEqual(len(set(r['word'] for r in extended[-731:])), 731)
        with self.assertRaises(ValueError):
            generate(dt.date(2028, 1, 2), 365, catalog, rows)
