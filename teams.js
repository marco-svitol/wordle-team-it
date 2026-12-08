(function () {
  "use strict";
  var config = window.TEAM_CONFIG, account = null, client = null, initPromise = null, syncing = false, syncAgain = false;
  var invitationKey = "teamInvite.v1";
  var params = new URL(location.href);
  var token = params.searchParams.get("invite");
  if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) {
    sessionStorage.setItem(invitationKey, token);
    params.searchParams.delete("invite");
    history.replaceState(null, "", params.href);
  }
  var dialog = document.createElement("dialog");
  dialog.className = "team-dialog";
  dialog.innerHTML = '<header><h2>Squadre</h2><button class="secondary close" aria-label="Chiudi">&times;</button></header><main><p class="status" role="status" aria-live="polite"></p><div class="actions"><button data-action="login">Accedi</button><button class="secondary" data-action="logout" hidden>Esci</button><button class="secondary" data-action="sync" hidden>Riprova sincronizzazione</button><button class="secondary" data-action="submit" hidden>Invia risultato</button></div><div class="signed" hidden><h3>Profilo</h3><form id="nickname"><input name="nickname" maxlength="40" placeholder="Nickname" aria-label="Nickname" required><button>Salva</button></form><h3>Le tue squadre</h3><p class="team-limit" aria-live="polite"></p><form id="create"><input name="name" maxlength="80" placeholder="Nome squadra" aria-label="Nome squadra" required><button>Crea</button></form><ul class="teams"></ul><section class="details"></section></div></main>';
  document.body.appendChild(dialog);
  var status = dialog.querySelector(".status"), list = dialog.querySelector(".teams"), details = dialog.querySelector(".details");
  var teamCount = dialog.querySelector(".team-limit"), createForm = dialog.querySelector("#create");
  var openButton = document.createElement("button");
  openButton.className = "team-open";
  openButton.style.cssText = "background:none;border:0;cursor:pointer;color:var(--color-tone-1);font:inherit;font-weight:bold;padding:4px";
  openButton.textContent = "Squadre";
  document.querySelector("game-app").shadowRoot.querySelector("header .menu:last-child").prepend(openButton);

  function show(message) { status.textContent = message; }
  function configured() { return config && ["API_BASE_URL", "ENTRA_EXTERNAL_TENANT_ID", "ENTRA_AUTHORITY", "SPA_CLIENT_ID", "API_SCOPE", "SPA_REDIRECT_URI"].every(function (key) { return !!config[key]; }); }
  function accountKey(candidate = account) {
    var claims = candidate && candidate.idTokenClaims;
    if (!claims || typeof claims.tid !== "string" || typeof claims.oid !== "string" || !claims.oid) return null;
    var tenant = claims.tid.toLowerCase();
    return tenant === config.ENTRA_EXTERNAL_TENANT_ID.toLowerCase() ? tenant + ":" + claims.oid.toLowerCase() : null;
  }
  function loadMsal() {
    if (window.msal) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@azure/msal-browser@3.28.1/lib/msal-browser.min.js";
      script.integrity = "sha384-B5PXeUfgiegchZiX5iMRssMrHd9NfPhFnITob1HyW1CY76udptWpBsniaDsH/+BY";
      script.crossOrigin = "anonymous";
      script.onload = resolve;
      script.onerror = function () { reject(new Error("Accesso non disponibile")); };
      document.head.appendChild(script);
    });
  }
  async function initialize() {
    if (!configured()) throw new Error("Squadre non configurate");
    if (!initPromise) initPromise = (async function () {
      await loadMsal();
      client = new msal.PublicClientApplication({ auth: { clientId: config.SPA_CLIENT_ID, authority: config.ENTRA_AUTHORITY, redirectUri: config.SPA_REDIRECT_URI }, cache: { cacheLocation: "sessionStorage" } });
      await client.initialize();
      var response = await client.handleRedirectPromise();
      if (response && response.account) {
        account = accountKey(response.account) ? response.account : null;
      } else {
        var active = client.getActiveAccount();
        if (accountKey(active)) {
          account = active;
        } else {
          var cachedPlayers = client.getAllAccounts().filter(candidate => accountKey(candidate));
          // With no valid active account, only resume an unambiguous cached session.
          account = cachedPlayers.length === 1 ? cachedPlayers[0] : null;
        }
      }
      client.setActiveAccount(account);
    })().catch(function (error) { initPromise = null; throw error; });
    return initPromise;
  }
  async function api(path, method, data) {
    var auth = await client.acquireTokenSilent({ account: account, scopes: [config.API_SCOPE] });
    var response = await fetch(config.API_BASE_URL.replace(/\/$/, "") + path, {
      method: method || "GET", headers: { Authorization: "Bearer " + auth.accessToken, "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(120000)
    });
    var result = await response.json().catch(function () { return {}; });
    if (!response.ok) { var error = new Error(result.error || "Errore API"); error.status = response.status; throw error; }
    return result;
  }
  function message(error) {
    if (error.message === "team_limit_reached") return "Hai raggiunto il limite di squadre per giocatore.";
    if (error.status === 503 || error.name === "TypeError" || error.name === "TimeoutError") return "Servizio temporaneamente non disponibile. I risultati pendenti sono conservati.";
    if (error.status === 401 || error.name === "InteractionRequiredAuthError") return "Accesso scaduto: accedi nuovamente.";
    return error.message || "Errore di sincronizzazione";
  }
  function pendingMessage(items) {
    var expired = items.filter(function (item) { return item.status === "expired"; }).length;
    var conflict = items.filter(function (item) { return item.status === "conflict"; }).length;
    var old = items.filter(function (item) { return item.status === "pending" && PuzzleCalendar.index(PuzzleCalendar.puzzleId(Date.now())) - PuzzleCalendar.index(item.puzzleId) > 1; }).length;
    if (expired) return expired + " risultato/i scaduti prima della pubblicazione.";
    if (conflict) return "Un risultato registrato non coincide con quello pendente.";
    if (old) return "Un risultato potrebbe essere scaduto; riprova per verificarlo.";
    if (items.some(function (item) { return item.error === "sql_unavailable" || item.error === "unavailable"; })) return "Servizio temporaneamente non disponibile. I risultati pendenti sono conservati.";
    if (items.some(function (item) { return item.error; })) return "Errore di sincronizzazione. I risultati pendenti sono conservati.";
    return items.length ? items.length + " risultato/i in attesa di sincronizzazione." : "Risultati sincronizzati.";
  }
  async function sync() {
    if (!accountKey()) return;
    if (syncing) { syncAgain = true; return; }
    syncing = true;
    try {
      var items = await PendingResults.flush(localStorage, accountKey(), async function (result) {
        try { await api("/results", "POST", result); return { status: 200 }; }
        catch (error) { return { status: error.status || 0, error: error.message }; }
      });
      show(pendingMessage(items));
    } finally {
      syncing = false;
      if (syncAgain) { syncAgain = false; sync().catch(function (error) { show(message(error)); }); }
    }
  }
  async function refresh() {
    var result = await api("/teams");
    var hasLimit = Number.isInteger(result.teamLimit);
    createForm.hidden = hasLimit && result.teams.length >= result.teamLimit;
    teamCount.textContent = hasLimit
      ? result.teams.length + " di " + result.teamLimit + " squadre" + (createForm.hidden ? ". Hai raggiunto il limite." : ".")
      : "";
    list.replaceChildren();
    result.teams.forEach(function (team) {
      var item = document.createElement("li"), name = document.createElement("span"), button = document.createElement("button");
      name.textContent = team.name; button.textContent = "Apri"; button.className = "secondary";
      button.onclick = function () { showTeam(team).catch(function (error) { show(message(error)); }); };
      item.append(name, button); list.appendChild(item);
    });
  }
  async function showTeam(team) {
    var data = await api("/teams/" + encodeURIComponent(team.id));
    details.replaceChildren();
    var title = document.createElement("h3"); title.textContent = team.name; details.appendChild(title);
    if (team.owner) {
      var invite = document.createElement("button"); invite.textContent = "Crea invito"; invite.className = "secondary";
      invite.onclick = async function () {
        try {
          var result = await api("/teams/" + encodeURIComponent(team.id) + "/invites", "POST", {});
          var url = new URL(config.SPA_REDIRECT_URI); url.searchParams.set("invite", result.token);
          var field = document.createElement("input"); field.value = url.href; field.readOnly = true; field.setAttribute("aria-label", "Link invito");
          details.appendChild(field); field.select();
        } catch (error) { show(message(error)); }
      };
      details.appendChild(invite);
    }
    var table = document.createElement("table");
    table.innerHTML = '<thead><tr><th>Pos.</th><th>Giocatore</th><th>Oggi</th><th>Punti</th></tr></thead>';
    var tbody = document.createElement("tbody");
    data.members.forEach(function (member) {
      var row = document.createElement("tr");
      [member.rank, member.nickname, !member.played ? "Non giocato" : !data.reveal ? "Giocato" : member.attempts === null ? "Sconfitta" : member.attempts + "/6", member.points].forEach(function (value) {
        var cell = document.createElement("td"); cell.textContent = String(value); row.appendChild(cell);
      });
      tbody.appendChild(row);
    });
    table.appendChild(tbody); details.appendChild(table);
  }
  async function update() {
    await initialize();
    dialog.querySelector('[data-action="login"]').hidden = !!account;
    dialog.querySelector('[data-action="logout"]').hidden = !account;
    dialog.querySelector('[data-action="sync"]').hidden = !account;
    dialog.querySelector('[data-action="submit"]').hidden = !account || !["WIN", "FAIL"].includes(document.querySelector("game-app").gameStatus);
    dialog.querySelector(".signed").hidden = !account;
    if (!account) { show(sessionStorage.getItem(invitationKey) ? "Accedi per accettare l'invito." : "Accedi per usare le squadre."); return; }
    var invite = sessionStorage.getItem(invitationKey);
    if (invite) {
      try {
        await api("/invites/accept", "POST", { token: invite });
        sessionStorage.removeItem(invitationKey);
      } catch (error) {
        if (error.message !== "team_limit_reached") throw error;
        await refresh();
        show("Invito non accettato. " + message(error));
        return;
      }
    }
    await sync();
    await refresh();
  }
  openButton.onclick = function () { dialog.showModal(); update().catch(function (error) { show(message(error)); }); };
  dialog.querySelector(".close").onclick = function () { dialog.close(); };
  dialog.querySelector('[data-action="login"]').onclick = async function () {
    try { await initialize(); sessionStorage.setItem("teamOpen.v1", "1"); await client.loginRedirect({ scopes: [config.API_SCOPE] }); } catch (error) { show(message(error)); }
  };
  dialog.querySelector('[data-action="logout"]').onclick = function () { if (account) client.logoutRedirect({ account: account }); };
  dialog.querySelector('[data-action="sync"]').onclick = function () { sync().then(refresh).catch(function (error) { show(message(error)); }); };
  dialog.querySelector('[data-action="submit"]').onclick = function () {
    try { var game = document.querySelector("game-app"); PendingResults.put(localStorage, accountKey(), { puzzleId: game.puzzleId, attempts: game.gameStatus === "WIN" ? game.rowIndex : null }); sync(); }
    catch (error) { show(message(error)); }
  };
  dialog.querySelector("#nickname").onsubmit = async function (event) {
    event.preventDefault(); try { await api("/profile", "PUT", { nickname: event.target.elements.nickname.value }); show("Nickname salvato."); } catch (error) { show(message(error)); }
  };
  createForm.onsubmit = async function (event) {
    event.preventDefault();
    try {
      await api("/teams", "POST", { name: createForm.elements.name.value });
      createForm.reset();
      await refresh();
    } catch (error) {
      if (error.message === "team_limit_reached") await refresh().catch(function () {});
      show(message(error));
    }
  };
  window.addEventListener("puzzle-completed", function (event) {
    if (!accountKey()) return;
    try { PendingResults.put(localStorage, accountKey(), event.detail); sync(); } catch (error) { show(message(error)); }
  });
  window.addEventListener("online", function () { if (accountKey()) sync(); });
  var pendingInvite = !!sessionStorage.getItem(invitationKey);
  var reopen = pendingInvite || !!sessionStorage.getItem("teamOpen.v1");
  if (reopen) dialog.showModal();
  if (configured()) initialize().then(function () {
    if (reopen) { sessionStorage.removeItem("teamOpen.v1"); return update(); }
    if (accountKey() && PendingResults.read(localStorage).some(function (item) { return item.account === accountKey() && item.status === "pending"; })) return sync();
  }).catch(function (error) { show(message(error)); });
  else if (pendingInvite) show("Squadre non configurate");
})();
