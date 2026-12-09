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

  return { wordFor };
});
