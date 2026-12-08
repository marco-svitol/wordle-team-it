(function () {
  "use strict";
  var apiBase = window.TEAM_CONFIG?.API_BASE_URL?.replace(/\/$/, "");
  if (!apiBase) return;

  var deviceStorageKey = "wordleTeamDevice.v1:" + apiBase;
  var invitationKey = "wordleTeamInvite.v2";
  var deviceKey = localStorage.getItem(deviceStorageKey);
  if (!/^[A-Za-z0-9_-]{43}$/.test(deviceKey || "")) deviceKey = null;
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
  var opening = null, syncPromise = null, syncAgain = false;
  var dialog = document.createElement("dialog");
  dialog.className = "team-dialog";
  dialog.setAttribute("aria-labelledby", "teams-title");
  dialog.innerHTML = [
    '<header><h2 id="teams-title">Squadre</h2><button class="secondary close" aria-label="Chiudi">&times;</button></header>',
    '<main><p class="status" role="status" hidden></p>',
    '<section class="invitation" aria-labelledby="team-invite-heading" hidden>',
    '<h3 id="team-invite-heading">Invito a una squadra</h3><p class="invite-summary"></p>',
    '<p class="invite-blocked" hidden>Lascia la tua squadra attuale per accettare questo invito.</p>',
    '<form id="accept-invite"><input name="nickname" maxlength="40" placeholder="Il tuo nickname" aria-label="Il tuo nickname" required>',
    '<button>Unisciti alla squadra</button><button type="button" class="secondary decline">Rifiuta</button></form></section>',
    '<section class="create-section" hidden><h3>Crea una squadra</h3>',
    '<form id="create"><input name="name" maxlength="80" placeholder="Nome della squadra" aria-label="Nome della squadra" required>',
    '<input name="nickname" maxlength="40" placeholder="Il tuo nickname" aria-label="Il tuo nickname" required>',
    '<button>Crea squadra</button></form></section>',
    '<section class="my-teams" hidden><section class="details"></section>',
    '<p class="result-status" role="status" hidden></p>',
    '<button class="secondary submit-result" hidden>Invia il risultato</button>',
    '<button class="secondary retry-result" hidden>Riprova a inviare il risultato</button></section></main>'
  ].join("");
  document.body.appendChild(dialog);

  var status = dialog.querySelector(".status"), resultStatus = dialog.querySelector(".result-status");
  var details = dialog.querySelector(".details");
  var createForm = dialog.querySelector("#create"), inviteForm = dialog.querySelector("#accept-invite");
  var invitation = dialog.querySelector(".invitation"), submitResult = dialog.querySelector(".submit-result");
  var acceptButton = inviteForm.querySelector('button:not([type="button"])'), inviteBlocked = dialog.querySelector(".invite-blocked");
  var retryResult = dialog.querySelector(".retry-result");
  var game = document.querySelector("game-app");
  var openButton = document.createElement("button"), nicknameBadge = document.createElement("span");
  openButton.className = "team-open";
  openButton.style.cssText = "display:inline-grid;vertical-align:middle;background:none;border:0;cursor:pointer;color:var(--color-tone-1);font:inherit;font-weight:bold;line-height:1.15;padding:4px";
  nicknameBadge.style.cssText = "max-width:min(22vw,8rem);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:400";
  nicknameBadge.hidden = true;
  openButton.append("Squadre", nicknameBadge);
  game.shadowRoot.querySelector("header .menu:last-child").prepend(openButton);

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
      case "invalid_input": return "Controlla il nome e il nickname.";
      case "invalid_puzzle": return "Il riepilogo è disponibile per la sfida di oggi e quella di ieri.";
      case "sql_unavailable": return "Le squadre non sono disponibili in questo momento. Riprova tra poco.";
      default: return "Operazione non riuscita. Riprova tra poco.";
    }
  }
  function ensureDevice() {
    if (deviceKey) return;
    var cached = localStorage.getItem(deviceStorageKey);
    if (/^[A-Za-z0-9_-]{43}$/.test(cached || "")) {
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
    dialog.querySelector(".create-section").hidden = Boolean(invitePreview) || Boolean(memberships?.length);
    dialog.querySelector(".my-teams").hidden = !memberships?.length;
    nicknameBadge.textContent = nickname;
    nicknameBadge.title = nickname;
    nicknameBadge.hidden = !nickname || !memberships?.length;
    submitResult.hidden = !memberships?.length || !["WIN", "FAIL"].includes(game.gameStatus);
  }
  async function refresh() {
    var result = deviceKey ? await api("/teams") : { teams: [] };
    memberships = result.teams;
    nickname = result.nickname ?? memberships[0]?.nickname ?? "";
    updateForm();
  }
  async function refreshTeamsPanel() {
    await refresh();
    details.replaceChildren();
    memberships.forEach(showTeam);
  }
  async function preview() {
    var token = sessionStorage.getItem(invitationKey);
    if (!token) return;
    try {
      var detail = await api("/invites/preview", "POST", { token }, true);
      if (sessionStorage.getItem(invitationKey) !== token) return;
      invitePreview = { token, id: detail.id, name: detail.name };
      dialog.querySelector(".invite-summary").textContent = detail.inviter + " ti invita a unirti alla squadra «" + detail.name + "».";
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
    if (!dialog.open) dialog.showModal();
    if (!opening) {
      show("Caricamento delle squadre…");
      opening = Promise.all([refreshTeamsPanel(), preview()]).then(function () { show(""); })
        .catch(function (error) { show(message(error)); })
        .finally(function () { opening = null; });
    }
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
  function publish(result) {
    try {
      PendingResults.put(localStorage, deviceKey, result);
      sync().catch(function (error) { showResult(message(error)); });
    } catch (error) { showResult(message(error)); }
  }
  async function showTeam(team) {
    var section = document.createElement("section"), title = document.createElement("h3");
    section.className = "current-team";
    title.textContent = team.name;
    section.appendChild(title);
    details.appendChild(section);
    if (team.owner) {
      var invite = document.createElement("button"), inviteUrl;
      invite.textContent = "Copia link di invito";
      invite.onclick = async function () {
        invite.disabled = true;
        try {
          if (!inviteUrl) {
            var result = await api("/teams/" + encodeURIComponent(team.id) + "/invites", "POST", {});
            var url = new URL(location.pathname, location.origin);
            url.hash = "invite=" + result.token;
            inviteUrl = url.href;
          }
          await navigator.clipboard.writeText(inviteUrl);
          show("Link di invito copiato.");
        } catch (error) {
          show(inviteUrl ? "Il browser non ha copiato il link. Riprova con il pulsante." : message(error));
        } finally {
          invite.disabled = false;
        }
      };
      section.appendChild(invite);
    }
    var ranking = document.createElement("div");
    ranking.textContent = "Caricamento della classifica…";
    section.appendChild(ranking);
    var leave = document.createElement("button");
    leave.className = "secondary leave-team";
    leave.textContent = "Lascia la squadra";
    leave.onclick = async function () {
      var notice = "Vuoi lasciare la squadra «" + team.name + "»?";
      if (team.owner) notice += " Gli inviti già creati verranno revocati.";
      if (!window.confirm(notice)) return;
      leave.disabled = true;
      try {
        await api("/teams/" + encodeURIComponent(team.id) + "/membership", "DELETE");
        await refreshTeamsPanel();
        show("Hai lasciato la squadra «" + team.name + "».");
      } catch (error) { show(message(error)); }
      finally { leave.disabled = false; }
    };
    section.appendChild(leave);
    try {
      var data = await api("/teams/" + encodeURIComponent(team.id));
      ranking.replaceChildren(standingsTable(data, "Oggi"));
    } catch (error) { ranking.textContent = message(error); }
  }
  function standingsTable(data, resultHeading) {
    var table = document.createElement("table");
    table.innerHTML = '<thead><tr><th scope="col">Pos.</th><th scope="col">Giocatore</th><th scope="col"></th><th scope="col">Punti</th></tr></thead>';
    table.querySelector("th:nth-child(3)").textContent = resultHeading;
    var tbody = document.createElement("tbody");
    data.members.forEach(function (member) {
      var row = document.createElement("tr");
      if (member.isYou) row.className = "own-result";
      var name = member.isYou ? member.nickname + " (tu)" : member.nickname;
      var result = !member.played ? "Non giocato" : !data.reveal ? "Giocato" : member.attempts === null ? "X/6" : member.attempts + "/6";
      [member.rank, name, result, member.points].forEach(function (value) {
        var cell = document.createElement("td"); cell.textContent = String(value); row.appendChild(cell);
      });
      tbody.appendChild(row);
    });
    table.appendChild(tbody);
    return table;
  }
  async function showTeamSummary(detail) {
    if (!deviceKey || typeof detail.stats.showTeamResults !== "function") return;
    if (memberships === null) await refresh();
    if (!memberships?.length || !detail.stats.isConnected) return;
    var teams = memberships;
    var panel = document.createElement("section"), heading = document.createElement("h2"), outcome = document.createElement("p");
    panel.className = "team-summary";
    heading.textContent = teams.length === 1 ? "Risultati della tua squadra" : "Risultati delle tue squadre";
    outcome.textContent = "Il tuo risultato: " + (detail.attempts ?? "X") + "/6";
    panel.append(heading, outcome);
    var selectedTeam = teams[0];
    if (teams.length > 1) {
      var label = document.createElement("label"), picker = document.createElement("select");
      label.className = "team-switcher";
      label.textContent = "Squadra";
      picker.setAttribute("aria-label", "Squadra");
      teams.forEach(function (team) {
        var option = document.createElement("option");
        option.value = team.id;
        option.textContent = team.name;
        picker.appendChild(option);
      });
      picker.onchange = function () {
        selectedTeam = teams.find(function (team) { return team.id === picker.value; });
        loadStandings();
      };
      label.appendChild(picker);
      panel.appendChild(label);
    }
    var feedback = document.createElement("p"), standings = document.createElement("div"), action = document.createElement("button");
    feedback.setAttribute("role", "status");
    action.hidden = true;
    panel.append(feedback, standings, action);
    detail.stats.showTeamResults(panel);

    var loadNumber = 0;
    async function loadStandings() {
      var number = ++loadNumber, team = selectedTeam;
      action.hidden = true;
      feedback.textContent = "Caricamento della classifica…";
      standings.replaceChildren();
      try {
        await (syncPromise || sync());
        if (number !== loadNumber || !detail.stats.isConnected) return;
        var data = await api("/teams/" + encodeURIComponent(team.id) + "?puzzleId=" + encodeURIComponent(detail.puzzleId));
        if (number !== loadNumber || !detail.stats.isConnected) return;
        var table = standingsTable(data, "Esito");
        table.createCaption().textContent = "Classifica settimanale · " + team.name;
        standings.appendChild(table);
        var pending = PendingResults.read(localStorage).find(function (item) {
          return item.account === deviceKey && item.puzzleId === detail.puzzleId;
        });
        feedback.textContent = pending ? pendingMessage([pending]) : "";
        if (pending?.status === "pending") {
          action.textContent = "Riprova a inviare il risultato";
          action.onclick = loadStandings;
          action.hidden = false;
        } else if (!pending && !data.reveal) {
          feedback.textContent = "Invia il tuo risultato per vedere gli esiti della squadra.";
          action.textContent = "Invia il risultato";
          action.onclick = function () {
            try {
              PendingResults.put(localStorage, deviceKey, { puzzleId: detail.puzzleId, attempts: detail.attempts });
              loadStandings();
            } catch (error) { feedback.textContent = message(error); }
          };
          action.hidden = false;
        }
      } catch (error) {
        if (number !== loadNumber || !detail.stats.isConnected) return;
        feedback.textContent = message(error);
        action.textContent = "Riprova a caricare la classifica";
        action.onclick = loadStandings;
        action.hidden = false;
      }
    }
    await loadStandings();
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
      show("Squadra creata.");
    } catch (error) {
      if (error.message === "team_creation_conflict") creation = null;
      if (error.message === "team_limit_reached") await refreshTeamsPanel().catch(function () {});
      show(message(error));
    }
    finally { button.disabled = false; }
  };
  submitResult.onclick = function () {
    publish({ puzzleId: game.puzzleId, attempts: game.gameStatus === "WIN" ? game.rowIndex : null });
  };
  retryResult.onclick = function () { sync().catch(function (error) { showResult(message(error)); }); };
  window.addEventListener("game-results-opened", function (event) {
    showTeamSummary(event.detail).catch(function (error) { showResult(message(error)); });
  });
  window.addEventListener("puzzle-completed", function (event) {
    if (!deviceKey) return;
    updateForm();
    if (memberships?.length) publish(event.detail);
    else if (memberships === null) refresh().then(function () {
      if (memberships.length) publish(event.detail);
    }).catch(function (error) { showResult(message(error)); });
  });
  window.addEventListener("online", function () { sync().catch(function (error) { showResult(message(error)); }); });
  window.addEventListener("hashchange", function () {
    if (!readInvitationLink()) return;
    invitePreview = null;
    updateForm();
    if (opening) opening.then(openTeams);
    else openTeams();
  });
  if (sessionStorage.getItem(invitationKey)) openTeams();
  else if (deviceKey) refresh().then(function () {
    if (memberships.length) return sync();
  }).catch(function (error) { show(message(error)); });
})();
