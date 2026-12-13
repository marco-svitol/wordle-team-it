(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./calendar.js"));
  else root.DailySolutions = factory(root.PuzzleCalendar);
})(typeof globalThis === "object" ? globalThis : this, function (calendar) {
  "use strict";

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

  async function archiveWords(month, today, unfinishedPuzzleId) {
    const rows = await request("/archive/" + month);
    return rows.filter(row => row.puzzleId < today).map(row =>
      row.puzzleId === unfinishedPuzzleId ? { ...row, word: null } : row);
  }

  async function request(path) {
    const base = window.TEAM_CONFIG.API_BASE_URL.replace(/\/$/, "");
    const response = await fetch(base + path, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("Calendar unavailable");
    return response.json();
  }

  async function load(today, state, fetchDaily = () => request("/daily")) {
    const resume = state.puzzleId === today ||
      (state.gameStatus === "IN_PROGRESS" && state.boardState?.some(Boolean));
    const puzzle = resume ? { puzzleId: state.puzzleId, word: state.solution } : await fetchDaily();
    if ((!resume && puzzle.puzzleId !== today) || !/^[a-z]{4,6}$/.test(puzzle.word || "")) {
      throw new Error("Invalid puzzle or incorrect device date");
    }
    return puzzle;
  }

  return { load, archiveMonths, archiveWords };
});
