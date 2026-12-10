(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./calendar.js"));
  else root.DailySolutions = factory(root.PuzzleCalendar);
})(typeof globalThis === "object" ? globalThis : this, function (calendar) {
  "use strict";

  // Preserve the published schedule. The replacement words are already valid guesses.
  const revisionStart = "2027-01-01";
  const replacements = new Map([
    ["avolo", "abete"],
    ["getto", "cesto"],
    ["marre", "dente"],
    ["metto", "lepre"],
    ["nause", "nonno"],
    ["oliai", "pozzo"],
    ["roche", "nervo"],
    ["schwa", "sassi"],
    ["setto", "norma"],
  ]);

  function wordFor(puzzleId, solutions) {
    const original = solutions[calendar.index(puzzleId) % solutions.length];
    return puzzleId >= revisionStart ? replacements.get(original) ?? original : original;
  }

  function archiveMonths(today) {
    const months = [];
    const yesterday = calendar.index(today) - 1;
    if (yesterday < 0) return months;

    const firstMonth = calendar.idAt(0).slice(0, 7) + "-01";
    const date = new Date(calendar.idAt(yesterday).slice(0, 7) + "-01T00:00:00Z");
    while (date.toISOString().slice(0, 10) >= firstMonth) {
      months.push(date.toISOString().slice(0, 7));
      date.setUTCMonth(date.getUTCMonth() - 1);
    }
    return months;
  }

  function archiveWords(month, today, solutions, unfinishedPuzzleId) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return [];
    const monthStart = month + "-01";
    const [year, monthNumber] = month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const start = calendar.index(monthStart);
    const first = Math.max(0, start);
    const end = Math.min(calendar.index(today), start + daysInMonth);
    const words = [];
    for (let index = end - 1; index >= first; index--) {
      const puzzleId = calendar.idAt(index);
      words.push({ puzzleId, word: puzzleId === unfinishedPuzzleId ? null : wordFor(puzzleId, solutions) });
    }
    return words;
  }

  return { wordFor, archiveMonths, archiveWords };
});
