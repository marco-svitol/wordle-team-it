"""Rebuild public guesses from the Napolux lists."""
from pathlib import Path
import hashlib
import re
import sys

source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != 'a06c217ddebe81b1b0863385b42f53efbfaaea518848de3a838e04d4385d564d':
    raise SystemExit('Unexpected upstream version, review changes first')

def words(path):
    return set(re.findall(r'^[a-z]{4,6}$', path.read_text().lower(), re.M))

small = words(Path('dict/60_000_parole.txt'))
large = words(source)
expanded = Path(sys.argv[2])
if hashlib.sha256(expanded.read_bytes()).hexdigest() != "1fc0688a5cc60366d9e849580d1fe9f87fe7bf4c8c996f2d2e640ada3610bc03":
    raise SystemExit("Unexpected expanded list")
more = words(expanded)
extra = words(Path('dict/editorial.txt'))
for size in range(4, 7):
    selected = sorted(w for w in small | large | more | extra if len(w) == size)
    print(size, len(large.intersection(selected)), len(selected))
    Path(f'guesses/{size}.txt').write_text('\n'.join(selected) + '\n')
