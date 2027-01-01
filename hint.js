window.Hint = (() => {
  const box = document.getElementById("hintBox");
  const pick = list => list[Math.floor(Math.random() * list.length)];

  function choices(game) {
    const { rowIndex, gameStatus, hardMode, solution, evaluations, boardState, hints } = game;
    if (gameStatus !== "IN_PROGRESS") return { reason: "La partita è finita." };
    if (hardMode) return { reason: "Gli aiuti sono disattivati nella modalità difficile." };
    if (hints.length >= 2) return { reason: "Hai usato entrambi gli aiuti." };
    if (!rowIndex) return { reason: "Prova prima a indovinare una parola." };
    if (hints.some(h => h.row === rowIndex)) return { reason: "Gioca un’altra parola prima del prossimo aiuto." };
    if (!game.canInput) return { reason: "Attendi il risultato del tentativo." };

    const green = new Set(), yellow = new Set(), used = new Set(boardState[rowIndex]);
    for (const hint of hints) {
      if (hint.removed) hint.removed.forEach(c => used.add(c));
      else green.add(hint.index);
    }
    evaluations.forEach((row, r) => row?.forEach((value, i) => {
      const letter = boardState[r][i];
      used.add(letter);
      if (value === "correct") green.add(i);
      if (value === "present") yellow.add(letter);
    }));
    const open = Array.from(solution, (_, i) => i).filter(i => !green.has(i));
    if (open.length <= 1) return { reason: "Manca una sola posizione. Prova a completarla tu!" };
    const preferred = open.filter(i => yellow.has(solution[i]));
    const available = [..."aeioubcdfghlmnpqrstvz"].filter(c => !used.has(c) && !solution.includes(c));
    return { positions: preferred.length ? preferred : open, available,
      count: Math.min(solution.length - 1, available.length) };
  }

  function keys(game) {
    const result = { ...game.letterEvaluations };
    for (const hint of game.hints) {
      if (hint.removed) for (const c of hint.removed) result[c] = "absent";
      else result[game.solution[hint.index]] = "correct";
    }
    return result;
  }

  function render(game) {
    const button = game.shadowRoot.querySelector("#hint");
    const count = game.hints.length;
    button.textContent = "💡 Aiuti " + (2 - count) + "/2" + (count ? " · −" + count + (count === 1 ? " punto" : " punti") : "");
    button.disabled = count >= 2 || game.gameStatus !== "IN_PROGRESS" || game.hints.some(h => h.row === game.rowIndex);
    const clues = game.shadowRoot.querySelector("#clues");
    clues.textContent = game.hints.filter(h => h.removed)
      .map(h => "Escluse " + h.removed.join(" ").toUpperCase()).join(" · ");
    if (game.gameStatus === "IN_PROGRESS") {
      const row = game.$board.querySelectorAll("game-row")[game.rowIndex];
      for (const hint of game.hints) {
        if (hint.removed) continue;
        const tile = row.$tiles[hint.index];
        if (tile.hasAttribute("hint")) continue;
        const letter = game.solution[hint.index].toUpperCase();
        tile.setAttribute("hint", letter);
        const guide = document.createElement("span");
        guide.className = "guide";
        guide.setAttribute("aria-label", "Aiuto, " + (hint.index + 1) + "ª lettera " + letter);
        guide.textContent = letter;
        tile.shadowRoot.append(guide);
      }
    }
    game.$keyboard.letterEvaluations = keys(game);
    for (const hint of game.hints) {
      for (const c of hint.removed || []) {
        const key = game.$keyboard.shadowRoot.querySelector('[data-key="' + c + '"]');
        if (key) { key.disabled = true; key.style.cssText = "opacity:.45;text-decoration:line-through;cursor:default"; }
      }
    }
    game.sizeBoard();
  }

  function mount(game, saved, save) {
    const banner = game.shadowRoot.querySelector("#release");
    const today = window.PuzzleCalendar.puzzleId(Date.now());
    if (today >= "2027-01-01" && today <= "2027-01-06") {
      banner.querySelector("strong").textContent = "🎉 Buon anno! È arrivato Par-le 2.0!";
    }
    if (localStorage.getItem("parle.release.2")) banner.hidden = true;
    banner.querySelector("button").onclick = () => {
      banner.hidden = true;
      game.sizeBoard();
      localStorage.setItem("parle.release.2", "closed");
    };
    const button = game.shadowRoot.querySelector("#hint");
    game.hints = Array.isArray(saved) ? saved : [];
    if (game.gameStatus === "IN_PROGRESS") {
      // Repair impossible hints left in existing saves by the old daily reset.
      const valid = game.hints.filter(h => h && Number.isInteger(h.row) &&
        h.row > 0 && h.row <= game.rowIndex && (Array.isArray(h.removed)
          ? h.removed.every(c => !game.solution.includes(c))
          : Number.isInteger(h.index) && h.index >= 0 && h.index < game.solution.length));
      if (valid.length !== game.hints.length) {
        game.hints = valid;
        save({ hints: valid });
      }
    }
    render(game);
    const reveal = box.querySelector("#position"), remove = box.querySelector("#removeKeys");
    const cancel = box.querySelector("#cancelHint");
    button.onclick = () => {
      const options = choices(game);
      reveal.hidden = !!options.reason;
      remove.hidden = !options.count;
      remove.querySelector("span").textContent = options.count === 1 ? "Elimina una lettera" : "Elimina " + options.count + " lettere";
      box.querySelector("#hintTitle").textContent = options.reason ? "Aiuto" : "Scegli un aiuto";
      box.querySelector("#hintText").textContent = options.reason ||
        "Costa 1 punto e conservi il tentativo. " + (game.hints.length ? "È il tuo ultimo aiuto." : "Gioca un’altra parola per usare il secondo.");
      cancel.textContent = options.reason ? "Chiudi" : "Annulla";
      box.showModal();
    };
    box.addEventListener("close", () => button.blur());
    cancel.onclick = () => box.close();
    function spend(cut) {
      const options = choices(game);
      if (!box.open || options.reason || (cut && !options.count)) return;
      const hint = { row: game.rowIndex };
      if (cut) {
        hint.removed = [];
        while (hint.removed.length < options.count) {
          const c = pick(options.available);
          options.available.splice(options.available.indexOf(c), 1);
          hint.removed.push(c);
        }
      } else hint.index = pick(options.positions);
      game.hints.push(hint);
      save({ hints: game.hints });
      render(game);
      box.close();
    }
    reveal.onclick = () => spend(false);
    remove.onclick = () => spend(true);
  }
  return { mount, render, choices };
})();
