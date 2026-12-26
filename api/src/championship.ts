// Weeks are indexed from Monday 2022-01-03 (calendar.index). An absent
// player has no entry. A played but unsolved puzzle contributes zero.
export function championship(players: { weeks: Map<number, number> }[]) {
  const awards = players.map(() => ({ points: 0, rounds: [] as { monday: string; rank: number; points: number }[] }));
  const weeks = new Map<number, { index: number; score: number }[]>();
  players.forEach(({ weeks: played }, index) => {
    for (const [week, score] of played) {
      if (!weeks.has(week)) weeks.set(week, []);
      weeks.get(week)!.push({ index, score });
    }
  });
  const calendar: { idAt(index: number): string } = require("./calendar.js");
  for (const week of [...weeks.keys()].sort((a,b) => b-a)) {
    const monday = calendar.idAt(week * 7);
    const entries = weeks.get(week)!.sort((a,b) => b.score - a.score);
    let rank = 0;
    entries.forEach(({ index, score }, position) => {
      if (!position || score !== entries[position-1].score) rank = position + 1;
      const points = [10, 6, 4][rank-1] ?? 1;
      awards[index].points += points;
      awards[index].rounds.push({ monday, rank, points });
    });
  }
  return awards;
}
