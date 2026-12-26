"""Generate an unpublished season. Run from repository root with Node 22."""
import argparse
import datetime as dt
import json
from pathlib import Path
import subprocess
import os


DAY = dt.timedelta(days=1)
EPOCH = dt.date(2022, 1, 3)
LEGACY = dict(zip('avolo getto marre metto nause oliai roche schwa setto'.split(),
                  'abete cesto dente lepre nonno pozzo nervo sassi norma'.split()))


def legacy(start):
    old = Path('dict/parole.txt').read_text().split()
    rows = []
    for index in range((start - EPOCH).days):
        day = (EPOCH + index * DAY).isoformat()
        word = old[index % len(old)]
        rows.append(dict(puzzleId=day, word=LEGACY.get(word, word) if day >= '2027-01-01' else word))
    return rows


def generate(start, days, catalog, previous=None):
    rows = legacy(start) if previous is None else list(previous)
    if not rows or rows[-1]['puzzleId'] != (start - DAY).isoformat():
        raise ValueError('Start must follow the last saved date')
    # Pass private data via stdin, never via process arguments or build artifacts.
    process = subprocess.run(
        ['node', 'scripts/plan.cjs'], text=True, capture_output=True,
        input=json.dumps(dict(start=start.isoformat(), days=days, catalog=catalog, history=rows)))
    if process.returncode:
        raise ValueError('Calendar generation failed. Check dictionary, quotas and coverage.')
    return rows + json.loads(process.stdout)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('start', type=dt.date.fromisoformat)
    parser.add_argument('output', type=Path)
    parser.add_argument('--days', type=int, default=365)
    parser.add_argument('--catalog', type=Path, required=True)
    parser.add_argument('--previous', type=Path)
    args = parser.parse_args()
    private = [args.output, args.catalog] + ([args.previous] if args.previous else [])
    if args.start <= EPOCH or args.days < 1 or any(p.resolve().is_relative_to(Path.cwd()) for p in private):
        parser.error('Choose a valid cutoff, positive duration and private paths outside the repo')
    rows = generate(args.start, args.days, json.loads(args.catalog.read_text()),
                    json.loads(args.previous.read_text()) if args.previous else None)
    with open(args.output, 'x', opener=lambda path, flags: os.open(path, flags, 0o600)) as out:
        json.dump(rows, out, indent=2)
    print('Generated', len(rows), 'rows including archive. Review privately before import.')
