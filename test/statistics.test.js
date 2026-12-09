const assert = require("node:assert/strict");
const { test } = require("node:test");
const statistics = require("../statistics.js");

const storageKey = "statistics.v2";
const today = Date.parse("2026-03-29T22:30:00Z");
function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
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
  assert.equal(statistics.restore(destination, statistics.parseBackup(backup, today)), false);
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
  const { stats: parsed } = statistics.parseBackup(JSON.stringify(backup), today);
  assert.equal(parsed.gamesWon, 0);
  assert.equal(parsed.averageGuesses, 0);
});

test("an optional team profile is restored only for the same deployment", () => {
  const apiBase = "https://api.example/api";
  const keyName = statistics.profileStorageKey(apiBase);
  const oldKey = "a".repeat(43), profileKey = "b".repeat(43);
  const source = storage({ [keyName]: profileKey });
  const destination = storage({ [keyName]: oldKey, "teamPendingResults.v2": "local-queue" });
  statistics.record(source, "2026-03-29", 2);

  const stats = statistics.read(source);
  const withoutProfile = statistics.parseBackup(statistics.exportFile(stats), today);
  assert.equal(withoutProfile.teamProfile, null);
  assert.equal(statistics.restore(destination, withoutProfile, apiBase), false);
  assert.equal(destination.getItem(keyName), oldKey);

  const withProfile = statistics.parseBackup(statistics.exportFile(stats, statistics.teamProfile(source, apiBase)), today);
  assert.throws(() => statistics.restore(destination, withProfile, "https://other.example/api"), /different deployment/);
  assert.equal(destination.getItem(keyName), oldKey);
  assert.equal(statistics.restore(destination, withProfile, apiBase, "2026-03-30"), true);
  assert.equal(destination.getItem(keyName), profileKey);
  assert.equal(destination.getItem("teamPendingResults.v2"), "local-queue");
  assert.equal(statistics.blocksTeamBackfill(destination, "2026-03-30"), true);
  assert.equal(statistics.blocksTeamBackfill(destination, "2026-03-31"), false);

  const invalid = statistics.exportFile(stats, { apiBase, deviceKey: "invalid" });
  assert.throws(() => statistics.parseBackup(invalid, today), /Invalid team profile/);
});

test("a failed profile write leaves the existing statistics in place", () => {
  const apiBase = "https://api.example/api", keyName = statistics.profileStorageKey(apiBase);
  const target = storage();
  statistics.record(target, "2026-03-29", 1);
  const originalStats = target.getItem(storageKey);
  const setItem = target.setItem;
  target.setItem = function (key, value) {
    if (key === keyName) throw new Error("quota");
    setItem(key, value);
  };
  const backup = {
    stats: statistics.read(storage()),
    teamProfile: { apiBase, deviceKey: "b".repeat(43) },
  };
  assert.throws(() => statistics.restore(target, backup, apiBase), /quota/);
  assert.equal(target.getItem(storageKey), originalStats);
  assert.equal(target.getItem(keyName), null);
});
