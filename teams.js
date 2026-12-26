(function () {
  "use strict";
  var apiBase = window.TEAM_CONFIG?.API_BASE_URL?.replace(/\/$/, "");
  if (!apiBase) return;

  var stats = window.PersonalStatistics;
  var deviceStorageKey = stats.profileStorageKey(apiBase);
  var invitationKey = "wordleTeamInvite.v3";
  var deviceKey = stats.teamProfile(localStorage, apiBase)?.deviceKey ?? null;
  function readInvitationLink() {
    var page = new URL(location.href);
    var fragment = new URLSearchParams(page.hash.slice(1));
    var linkToken = fragment.get("invite") || page.searchParams.get("invite");
    if (!linkToken) return false;
    sessionStorage.setItem(invitationKey, linkToken);
    page.searchParams.delete("invite");
    if (fragment.has("invite")) {
      fragment.delete("invite");
      page.hash = fragment.toString();
    }
    history.replaceState(null, "", page.href);
    return true;
  }
  readInvitationLink();

  var memberships = null, nickname = "", invitePreview = null, creation = null;
  var opening = null, membershipRequest = null, activeStats = null;
  var syncPromise = null, syncAgain = false;
  var dialog = document.createElement("dialog");
  dialog.className = "team-dialog";
  dialog.setAttribute("aria-labelledby", "teams-title");
  dialog.innerHTML = [
    '<header><h2 id="teams-title">Squadra</h2><button class="secondary close" aria-label="Chiudi">&times;</button></header>',
    '<main class="team-panel"><p class="status" role="status" hidden></p>',
    '<section class="invitation" aria-labelledby="team-invite-heading" hidden>',
    '<h3 id="team-invite-heading">Invito a una squadra</h3><p class="invite-summary"></p>',
    '<p class="invite-blocked" hidden>Lascia la tua squadra attuale per accettare questo invito.</p>',
    '<form id="accept-invite"><input name="nickname" maxlength="40" placeholder="Il tuo nickname" aria-label="Il tuo nickname" required>',
    '<button>Unisciti alla squadra</button><button type="button" class="secondary decline">Rifiuta</button></form></section>',
    '<section class="create-section" hidden><h3>Crea una squadra</h3>',
    '<form id="create"><input name="name" maxlength="80" placeholder="Nome della squadra" aria-label="Nome della squadra" required>',
    '<input name="nickname" maxlength="40" placeholder="Il tuo nickname" aria-label="Il tuo nickname" required>',
    '<button>Crea squadra</button></form></section>',
    '<section class="my-teams" hidden></section></main>'
  ].join("");
  document.body.appendChild(dialog);

  var panel = dialog.querySelector("main");
  var status = panel.querySelector(".status");
  var management = panel.querySelector(".my-teams");
  var teamTitle = dialog.querySelector("#teams-title");
  var scorePanel = document.createElement("section");
  scorePanel.className = "team-panel score-panel";
  scorePanel.innerHTML = '<div class="standings"></div><p class="result-status" role="status" hidden></p>'
    + '<button class="secondary retry-result" hidden>Riprova a inviare il risultato</button>';
  var standings = scorePanel.querySelector(".standings"), resultStatus = scorePanel.querySelector(".result-status");
  var createForm = panel.querySelector("#create"), inviteForm = panel.querySelector("#accept-invite");
  var invitation = panel.querySelector(".invitation");
  var acceptButton = inviteForm.querySelector('button:not([type="button"])'), inviteBlocked = panel.querySelector(".invite-blocked");
  var retryResult = scorePanel.querySelector(".retry-result");
  var game = document.querySelector("game-app");
  var openButton = game.shadowRoot.querySelector(".team-open");
  var teamBadge = document.createElement("span");
  teamBadge.hidden = true;
  openButton.append(teamBadge);
  game.shadowRoot.querySelector("#rankings").onclick = async function () {
    try {
      if (memberships === null && deviceKey) await refresh();
      if (!memberships?.length) return openTeams();
      const stats = game.showStatsModal();
      stats.shadowRoot.querySelector(".personal-statistics").open = false;
    } catch { openTeams(); }
  };
  function show(message) {
    status.textContent = message;
    status.hidden = !message;
  }
  function showResult(message) {
    resultStatus.textContent = message;
    resultStatus.hidden = !message;
  }
  function message(error) {
    switch (error.message) {
      case "team_limit_reached": return "Lascia la tua squadra attuale prima di crearne un’altra o unirti a un’altra.";
      case "team_creation_conflict": return "Questa richiesta è già stata usata. Riprova a creare la squadra.";
      case "profile_required": return "Scegli un nickname per continuare.";
      case "invalid_invite": return "Questo invito non è valido o è scaduto.";
      case "forbidden": return "Questa azione non è disponibile per il tuo profilo.";
      case "use_leave_team": return "Usa «Lascia la squadra» per uscire.";
      case "invalid_member": return "Questo membro non è più disponibile. Ricarica la squadra.";
      case "invalid_input": return "Controlla il nome e il nickname.";
      case "invalid_puzzle": return "Il riepilogo è disponibile per la sfida di oggi e quella di ieri.";
      case "storage_unavailable":
      case "sql_unavailable": return "Le squadre non sono disponibili in questo momento. Riprova tra poco.";
      default: return "Operazione non riuscita. Riprova tra poco.";
    }
  }
  function ensureDevice() {
    if (deviceKey) return;
    var cached = stats.teamProfile(localStorage, apiBase)?.deviceKey;
    if (cached) {
      deviceKey = cached;
      return;
    }
    var bytes = crypto.getRandomValues(new Uint8Array(32));
    var key = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    localStorage.setItem(deviceStorageKey, key);
    deviceKey = key;
  }
  async function api(path, method = "GET", data, isPublic = false) {
    var headers = {};
    if (!isPublic && deviceKey) headers.Authorization = "Bearer " + deviceKey;
    if (data !== undefined) headers["Content-Type"] = "application/json";
    var response = await fetch(apiBase + path, {
      method, headers, body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(120000)
    });
    var result = await response.json().catch(function () { return {}; });
    if (!response.ok) {
      var error = new Error(result.error);
      error.status = response.status;
      throw error;
    }
    return result;
  }
  function updateForm() {
    [createForm, inviteForm].forEach(function (form) {
      form.elements.nickname.hidden = Boolean(nickname);
      form.elements.nickname.required = !nickname;
    });
    var blocked = invitePreview && memberships?.length;
    inviteBlocked.hidden = !blocked;
    if (blocked) {
      inviteBlocked.textContent = memberships.some(team => team.id === invitePreview.id)
        ? "Fai già parte di questa squadra."
        : "Lascia la tua squadra attuale per accettare questo invito.";
    }
    acceptButton.disabled = memberships === null || Boolean(blocked);
    invitation.hidden = !invitePreview;
    var team = memberships?.[0];
    panel.querySelector(".create-section").hidden = Boolean(invitePreview) || Boolean(team);
    management.hidden = !team;
    teamTitle.textContent = team?.name ?? "Squadra";
    teamBadge.textContent = team?.name ?? "";
    teamBadge.title = team?.name ?? "";
    openButton.title = team?.name || "Squadra";
  }
  function refresh() {
    if (!membershipRequest) {
      membershipRequest = (deviceKey ? api("/teams") : Promise.resolve({ teams: [] }))
        .then(function (result) {
          memberships = result.teams;
          nickname = result.nickname ?? memberships[0]?.nickname ?? "";
          updateForm();
        }).finally(function () { membershipRequest = null; });
    }
    return membershipRequest;
  }
  function renderManagement() {
    management.replaceChildren();
    var team = memberships?.[0];
    if (team) showManagement(team);
  }
  function renderStatistics() {
    if (!activeStats?.isConnected) return;
    var team = memberships?.[0];
    standings.replaceChildren();
    if (!team) scorePanel.remove();
    activeStats.showTeamResults(team ? scorePanel : null, team?.name, Boolean(team?.owner));
    if (team) showStandings(team);
  }
  async function refreshTeamsPanel() {
    await refresh();
    renderManagement();
    renderStatistics();
  }
  async function preview() {
    var token = sessionStorage.getItem(invitationKey);
    if (!token) return;
    try {
      var detail = await api("/invites/preview", "POST", { token }, true);
      if (sessionStorage.getItem(invitationKey) !== token) return;
      invitePreview = { token, id: detail.id, name: detail.name };
      panel.querySelector(".invite-summary").textContent = detail.inviter + " ti invita a unirti alla squadra «" + detail.name + "».";
      updateForm();
    } catch (error) {
      if (sessionStorage.getItem(invitationKey) !== token) return;
      if (error.message === "invalid_invite") dismissInvitation();
      throw error;
    }
  }
  function dismissInvitation() {
    invitePreview = null;
    sessionStorage.removeItem(invitationKey);
    updateForm();
  }
  function openTeams() {
    if (!dialog.open) {
      management.replaceChildren();
      dialog.showModal();
    }
    if (opening) return opening;
    show("Caricamento delle squadre…");
    opening = (async function () {
      var membershipError;
      try {
        await refresh();
        renderManagement();
      } catch (error) { membershipError = error; }
      try {
        await preview();
        show(membershipError ? message(membershipError) : "");
      } catch (error) { show(message(error)); }
    })().finally(function () { opening = null; });
    return opening;
  }
  function pendingMessage(items) {
    if (items.some(item => item.status === "expired")) return "Un risultato è scaduto prima della pubblicazione.";
    if (items.some(item => item.status === "conflict")) return "Un risultato registrato non coincide con quello di questo browser.";
    return items.length ? "Hai risultati in attesa di invio." : "";
  }
  function sync() {
    if (!deviceKey || !memberships?.length) return Promise.resolve();
    if (syncPromise) { syncAgain = true; return syncPromise; }
    syncPromise = (async function () {
      do {
        syncAgain = false;
        var previous = PendingResults.read(localStorage).some(item => item.account === deviceKey && item.status === "pending");
        var items = await PendingResults.flush(localStorage, deviceKey, async function (result) {
          try { await api("/results", "POST", result); return { status: 200 }; }
          catch (error) { return { status: error.status || 0, error: error.message }; }
        });
        retryResult.hidden = !items.some(item => item.status === "pending" && item.error);
        if (items.length || previous) showResult(pendingMessage(items) || "Risultato inviato.");
      } while (syncAgain);
    })().finally(function () { syncPromise = null; });
    return syncPromise;
  }
  async function publish(result) {
    try {
      PendingResults.put(localStorage, deviceKey, result);
      await sync();
    } catch (error) { showResult(message(error)); }
  }
  function pendingResult(puzzleId) {
    return PendingResults.read(localStorage).find(item => item.account === deviceKey && item.puzzleId === puzzleId);
  }
  function completedResult(puzzleId) {
    if (game.puzzleId !== puzzleId || !["WIN", "FAIL"].includes(game.gameStatus) ||
        stats.blocksTeamBackfill(localStorage, puzzleId)) return null;
    return { puzzleId, attempts: game.gameStatus === "WIN" ? game.rowIndex : null, hints: game.hints?.length ?? 0 };
  }
  function inviteActions(team) {
    var actions = document.createElement("div");
    actions.className = "invite-actions";
    var generate = document.createElement("button");
    generate.textContent = "Crea link di invito";
    actions.appendChild(generate);

    generate.onclick = async function () {
      generate.disabled = true;
      show("Creazione del link di invito…");
      try {
        var result = await api("/teams/" + encodeURIComponent(team.id) + "/invites", "POST", {});
        if (!actions.isConnected) return;
        var url = new URL(location.pathname, location.origin);
        url.hash = "invite=" + result.token;

        var copy = document.createElement("button");
        copy.textContent = "Copia invito";
        copy.onclick = async function () {
          try {
            await navigator.clipboard.writeText(url.href);
            show("Link di invito copiato.");
          } catch {
            show("Il browser non ha copiato il link. Riprova con il pulsante.");
          }
        };
        var shareData = { title: "Invito alla squadra «" + team.name + "»", url: url.href };
        if (typeof navigator.share === "function" && (typeof navigator.canShare !== "function" || navigator.canShare(shareData))) {
          var share = document.createElement("button");
          share.textContent = "Condividi invito";
          share.onclick = async function () {
            try {
              await navigator.share(shareData);
            } catch (error) {
              if (error.name !== "AbortError") show("Condivisione non riuscita. Puoi usare «Copia invito».");
            }
          };
          copy.className = "copy-invite-link";
          actions.replaceChildren(share, copy);
          share.focus();
        } else {
          actions.replaceChildren(copy);
          copy.focus();
        }
        show("");
      } catch (error) {
        if (actions.isConnected) show(message(error));
      } finally {
        generate.disabled = false;
      }
    };
    return actions;
  }

  function showManagement(team) {
    var section = document.createElement("section");
    section.className = "current-team";
    management.appendChild(section);
    var actions = document.createElement("div");
    actions.className = "actions";
    section.appendChild(actions);
    if (window.TeamBoard && team.announcements) {
      const board = document.createElement("button");
      board.className = "board-open";
      board.textContent = team.owner ? "Gestisci annunci" : "Bacheca";
      board.onclick = () => window.TeamBoard.open(team, api);
      actions.appendChild(board);
    }
    actions.appendChild(inviteActions(team));
    var leave = document.createElement("button");
    leave.className = "leave-team";
    leave.textContent = "Lascia la squadra";
    leave.onclick = async function () {
      var notice = "Vuoi lasciare la squadra «" + team.name + "»? Gli inviti che hai creato verranno revocati.";
      if (!window.confirm(notice)) return;
      leave.disabled = true;
      try {
        await api("/teams/" + encodeURIComponent(team.id) + "/membership", "DELETE");
        await refreshTeamsPanel();
        show("Hai lasciato la squadra «" + team.name + "».");
      } catch (error) { show(message(error)); }
      finally { leave.disabled = false; }
    };
    actions.appendChild(leave);
    if (!team.owner) return;

    var manager = document.createElement("details");
    manager.className = "member-manager";
    manager.innerHTML = "<summary>Gestisci membri</summary><p role='status'></p><ul></ul>";
    var memberList = manager.querySelector("ul");
    section.appendChild(manager);

    var memberStatus = manager.querySelector("p");
    var path = "/teams/" + encodeURIComponent(team.id) + "/members";
    manager.ontoggle = function () {
      if (manager.open) loadMembers();
    };
    async function loadMembers() {
      memberStatus.textContent = "Caricamento dei membri…";
      memberList.replaceChildren();
      try {
        var data = await api(path);
        if (!manager.isConnected || !dialog.open) return;
        showManageableMembers(data.members);
        memberStatus.textContent = data.members.length ? "" : "Sei l’unico membro della squadra.";
      } catch (error) {
        if (!manager.isConnected || !dialog.open) return;
        memberStatus.textContent = message(error);
        if (error.status === 403) await refreshTeamsPanel().catch(function () {});
      }
    }

    function showManageableMembers(members) {
      memberList.replaceChildren();
      for (const member of members ?? []) {
        var row = document.createElement("li"), name = document.createElement("span");
        name.textContent = member.nickname;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "secondary remove-member";
        remove.textContent = "Rimuovi";
        remove.setAttribute("aria-label", "Rimuovi " + member.nickname);
        remove.onclick = async function () {
          if (!window.confirm("Vuoi rimuovere «" + member.nickname + "» dalla squadra?")) return;
          remove.disabled = true;
          try {
            await api(path + "/" + encodeURIComponent(member.membershipId), "DELETE");
            show("Hai rimosso «" + member.nickname + "» dalla squadra.");
            await loadMembers();
            if (manager.isConnected) manager.querySelector("summary").focus();
          } catch (error) {
            show(message(error));
            if (error.status === 403) await loadMembers();
          } finally {
            remove.disabled = false;
          }
        };
        row.append(name, remove);
        memberList.appendChild(row);
      }
    }

  }

  async function teamStandings(team, puzzleId, stillOpen) {
    var path = "/teams/" + encodeURIComponent(team.id) + "?puzzleId=" + encodeURIComponent(puzzleId);
    var data = await api(path);
    var local = completedResult(puzzleId);
    var pending = pendingResult(puzzleId);
    if (local && !data.reveal && !pending && memberships?.[0]?.id === team.id && stillOpen()) {
      await publish(local);
      pending = pendingResult(puzzleId);
      if (!pending && stillOpen()) data = await api(path);
    }
    return { data, local, pending };
  }

  function publishAfterJoining() {
    var team = memberships?.[0];
    var puzzleId = game.puzzleId;
    if (!team || activeStats?.isConnected || !completedResult(puzzleId)) return;
    teamStandings(team, puzzleId, function () { return true; })
      .catch(function (error) { showResult(message(error)); });
  }

  function showStandings(team) {
    var ranking = document.createElement("div");
    standings.appendChild(ranking);
    var legend = document.createElement("details");
    legend.className = "points-legend";
    legend.innerHTML = "<summary>Legenda dei punti</summary>"
      + "<p>Una soluzione in 1, 2, 3, 4, 5 o 6 mosse vale rispettivamente 6, 5, 4, 3, 2 o 1 punto. Ogni aiuto costa 1 punto, fino a due aiuti. Il minimo è zero. Una sfida non risolta vale 0 punti.</p>"
      + "<p>La settimana va da lunedì a domenica. Il Campionato assegna 10, 6 e 4 punti ai primi tre di ogni settimana conclusa, 1 agli altri partecipanti e 0 agli assenti. A pari merito si condivide il premio e si salta il posto successivo. Si considerano le iscrizioni attuali.</p>";
    standings.appendChild(legend);

    async function loadStandings() {
      ranking.textContent = "Caricamento della classifica…";
      try {
        await (syncPromise || sync());
        if (!ranking.isConnected) return;
        var puzzleId = game.puzzleId;
        var { data, local, pending } = await teamStandings(team, puzzleId, function () { return ranking.isConnected; });
        if (!ranking.isConnected) return;

        var localStatus = pending?.status === "pending" ? "In attesa di invio"
          : pending ? "Non pubblicato"
          : data.reveal ? "Non conteggiato in questa squadra" : "Non pubblicato";
        const periods = document.createElement("div");
        periods.className = "periods";
        const boards = [document.createElement("div"), document.createElement("div")];
        boards[0].append(podium(data.members), standingsTable(data.members, "Classifica settimanale", "Punti della settimana", puzzleId, local, localStatus));
        if (data.championshipMembers?.some(m => m.rounds.length)) boards[1].append(podium(data.championshipMembers));
        boards[1].append(championshipTable(data.championshipMembers));
        const buttons = ["Settimana", "Campionato"].map((label, index) => {
          const button = document.createElement("button");
          button.textContent = label;
          button.onclick = () => {
            boards.forEach((board, i) => {
              board.hidden = index !== i;
              buttons[i].setAttribute("aria-pressed", String(index === i));
            });
          };
          periods.append(button);
          return button;
        });
        buttons[0].click();
        var rankings = [periods, ...boards];
        var ownWeek = data.members.find(member => member.isYou);
        var seasonRank = data.championshipMembers?.find(member => member.isYou && member.rounds.length)?.rank;
        if (ownWeek) {
          rankings.unshift(positionMessage(ownWeek, data.members, seasonRank));
        }
        ranking.replaceChildren(...rankings);
        if (!data.reveal) {
          var spoilerNotice = document.createElement("p");
          spoilerNotice.textContent = "Gli esiti della sfida compaiono dopo la pubblicazione del tuo risultato.";
          ranking.appendChild(spoilerNotice);
        }
      } catch (error) {
        if (!ranking.isConnected) return;
        if (error.status === 403) {
          try {
            await refresh();
            if (memberships[0]?.id !== team.id) {
              renderManagement();
              renderStatistics();
              return;
            }
          } catch { /* The ranking retry also checks membership. */ }
        }
        ranking.textContent = message(error) + " ";
        var retry = document.createElement("button");
        retry.className = "secondary";
        retry.textContent = "Riprova a caricare le classifiche";
        retry.onclick = loadStandings;
        ranking.appendChild(retry);
      }
    }
    loadStandings();
  }
  function positionMessage(own, members, seasonRank) {
    var position = document.createElement("p");
    var icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    var comment;
    if (members.length === 1) {
      icon.textContent = "🌱";
      comment = "Si parte! Invita qualcuno a giocare.";
    } else if (own.rank === 1 && members.every(member => member.rank === 1)) {
      icon.textContent = "🤝";
      comment = "Tutti alla pari. Chi farà il primo scatto?";
    } else if (own.rank === 1) {
      icon.textContent = "🏆";
      comment = members.some(member => !member.isYou && member.rank === 1)
        ? "Sei in testa a pari merito. Chi la spunterà?"
        : "Sei in vetta! Ora prova a tenerti il primo posto.";
    } else if (own.rank === members[members.length - 1].rank) {
      icon.textContent = "💪";
      comment = "La rimonta comincia dalla prossima parola!";
    } else {
      icon.textContent = "🎯";
      comment = "Una buona partita può farti guadagnare posizioni!";
    }
    position.className = "rank-message";
    position.append(icon, " " + own.rank + "º posto questa settimana"
      + (seasonRank ? " · " + seasonRank + "º in campionato. " : ". ") + comment);
    return position;
  }
  function resultLabel(attempts, hints) {
    if (attempts === null) return "Non risolto";
    return (attempts === 1 ? "1 mossa" : attempts + " mosse") + (hints ? " · " + hints + (hints === 1 ? " aiuto" : " aiuti") : "");
  }
  function podium(members) {
    const group = document.createElement("div");
    group.className = "podium";
    for (const index of [1,0,2]) {
      const member = members[index];
      if (!member) continue;
      const column = document.createElement("div");
      const name = document.createElement("b");
      name.textContent = member.nickname;
      const place = document.createElement("span");
      place.textContent = member.rank + "°";
      place.dataset.rank = member.rank;
      column.append(name, place);
      group.append(column);
    }
    return group;
  }
  function championshipTable(members) {
    const section = document.createElement("section");
    section.className = "championship";
    section.innerHTML = "<h3>Campionato</h3><p>Settimane concluse · premi 10 / 6 / 4 / 1</p>";
    if (!members?.some(m => m.rounds.length)) {
      section.append("Nessuna settimana conclusa con risultati.");
      return section;
    }
    for (const member of members) {
      const row = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = member.rank + "° " + member.nickname + (member.isYou ? " (tu)" : "") + " · " + member.points + " pt";
      row.append(summary);
      if (!member.rounds.length) row.append("Nessuna partecipazione.");
      for (const round of member.rounds) {
        const line = document.createElement("p");
        const date = new Date(round.monday + "T12:00:00Z").toLocaleDateString("it-IT", { timeZone: "Europe/Rome" });
        line.textContent = "Dal " + date + " · " + round.rank + "° posto · +" + round.points;
        row.append(line);
      }
      section.append(row);
    }
    return section;
  }
  function standingsTable(members, title, pointsHeading, puzzleId, local, localStatus) {
    var table = document.createElement("table");
    table.innerHTML = '<caption></caption><thead><tr><th scope="col">Pos.</th><th scope="col">Giocatore</th><th scope="col">Ultimo risultato</th><th scope="col"></th></tr></thead>';
    table.querySelector("caption").textContent = title;
    table.querySelector("th:last-child").textContent = pointsHeading;
    var tbody = document.createElement("tbody");
    members.forEach(function (member) {
      var row = document.createElement("tr");
      if (member.isYou) row.className = "own-result";
      row.insertCell().textContent = member.rank;
      row.insertCell().textContent = member.isYou ? member.nickname + " (tu)" : member.nickname;
      var result = row.insertCell();
      var last = member.lastResult;
      var noteText;
      if (member.isYou && local && last?.puzzleId !== puzzleId) {
        result.textContent = resultLabel(local.attempts, local.hints);
        noteText = localStatus;
      } else if (last) {
        result.textContent = resultLabel(last.attempts, last.hints) + " (" + last.points + (last.points === 1 ? " punto)" : " punti)");
        if (last.puzzleId !== puzzleId) {
          noteText = member.played ? "Esito di questa sfida nascosto" : "Non ha giocato questa sfida";
        }
      } else if (member.played) {
        result.textContent = "Ha giocato";
        noteText = "Esito nascosto";
      } else {
        result.textContent = "Non ha giocato";
      }
      if (noteText) {
        var note = document.createElement("small");
        note.className = "last-result-note";
        note.textContent = noteText;
        result.appendChild(note);
      }
      row.insertCell().textContent = member.points;
      tbody.appendChild(row);
    });
    table.appendChild(tbody);
    return table;
  }
  async function showTeamSummary(stats) {
    if (!deviceKey || activeStats === stats) return;
    if (memberships === null) await refresh();
    if (!stats.isConnected || !memberships?.length) return;
    activeStats = stats;
    renderStatistics();
  }
  openButton.onclick = openTeams;
  dialog.querySelector(".close").onclick = function () { dialog.close(); };
  inviteForm.querySelector(".decline").onclick = function () {
    dismissInvitation();
    show("Invito rifiutato.");
  };
  inviteForm.onsubmit = async function (event) {
    event.preventDefault();
    if (!invitePreview || acceptButton.disabled) return;
    var selected = invitePreview;
    var decline = inviteForm.querySelector(".decline");
    acceptButton.disabled = decline.disabled = true;
    try {
      ensureDevice();
      await api("/invites/accept", "POST", {
        token: selected.token, confirmed: true, nickname: nickname ? undefined : inviteForm.elements.nickname.value
      });
      dismissInvitation();
      await refreshTeamsPanel();
      publishAfterJoining();
      show("Ora fai parte della squadra «" + selected.name + "».");
    } catch (error) {
      if (error.message === "invalid_invite") dismissInvitation();
      if (error.message === "team_limit_reached") await refreshTeamsPanel().catch(function () {});
      show(message(error));
    } finally {
      decline.disabled = false;
      updateForm();
    }
  };
  createForm.onsubmit = async function (event) {
    event.preventDefault();
    if (memberships?.length) return;
    var name = createForm.elements.name.value, button = createForm.querySelector("button");
    button.disabled = true;
    try {
      ensureDevice();
      if (creation?.name !== name) creation = { name, requestId: crypto.randomUUID() };
      await api("/teams", "POST", { ...creation, nickname: nickname ? undefined : createForm.elements.nickname.value });
      creation = null;
      createForm.reset();
      await refreshTeamsPanel();
      publishAfterJoining();
      show("Squadra creata.");
    } catch (error) {
      if (error.message === "team_creation_conflict") creation = null;
      if (error.message === "team_limit_reached") await refreshTeamsPanel().catch(function () {});
      show(message(error));
    }
    finally { button.disabled = false; }
  };
  retryResult.onclick = async function () {
    try {
      await sync();
      renderStatistics();
    } catch (error) { showResult(message(error)); }
  };
  window.addEventListener("game-results-opened", function (event) {
    showTeamSummary(event.detail.stats).catch(function (error) { show(message(error)); });
  });
  window.addEventListener("puzzle-completed", function (event) {
    if (!deviceKey) return;
    updateForm();
    if (memberships?.length) publish(event.detail);
    else if (memberships === null) refresh().then(function () {
      if (memberships.length) publish(event.detail);
    }).catch(function (error) { showResult(message(error)); });
  });
  window.addEventListener("online", function () {
    sync().then(function () {
      renderStatistics();
    }).catch(function (error) { showResult(message(error)); });
  });
  window.addEventListener("storage", function (event) {
    if (event.key === deviceStorageKey && event.oldValue && event.oldValue === deviceKey && event.newValue !== deviceKey) {
      location.reload();
    }
  });
  window.addEventListener("hashchange", function () {
    if (!readInvitationLink()) return;
    invitePreview = null;
    updateForm();
    if (opening) opening.then(openTeams);
    else openTeams();
  });
  if (sessionStorage.getItem(invitationKey)) game.startupDone.then(openTeams);
  else if (deviceKey) {
    // Membership loads alongside the rules. Restored results also wait for this queue.
    game.startupDone = Promise.all([game.startupDone, refresh()]).then(async function () {
      const team = memberships[0];
      if (!team || dialog.open || game.tileIndex) return;
      if (window.TeamBoard && team.announcements) await window.TeamBoard.unread(team, api);
      if (!dialog.open && !game.tileIndex) game.showStatsModal();
    }).catch(function (error) { show(message(error)); });
  }
})();
