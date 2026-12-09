const assert = require("node:assert/strict");
const { test } = require("node:test");
const statistics = require("../statistics.js");

const storageKey = "statistics.v2";
const today = Date.parse("2026-03-29T22:30:00Z");
function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test("a downloaded backup restores the distribution and streak across devices and Rome midnight", () => {
  const source = storage({
    [storageKey]: JSON.stringify({
      guesses: { 1: 0, 2: 1, 3: 1, 4: 0, 5: 0, 6: 0, fail: 1 },
      currentStreak: 2, maxStreak: 2, gamesPlayed: 3,
    }),
  });
  const previousGame = { lastCompletedPuzzleId: "2026-03-29", lastCompletedTs: today };
  const backup = statistics.exportFile(statistics.read(source, previousGame));
  const destination = storage({ "gameState.v2": "local-board", "teamPendingResults.v2": "team-results" });
  statistics.save(destination, statistics.parseBackup(backup, today));
  assert.equal(destination.getItem("gameState.v2"), "local-board");
  assert.equal(destination.getItem("teamPendingResults.v2"), "team-results");

  statistics.record(destination, "2026-03-29", 1);
  assert.equal(statistics.read(destination).gamesPlayed, 3);
  statistics.record(destination, "2026-03-30", 4);
  assert.deepEqual(statistics.read(destination), {
    guesses: { 1: 0, 2: 1, 3: 1, 4: 1, 5: 0, 6: 0, fail: 1 },
    currentStreak: 3, maxStreak: 3, lastCompletedPuzzleId: "2026-03-30",
    gamesPlayed: 4, gamesWon: 3, winPercentage: 75, averageGuesses: 3,
  });
});

test("old statistics still recover the last completed date from the saved game timestamp", () => {
  const target = storage();
  statistics.record(target, "2026-03-30", 1);
  const old = JSON.parse(target.getItem(storageKey));
  delete old.lastCompletedPuzzleId;
  target.setItem(storageKey, JSON.stringify(old));

  assert.equal(statistics.read(target, { lastCompletedTs: today }).lastCompletedPuzzleId, "2026-03-30");
  statistics.record(target, "2026-04-01", null, { lastCompletedTs: today });
  assert.equal(statistics.read(target).currentStreak, 0);
  assert.equal(statistics.read(target).maxStreak, 1);
});

test("invalid backups are rejected before saving and untrusted derived fields are recomputed", () => {
  const target = storage();
  statistics.record(target, "2026-03-29", null);
  const raw = target.getItem(storageKey);
  const backup = JSON.parse(statistics.exportFile(statistics.read(target)));
  const invalid = [
    "{", JSON.stringify({ ...backup, version: 2 }),
    JSON.stringify({ ...backup, stats: { ...backup.stats, guesses: { ...backup.stats.guesses, fail: -1 } } }),
    JSON.stringify({ ...backup, stats: { ...backup.stats, lastCompletedPuzzleId: "2026-04-01" } }),
    JSON.stringify({ ...backup, stats: { ...backup.stats, lastCompletedPuzzleId: "2026-02-31" } }),
  ];
  for (const text of invalid) assert.throws(() => statistics.parseBackup(text, today));
  assert.equal(target.getItem(storageKey), raw);
  backup.stats.gamesWon = 999;
  backup.stats.averageGuesses = null;
  const parsed = statistics.parseBackup(JSON.stringify(backup), today);
  assert.equal(parsed.gamesWon, 0);
  assert.equal(parsed.averageGuesses, 0);
});
