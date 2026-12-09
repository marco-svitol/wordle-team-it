(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./calendar.js"));
  else root.PersonalStatistics = factory(root.PuzzleCalendar);
})(typeof globalThis === "object" ? globalThis : this, function (calendar) {
  "use strict";

  const storageKey = "statistics.v2";
  const backupFormat = "par-le-statistics";
  const outcomes = ["1", "2", "3", "4", "5", "6", "fail"];

  function validPuzzleId(id) {
    if (typeof id !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(id)) return false;
    const date = new Date(id + "T00:00:00Z");
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === id && calendar.index(id) >= 0;
  }

  function summarize(guesses, currentStreak, maxStreak, lastCompletedPuzzleId) {
    const winsByAttempt = outcomes.slice(0, 6);
    const gamesWon = winsByAttempt.reduce((sum, attempt) => sum + guesses[attempt], 0);
    const gamesPlayed = gamesWon + guesses.fail;
    const averageGuesses = gamesWon
      ? Math.round(winsByAttempt.reduce((sum, attempt) => sum + Number(attempt) * (guesses[attempt] / gamesWon), 0))
      : 0;
    return {
      guesses, currentStreak, maxStreak, lastCompletedPuzzleId, gamesPlayed, gamesWon,
      winPercentage: gamesPlayed ? Math.round(100 * gamesWon / gamesPlayed) : 0,
      averageGuesses,
    };
  }

  function read(storage, previousGame = {}) {
    const raw = storage.getItem(storageKey);
    if (!raw) return summarize(Object.fromEntries(outcomes.map(outcome => [outcome, 0])), 0, 0, null);

    const stats = JSON.parse(raw);
    let last = stats.lastCompletedPuzzleId;
    if (last === undefined && stats.gamesPlayed > 0) {
      // Older versions kept the most recent completed puzzle with the board.
      last = previousGame.lastCompletedPuzzleId;
      if (!validPuzzleId(last) && Number.isFinite(previousGame.lastCompletedTs) && previousGame.lastCompletedTs > 0) {
        const date = new Date(previousGame.lastCompletedTs);
        if (Number.isFinite(date.getTime())) last = calendar.puzzleId(date);
      }
    }
    return summarize(stats.guesses, stats.currentStreak, stats.maxStreak, validPuzzleId(last) ? last : null);
  }

  function save(storage, stats) {
    storage.setItem(storageKey, JSON.stringify(stats));
  }

  function record(storage, puzzleId, attempts, previousGame) {
    const stats = read(storage, previousGame);
    const previous = stats.lastCompletedPuzzleId;
    if (previous && puzzleId <= previous) return;

    stats.guesses[attempts ?? "fail"] += 1;
    const consecutive = previous && calendar.index(puzzleId) - calendar.index(previous) === 1;
    const streak = attempts === null ? 0 : consecutive ? stats.currentStreak + 1 : 1;
    save(storage, summarize(stats.guesses, streak, Math.max(streak, stats.maxStreak), puzzleId));
  }

  function exportFile(stats) {
    return JSON.stringify({ format: backupFormat, version: 1, stats }, null, 2);
  }

  function parseBackup(text, now = Date.now()) {
    const backup = JSON.parse(text);
    const stats = backup?.stats;
    if (backup?.format !== backupFormat || backup?.version !== 1 || !stats?.guesses) {
      throw new Error("Unsupported backup");
    }

    const count = value => Number.isSafeInteger(value) && value >= 0;
    const guesses = Object.fromEntries(outcomes.map(outcome => [outcome, stats.guesses[outcome]]));
    const { currentStreak, maxStreak, lastCompletedPuzzleId: last } = stats;
    if (!Object.values(guesses).every(count) || !count(currentStreak) || !count(maxStreak)) {
      throw new Error("Invalid statistics");
    }

    const result = summarize(guesses, currentStreak, maxStreak, last);
    if (!count(result.gamesPlayed) || currentStreak > maxStreak || maxStreak > result.gamesWon ||
        (last !== null && (!validPuzzleId(last) || last > calendar.puzzleId(now) || !result.gamesPlayed))) {
      throw new Error("Invalid statistics");
    }
    return result;
  }

  return { read, save, record, exportFile, parseBackup };
});
