window.Hint = (() => {
  const box = document.getElementById("hintBox");

  const pick = list => list[Math.floor(Math.random()*list.length)];

  function choices(game) {
    const {rowIndex, gameStatus, hardMode, solution, evaluations, boardState} = game;
    if (game.hint) return {reason:"Hai già usato un aiuto in questa partita."};
    if (gameStatus !== "IN_PROGRESS") return {reason:"La partita è finita."};
    if (hardMode) return {reason:"Gli aiuti sono disattivati nella modalità difficile."};
    if (!rowIndex) return {reason:"Prova prima a indovinare una parola."};
    if (rowIndex >= 5) return {reason:"L’ultimo tentativo è riservato a te."};
    if (!game.canInput) return {reason:"Attendi il risultato del tentativo."};
    const green = new Set(), yellow = new Set(), used = new Set();
    evaluations.forEach((row,r) => row?.forEach((value,i) => {
      const letter = boardState[r][i];
      used.add(letter);
      if (value === "correct") green.add(i);
      if (value === "present") yellow.add(letter);
    }));
    const open = Array.from(solution, (_,i)=>i).filter(i=>!green.has(i));
    if (open.length <= 1) return {reason:"Manca una sola posizione. Prova a completarla tu!"};
    const preferred = open.filter(i=>yellow.has(solution[i]));
    for (const c of boardState[rowIndex]) used.add(c);
    const available = [..."aeioubcdfghlmnpqrstvz"].filter(c=>!used.has(c) && !solution.includes(c));
    return {positions:preferred.length ? preferred : open, available,
      count:Math.min(solution.length-1, available.length)};
  }

  function keys(game) {
    const result = {...game.letterEvaluations};
    const hint = game.hint;
    if (hint?.removed) for (const c of hint.removed) result[c]="absent";
    else if (hint) result[game.solution[hint.index]]="correct";
    return result;
  }

  function share(game) {
    return Array.from(game.solution,(_,i)=>game.hint.index===i ? "🟩" : "🟦").join("");
  }

  function render(game) {
    const hint = game.hint;
    const row = game.$board.querySelectorAll("game-row")[hint.row].shadowRoot.querySelector(".row");
    row.replaceChildren();
    const cut = hint.removed;
    row.setAttribute("aria-label",cut ? "Lettere escluse "+cut.join(", ") :
      "Posizione "+(hint.index+1)+", "+game.solution[hint.index]);
    for (let i=0;i<game.solution.length;i++) {
      const cell=document.createElement("span");
      const correct = hint.index===i;
      cell.textContent=correct ? game.solution[i] : cut ? (i===0?"💡":cut[i-1]||"·") : "·";
      cell.style.cssText="display:grid;place-items:center;text-transform:uppercase;font:bold clamp(18px,5vw,26px) system-ui;border-radius:4px;";
      cell.style.background=correct?"var(--color-correct)":"#dcebf7";
      cell.style.color=correct?"white":"#19486c";
      if(cut && i>0)cell.style.textDecoration="line-through";
      row.append(cell);
    }
    game.$keyboard.letterEvaluations=keys(game);
    for(const c of cut||[]) {
      const key=game.$keyboard.shadowRoot.querySelector('[data-key="'+c+'"]');
      if(key){key.disabled=true;key.style.cssText="opacity:.45;text-decoration:line-through;cursor:default";}
    }
    const button = game.shadowRoot.querySelector("#hint");
    button.textContent="💡 Usato";
    button.disabled=true;
  }

  function mount(game,saved,save) {
    const banner = game.shadowRoot.querySelector("#release");
    if (localStorage.getItem("parle.release.2")) banner.hidden = true;
    banner.querySelector("button").onclick = () => {
      banner.hidden = true;
      game.sizeBoard();
      localStorage.setItem("parle.release.2", "closed");
    };
    game.sizeBoard();
    const button = game.shadowRoot.querySelector("#hint");
    game.hint=saved || null;
    if(saved){render(game);return}
    const reveal=box.querySelector("#position"), remove=box.querySelector("#removeKeys");
    const cancel=box.querySelector("#cancelHint");
    button.disabled=false;
    button.onclick=()=>{
      const options=choices(game);
      reveal.hidden=!!options.reason;
      remove.hidden=!options.count;
      remove.querySelector("span").textContent=options.count===1?"Elimina una lettera":"Elimina "+options.count+" lettere";
      box.querySelector("#hintTitle").textContent=options.reason?"Aiuto":"Scegli un aiuto";
      box.querySelector("#hintText").textContent=options.reason ||
        "La scelta consuma un tentativo. Puoi usarla una sola volta per partita.";
      cancel.textContent=options.reason?"Chiudi":"Annulla";
      box.showModal();
    };
    box.addEventListener("close",()=>button.blur());
    cancel.onclick=()=>box.close();
    function spend(cut) {
      const o=choices(game);
      if(!box.open || o.reason || (cut && !o.count)) return;
      const row=game.rowIndex;
      const hint={row};
      if(cut){
        hint.removed=[];
        while(hint.removed.length<o.count){
          const c=pick(o.available);
          o.available.splice(o.available.indexOf(c),1);
          hint.removed.push(c);
        }
      } else hint.index=pick(o.positions);
      const partial=game.boardState[row];
      game.boardState[row]="";
      game.hint=hint;
      game.rowIndex++;
      save({hint,rowIndex:game.rowIndex,boardState:game.boardState,lastPlayedTs:Date.now()});
      render(game);
      box.close();
      game.boardState[game.rowIndex]="";
      game.tileIndex=0;
      for(const c of partial)game.addLetter(c);
      game.addToast(cut?"Escluse "+hint.removed.join(" · ").toUpperCase():"Posizione "+(hint.index+1)+" rivelata",1800);
    }
    reveal.onclick=()=>spend(false);
    remove.onclick=()=>spend(true);
  }
  return {mount,keys,choices,share};
})();
