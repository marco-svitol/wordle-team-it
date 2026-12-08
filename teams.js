(function () {
  "use strict";
  var config = window.TEAM_CONFIG, account = null, client = null, initPromise = null, syncPromise = null, syncAgain = false;
  var profileReady = null, pendingInvitation = null, updatePromise = null;
  var memberships = null, profileNickname = "", signInRequired = false;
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
  dialog.setAttribute("aria-labelledby", "teams-title");
  dialog.innerHTML = `
    <header><h2 id="teams-title">Squadre</h2><button class="secondary close" aria-label="Chiudi">&times;</button></header>
    <main>
      <p class="status" role="status" hidden></p>
      <a class="sign-in-recovery" target="_blank" rel="noopener" hidden>Riapri il gioco in una nuova scheda</a>
      <button data-action="login" hidden>Accedi</button>
      <section class="invitation" aria-labelledby="team-invite-heading" hidden>
        <h3 id="team-invite-heading">Invito a una squadra</h3>
        <p class="invite-summary"></p>
        <p class="invite-help" hidden>Scegli un nickname per poter accettare.</p>
        <div class="actions">
          <button data-action="accept-invite">Accetta invito</button>
          <button class="secondary" data-action="decline-invite">Rifiuta invito</button>
        </div>
      </section>
      <section class="profile" hidden>
        <h3 class="profile-heading">Il tuo profilo</h3>
        <p class="profile-help" hidden>Il nickname verrà mostrato ai membri delle tue squadre.</p>
        <form id="nickname">
          <input name="nickname" maxlength="40" placeholder="Nickname" aria-label="Nickname" required>
          <button>Salva nickname</button>
        </form>
      </section>
      <section class="signed" hidden>
        <h3>Le tue squadre</h3>
        <p class="team-limit" aria-live="polite"></p>
        <form id="create">
          <input name="name" maxlength="80" placeholder="Nome squadra" aria-label="Nome squadra" required>
          <button>Crea squadra</button>
        </form>
        <ul class="teams"></ul>
        <section class="details"></section>
        <p class="result-status" role="status" hidden></p>
        <div class="actions">
          <button class="secondary" data-action="submit" hidden>Condividi il risultato</button>
          <button class="secondary" data-action="retry-result" hidden>Riprova a inviare il risultato</button>
        </div>
      </section>
    </main>
    <footer hidden><button class="secondary" data-action="logout">Esci</button></footer>`;
  document.body.appendChild(dialog);
  var status = dialog.querySelector(".status"), list = dialog.querySelector(".teams"), details = dialog.querySelector(".details");
  var teamCount = dialog.querySelector(".team-limit"), createForm = dialog.querySelector("#create");
  var nicknameForm = dialog.querySelector("#nickname");
  var invitation = dialog.querySelector(".invitation"), acceptButton = dialog.querySelector('[data-action="accept-invite"]');
  var declineButton = dialog.querySelector('[data-action="decline-invite"]');
  var loginButton = dialog.querySelector('[data-action="login"]'), signInRecovery = dialog.querySelector(".sign-in-recovery");
  var resultStatus = dialog.querySelector(".result-status"), submitButton = dialog.querySelector('[data-action="submit"]');
  var retryResult = dialog.querySelector('[data-action="retry-result"]');
  var game = document.querySelector("game-app");
  var openButton = document.createElement("button");
  openButton.className = "team-open";
  openButton.style.cssText = "display:inline-grid;vertical-align:middle;background:none;border:0;cursor:pointer;color:var(--color-tone-1);font:inherit;font-weight:bold;line-height:1.15;padding:4px";
  var teamsLabel = document.createElement("span"), nicknameBadge = document.createElement("span");
  teamsLabel.textContent = "Squadre";
  nicknameBadge.hidden = true;
  nicknameBadge.style.cssText = "max-width:min(22vw,8rem);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:400";
  openButton.append(teamsLabel, nicknameBadge);
  game.shadowRoot.querySelector("header .menu:last-child").prepend(openButton);

  function show(message) { status.textContent = message; status.hidden = !message; }
  function showResult(message) { resultStatus.textContent = message; resultStatus.hidden = !message; }
  function showSignInRecovery() {
    var url = new URL(config.SPA_REDIRECT_URI);
    var invite = sessionStorage.getItem(invitationKey);
    if (invite) url.searchParams.set("invite", invite);
    signInRecovery.href = url.href;
    signInRecovery.hidden = false;
  }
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
      client = new msal.PublicClientApplication({
        auth: { clientId: config.SPA_CLIENT_ID, authority: config.ENTRA_AUTHORITY, redirectUri: config.SPA_REDIRECT_URI },
        cache: { cacheLocation: "localStorage", temporaryCacheLocation: "sessionStorage" }
      });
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
  function updateTeamIdentity() {
    nicknameBadge.textContent = profileNickname;
    nicknameBadge.title = profileNickname;
    nicknameBadge.hidden = !profileNickname || !memberships?.length || signInRequired;
  }
  function requestSignIn() {
    signInRequired = true;
    profileReady = null;
    loginButton.hidden = false;
    loginButton.textContent = "Accedi di nuovo";
    dialog.querySelector(".profile").hidden = true;
    dialog.querySelector(".signed").hidden = true;
    invitation.hidden = true;
    updateTeamIdentity();
  }
  async function api(path, method, data) {
    var auth;
    try {
      auth = await client.acquireTokenSilent({ account: account, scopes: [config.API_SCOPE] });
    } catch (error) {
      if (error.name === "InteractionRequiredAuthError") requestSignIn();
      throw error;
    }
    var response = await fetch(config.API_BASE_URL.replace(/\/$/, "") + path, {
      method: method || "GET", headers: { Authorization: "Bearer " + auth.accessToken, "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(120000)
    });
    var result = await response.json().catch(function () { return {}; });
    if (!response.ok) {
      if (response.status === 401) requestSignIn();
      var error = new Error(result.error || "Errore API");
      error.status = response.status;
      throw error;
    }
    return result;
  }
  function message(error) {
    if (error.message === "team_limit_reached") return "Hai raggiunto il limite di squadre per giocatore.";
    if (error.message === "profile_required") return "Scegli un nickname per continuare.";
    if (error.message === "invalid_invite") return "Questo invito non è valido o è scaduto.";
    if (error.message === "invalid_puzzle") return "Il riepilogo è disponibile per la sfida di oggi e quella di ieri.";
    if (error.status === 503 || error.name === "TypeError" || error.name === "TimeoutError") return "Servizio temporaneamente non disponibile. Riprova tra poco.";
    if (error.status === 401 || error.name === "InteractionRequiredAuthError") return "Accesso scaduto: accedi nuovamente.";
    return error.message || "Si è verificato un errore.";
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
    return items.length ? "Hai risultati in attesa di invio." : "";
  }
  function sync() {
    if (!accountKey() || signInRequired) return Promise.resolve();
    if (syncPromise) { syncAgain = true; return syncPromise; }
    syncPromise = (async function () {
      if (profileReady === null) await loadProfile();
      if (!profileReady) return;
      do {
        syncAgain = false;
        var hadPending = PendingResults.read(localStorage).some(function (item) { return item.account === accountKey() && item.status === "pending"; });
        var items = await PendingResults.flush(localStorage, accountKey(), async function (result) {
          try { await api("/results", "POST", result); return { status: 200 }; }
          catch (error) { return { status: error.status || 0, error: error.message }; }
        });
        retryResult.hidden = !items.some(function (item) { return item.status === "pending" && item.error; });
        if (items.length || hadPending) showResult(signInRequired ? "Accedi di nuovo per inviare il risultato." : pendingMessage(items) || "Risultato condiviso con le tue squadre.");
      } while (syncAgain && !signInRequired);
    })().finally(function () { syncPromise = null; });
    return syncPromise;
  }
  async function refresh() {
    var result = await api("/teams");
    memberships = result.teams;
    if (profileReady === null && memberships[0]?.nickname) showProfile(memberships[0].nickname);
    else updateTeamIdentity();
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
      var invite = document.createElement("button"), inviteUrl;
      invite.textContent = "Copia link di invito";
      invite.onclick = async function () {
        invite.disabled = true;
        try {
          if (!inviteUrl) {
            var result = await api("/teams/" + encodeURIComponent(team.id) + "/invites", "POST", {});
            var url = new URL(config.SPA_REDIRECT_URI);
            url.searchParams.set("invite", result.token);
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
      details.appendChild(invite);
    }
    details.appendChild(standingsTable(data, "Oggi"));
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
    if (!configured() || typeof detail.stats.showTeamResults !== "function") return;
    await initialize();
    if (!accountKey()) return;
    if (memberships === null && !signInRequired) await refresh();
    if (!memberships?.length || !detail.stats.isConnected) return;
    var teams = memberships;
    var panel = document.createElement("section"), heading = document.createElement("h2"), outcome = document.createElement("p");
    panel.className = "team-summary";
    heading.textContent = "Risultati delle tue squadre";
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
        if (signInRequired) throw new Error("Accesso scaduto: accedi nuovamente.");
        await (syncPromise || sync());
        if (number !== loadNumber || !detail.stats.isConnected) return;
        if (signInRequired) throw new Error("Accesso scaduto: accedi nuovamente.");
        var data = await api("/teams/" + encodeURIComponent(team.id) + "?puzzleId=" + encodeURIComponent(detail.puzzleId));
        if (number !== loadNumber || !detail.stats.isConnected) return;
        var table = standingsTable(data, "Esito");
        table.createCaption().textContent = "Classifica settimanale · " + team.name;
        standings.appendChild(table);
        var pending = PendingResults.read(localStorage).find(function (item) {
          return item.account === accountKey() && item.puzzleId === detail.puzzleId;
        });
        feedback.textContent = pending ? pendingMessage([pending]) : "";
        if (pending?.status === "pending") {
          action.textContent = "Riprova a inviare il risultato";
          action.onclick = loadStandings;
          action.hidden = false;
        } else if (!pending && !data.reveal) {
          feedback.textContent = "Invia il tuo risultato per vedere gli esiti della squadra.";
          action.textContent = "Invia alle squadre";
          action.onclick = function () {
            try {
              PendingResults.put(localStorage, accountKey(), { puzzleId: detail.puzzleId, attempts: detail.attempts });
              loadStandings();
            } catch (error) { feedback.textContent = message(error); }
          };
          action.hidden = false;
        }
      } catch (error) {
        if (number !== loadNumber || !detail.stats.isConnected) return;
        feedback.textContent = message(error);
        action.textContent = signInRequired ? "Accedi di nuovo" : "Riprova a caricare la classifica";
        action.onclick = signInRequired ? openTeams : loadStandings;
        action.hidden = false;
      }
    }
    await loadStandings();
  }
  function updateSubmitButton() {
    submitButton.hidden = !profileReady || !["WIN", "FAIL"].includes(game.gameStatus);
  }
  function showProfile(nickname) {
    profileReady = Boolean(nickname);
    profileNickname = nickname || "";
    updateTeamIdentity();
    dialog.querySelector(".profile").hidden = false;
    dialog.querySelector(".profile-heading").textContent = profileReady ? "Il tuo profilo" : "Scegli un nickname";
    dialog.querySelector(".profile-help").hidden = profileReady;
    nicknameForm.elements.nickname.value = nickname || "";
    dialog.querySelector(".signed").hidden = !profileReady;
    dialog.querySelector(".invite-help").hidden = profileReady;
    if (!declineButton.disabled) acceptButton.disabled = !profileReady;
    updateSubmitButton();
  }
  async function loadProfile() {
    var profile = await api("/profile");
    showProfile(profile.nickname);
  }
  function clearInvitation(token) {
    if (sessionStorage.getItem(invitationKey) === token) sessionStorage.removeItem(invitationKey);
    pendingInvitation = null;
    invitation.hidden = true;
  }
  async function loadInvitation() {
    var savedToken = sessionStorage.getItem(invitationKey);
    if (!savedToken) return;
    try {
      var preview = await api("/invites/preview", "POST", { token: savedToken });
      if (sessionStorage.getItem(invitationKey) !== savedToken) return;
      pendingInvitation = { token: savedToken, name: preview.name };
      dialog.querySelector(".invite-summary").textContent = preview.inviter + " ti invita a unirti alla squadra «" + preview.name + "».";
      acceptButton.disabled = !profileReady;
      invitation.hidden = false;
    } catch (error) {
      if (error.message === "invalid_invite") clearInvitation(savedToken);
      throw error;
    }
  }
  async function update() {
    var returning = Boolean(sessionStorage.getItem("teamOpen.v1"));
    var delay;
    if (returning && configured()) {
      show("Stiamo completando l’accesso alle squadre. Attendi qualche secondo.");
      delay = setTimeout(function () {
        show("L’accesso sta richiedendo più tempo del previsto.");
        showSignInRecovery();
      }, 8000);
    }
    try {
      await initialize();
      signInRecovery.hidden = true;
    } catch (error) {
      loginButton.hidden = !configured();
      if (returning && configured()) showSignInRecovery();
      throw error;
    } finally {
      clearTimeout(delay);
      if (returning) sessionStorage.removeItem("teamOpen.v1");
    }
    loginButton.hidden = !!account && !signInRequired;
    dialog.querySelector("footer").hidden = !account;
    if (!account) {
      show(sessionStorage.getItem(invitationKey) ? "Accedi per vedere l’invito." : "Accedi per usare le squadre.");
      return;
    }
    if (signInRequired) {
      show("Accesso scaduto: accedi nuovamente.");
      return;
    }
    show("Caricamento delle squadre…");
    await loadProfile();
    var inviteError = "";
    try { await loadInvitation(); } catch (error) { inviteError = message(error); }
    if (profileReady) {
      await refresh();
      sync().catch(function (error) { showResult(message(error)); });
    } else {
      nicknameForm.elements.nickname.focus();
    }
    show(inviteError);
  }
  function openTeams() {
    if (!dialog.open) dialog.showModal();
    if (!updatePromise) {
      updatePromise = update().catch(function (error) { show(message(error)); }).finally(function () { updatePromise = null; });
    }
    return updatePromise;
  }
  openButton.onclick = openTeams;
  dialog.querySelector(".close").onclick = function () { dialog.close(); };
  loginButton.onclick = async function () {
    loginButton.disabled = true;
    show("Stiamo aprendo l’accesso. Dopo aver inserito il codice, attendi il ritorno al gioco.");
    try {
      await initialize();
      sessionStorage.setItem("teamOpen.v1", "1");
      await client.loginRedirect({ scopes: [config.API_SCOPE] });
    } catch (error) {
      sessionStorage.removeItem("teamOpen.v1");
      show(message(error));
      if (configured()) showSignInRecovery();
    } finally {
      loginButton.disabled = false;
    }
  };
  dialog.querySelector('[data-action="logout"]').onclick = function () { if (account) client.logoutRedirect({ account: account }); };
  acceptButton.onclick = async function () {
    if (!pendingInvitation || acceptButton.disabled || !profileReady) return;
    var selected = pendingInvitation;
    acceptButton.disabled = declineButton.disabled = true;
    show("Stiamo accettando l’invito…");
    try {
      await api("/invites/accept", "POST", { token: selected.token, confirmed: true });
      clearInvitation(selected.token);
      await refresh();
      show("Ora fai parte della squadra «" + selected.name + "».");
    } catch (error) {
      if (error.message === "invalid_invite") clearInvitation(selected.token);
      show(message(error));
    } finally {
      acceptButton.disabled = !profileReady;
      declineButton.disabled = false;
    }
  };
  declineButton.onclick = function () {
    if (!pendingInvitation || declineButton.disabled) return;
    clearInvitation(pendingInvitation.token);
    show("Invito rifiutato.");
  };
  retryResult.onclick = function () { sync().catch(function (error) { showResult(message(error)); }); };
  submitButton.onclick = async function () {
    try {
      PendingResults.put(localStorage, accountKey(), { puzzleId: game.puzzleId, attempts: game.gameStatus === "WIN" ? game.rowIndex : null });
      await sync();
    } catch (error) { showResult(message(error)); }
  };
  nicknameForm.onsubmit = async function (event) {
    event.preventDefault();
    var isNew = !profileReady, saveButton = nicknameForm.querySelector("button");
    saveButton.disabled = true;
    try {
      var profile = await api("/profile", "PUT", { nickname: nicknameForm.elements.nickname.value });
      showProfile(profile.nickname);
      show("Nickname salvato.");
      if (isNew) {
        await refresh();
        sync().catch(function (error) { showResult(message(error)); });
        if (pendingInvitation) acceptButton.focus();
      }
    } catch (error) { show(message(error)); }
    finally { saveButton.disabled = false; }
  };
  createForm.onsubmit = async function (event) {
    event.preventDefault();
    try {
      await api("/teams", "POST", { name: createForm.elements.name.value });
      createForm.reset();
      await refresh();
      show("Squadra creata.");
    } catch (error) {
      if (error.message === "team_limit_reached") await refresh().catch(function () {});
      show(message(error));
    }
  };
  window.addEventListener("puzzle-completed", async function (event) {
    if (!configured()) return;
    try {
      await initialize();
      if (!accountKey()) return;
      updateSubmitButton();
      PendingResults.put(localStorage, accountKey(), event.detail);
      await sync();
    } catch (error) { showResult(message(error)); }
  });
  window.addEventListener("game-results-opened", function (event) {
    showTeamSummary(event.detail).catch(function (error) { showResult(message(error)); });
  });
  window.addEventListener("online", function () { if (accountKey()) sync().catch(function (error) { showResult(message(error)); }); });
  if (sessionStorage.getItem(invitationKey) || sessionStorage.getItem("teamOpen.v1")) openTeams();
  else if (configured()) initialize().then(async function () {
    if (!accountKey()) return;
    await refresh();
    if (PendingResults.read(localStorage).some(function (item) { return item.account === accountKey() && item.status === "pending"; })) return sync();
  }).catch(function (error) { showResult(message(error)); });
})();
