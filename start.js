(async function () {
  const status = document.getElementById("startup");
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      console.warn("Cache offline non disponibile");
    });
  }
  try {
    const state = JSON.parse(localStorage.getItem("gameState.v2") || "{}");
    const puzzle = await DailySolutions.load(PuzzleCalendar.puzzleId(Date.now()), state);
    const response = await fetch("guesses/" + puzzle.word.length + ".txt");
    if (!response.ok) throw new Error("Missing dictionary");
    const guesses = new Set((await response.text()).trim().split(/\s+/));
    if (!guesses.has(puzzle.word) && state.puzzleId !== puzzle.puzzleId) throw new Error("Missing word");
    guesses.add(puzzle.word);
    window.dailyPuzzle = { ...puzzle, guesses };
    status.replaceWith(document.createElement("game-app"));
    const teams = document.createElement("script");
    teams.src = "teams.js";
    document.body.append(teams);
  } catch {
    status.textContent = "Partita non disponibile. Controlla la connessione e la data del dispositivo. ";
    const retry = document.createElement("button");
    retry.textContent = "Riprova";
    retry.onclick = () => location.reload();
    status.append(retry);
  }
})();
