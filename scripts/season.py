"""Generate an unpublished season. Run from repository root with wordfreq 3.1.1."""
import argparse
import datetime as dt
import json
from pathlib import Path
import secrets
import os
from wordfreq import zipf_frequency

DAY = dt.timedelta(days=1)
EPOCH = dt.date(2022, 1, 3)
rng = secrets.SystemRandom()
FIXED = {
    '01-01': 'anno botti nuovo festa', '01-06': 'calza scopa dolci befana doni',
    '02-14': 'amore cuore bacio', '03-08': 'donna mimosa forza',
    '04-25': 'pace lotta libero', '05-01': 'turno lavoro paga',
    '06-02': 'stato voto verde', '08-15': 'ferie bagno tenda caldo',
    '10-04': 'frate lupo umile', '10-31': 'paura buio zucca strega',
    '11-01': 'santo cielo fiore', '12-25': 'natale culla renna babbo sacco',
}
SEASONS = {
    1: 'neve gelo brina freddo guanto lana fuoco camino sciata',
    2: 'burle danza magia gelo festa',
    3: 'fiore prato verde gemma nido ramo vento',
    4: 'campo bosco nido erba prati fiori sole',
    5: 'rose vaso orto miele frutta',
    6: 'esame sole caldo mare barca porto',
    7: 'mare sole gelato barca sabbia nuoto bagno onda vela',
    8: 'tenda ferie caldo bagno sole lago monti',
    9: 'aula zaino scuola vigna mosto libro penna banco',
    10: 'foglia fungo bosco zucca vento vino',
    11: 'bruma foglia vento fungo piove ombra',
    12: 'fieno stella babbo renna sacco pacco notte rosso barba carta forno torta doni culla',
}
LEGACY = dict(zip('avolo getto marre metto nause oliai roche schwa setto'.split(),
                  'abete cesto dente lepre nonno pozzo nervo sassi norma'.split()))


def easter(year):
    # Gregorian computus (Meeus/Jones/Butcher).
    a = year % 19
    b, c = divmod(year, 100)
    d, e = divmod(b, 4)
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    month, day = divmod(h + l - 7 * m + 114, 31)
    return dt.date(year, month, day + 1)


def theme(day):
    movable = {-47: 'burle danza magia', -7: 'palma ulivo',
               0: 'uovo pasqua croce', 1: 'prato campo bosco'}
    if day.month == 5 and 8 <= day.day <= 14 and day.weekday() == 6:
        return 'mamma madre'
    return FIXED.get(day.strftime('%m-%d'), movable.get((day - easter(day.year)).days))


def legacy(start):
    old = Path('dict/parole.txt').read_text().split()
    rows = []
    for index in range((start - EPOCH).days):
        day = (EPOCH + index * DAY).isoformat()
        word = old[index % len(old)]
        rows.append(dict(puzzleId=day, word=LEGACY.get(word, word) if day >= '2027-01-01' else word))
    return rows


def generate(start, days, excluded, previous=None):
    rows = legacy(start) if previous is None else list(previous)
    if not rows or rows[-1]['puzzleId'] != (start - DAY).isoformat():
        raise ValueError('Start must follow the last saved date')
    cutoff = next((i for i, row in enumerate(rows) if 'theme' in row), len(rows))
    used = {row['word'] for row in rows[max(0, cutoff - 365):]} | excluded
    pool = {n: set(Path(f'guesses/{n}.txt').read_text().split()) - used for n in range(4, 7)}
    # Prefer familiar forms, excluding the long tail and unusual acronyms.
    common = set(Path('dict/60_000_parole.txt').read_text().split())
    for n, words in pool.items():
        pool[n] = {w for w in words if w in common and zipf_frequency(w, 'it') >= 3.3}
    themes = set(Path('dict/editorial.txt').read_text().split())
    for w in themes - used:
        pool[len(w)].add(w)
    # Reserve one fifth for six letters, then keep the original 15:50 ratio.
    six = round(days / 5)
    targets = {4: round((days - six) * 3 / 13), 6: six}
    targets[5] = days - sum(targets.values())
    dates = [start + i * DAY for i in range(days)]
    chosen = {}
    # Reserve holidays first, then seasonal slots and finally neutral words.
    for day in dates:
        event = theme(day)
        if not event:
            continue
        options = [w for w in event.split() if targets[len(w)] and w in pool[len(w)]]
        if options:
            w = rng.choice(options)
            chosen[day] = (w, 'ricorrenza')
            pool[len(w)].remove(w)
            targets[len(w)] -= 1
    lengths = [n for n, count in targets.items() for _ in range(count)]
    rng.shuffle(lengths)
    reserved = set(' '.join(FIXED.values()).split())
    for day in dates:
        if day in chosen:
            continue
        n = lengths.pop()
        options = set(SEASONS[day.month].split()) & pool[n] if rng.random() < .25 else set()
        recent = [chosen[day - i * DAY][0] for i in range(1, 8) if day - i * DAY in chosen]
        neutral = [w for w in pool[n] - reserved if all(
            len(v) != n or sum(a != b for a, b in zip(v, w)) > 1 for v in recent)]
        if not options and not neutral:
            raise ValueError(f'Insufficient reviewed candidates of length {n}')
        w = rng.choice(sorted(options) or neutral)
        chosen[day] = (w, 'stagione' if options else 'ordinaria')
        pool[n].remove(w)
    return rows + [dict(puzzleId=d.isoformat(), word=chosen[d][0], theme=chosen[d][1]) for d in dates]


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('start', type=dt.date.fromisoformat)
    parser.add_argument('output', type=Path)
    parser.add_argument('--days', type=int, default=365)
    parser.add_argument('--exclude', type=Path)
    parser.add_argument('--previous', type=Path)
    args = parser.parse_args()
    if args.start <= EPOCH or args.days < 1 or args.output.resolve().is_relative_to(Path.cwd()):
        parser.error('Choose a valid cutoff, positive duration and a private path outside the repo')
    rows = generate(args.start, args.days,
                    set(args.exclude.read_text().split()) if args.exclude else set(),
                    json.loads(args.previous.read_text()) if args.previous else None)
    with open(args.output, 'x', opener=lambda path, flags: os.open(path, flags, 0o600)) as out:
        json.dump(rows, out, indent=2)
    print('Generated', len(rows), 'rows including archive. Review privately before import.')
