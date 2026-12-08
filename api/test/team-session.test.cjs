const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { setImmediate } = require("node:timers/promises");
const { runInNewContext } = require("node:vm");
const PuzzleCalendar = require("../../calendar.js");
const PendingResults = require("../../pending.js");

const script = readFileSync(join(__dirname, "..", "..", "teams.js"), "utf8");
const tenant = "external-tenant";
const player = { idTokenClaims: { tid: tenant.toUpperCase(), oid: "player" } };
const foreignAccount = { idTokenClaims: { tid: "another-tenant", oid: "other-player" } };
const legacyAccount = { idTokenClaims: { tid: tenant } };
const inviteToken = "a".repeat(43);

function element(tag) {
  const children = [];
  return {
    tag, children, style: {}, hidden: false,
    append(...nodes) { children.push(...nodes); },
    appendChild(node) { children.push(node); },
    replaceChildren() { children.length = 0; },
    setAttribute() {},
    focus() {},
    querySelector() { return element("th"); },
    createCaption() { const caption = element("caption"); children.unshift(caption); return caption; },
  };
}

async function openTeams({
  active, cached, redirect = null, nickname = "Ada", invite = false, returning = false, redirectGate,
  teams = [], open = true, tokenError, saveGate,
}) {
  const controls = new Map();
  const session = new Map();
  const stored = new Map();
  const events = new Map();
  const requests = [];
  const copied = [];
  const nicknameInput = { focus() {} };
  const saveButton = {};
  const nicknameForm = { elements: { nickname: nicknameInput }, querySelector: () => saveButton };
  controls.set("#nickname", nicknameForm);
  if (invite) session.set("teamInvite.v1", inviteToken);
  if (returning) session.set("teamOpen.v1", "1");
  const dialog = {
    setAttribute() {},
    showModal() { this.open = true; },
    querySelector(selector) {
      if (!controls.has(selector)) controls.set(selector, element(selector));
      return controls.get(selector);
    },
  };
  const openButton = element("button");
  let headerButtonCreated = false;
  const usedAccounts = [];
  let selectedAccount = active;
  let recoveryTimer;
  let signIns = 0;
  let cacheOptions;
  let currentNickname = nickname;
  class PublicClientApplication {
    constructor(options) { cacheOptions = options.cache; }
    async initialize() {}
    async handleRedirectPromise() { await redirectGate; return redirect; }
    getActiveAccount() { return selectedAccount; }
    getAllAccounts() { return cached; }
    setActiveAccount(value) { selectedAccount = value; }
    async acquireTokenSilent({ account }) {
      usedAccounts.push(account);
      if (tokenError) throw tokenError;
      return { accessToken: "test-token" };
    }
    async loginRedirect() { signIns++; }
  }
  const msal = { PublicClientApplication };
  runInNewContext(script, {
    window: {
      TEAM_CONFIG: {
        ENTRA_EXTERNAL_TENANT_ID: tenant,
        ENTRA_AUTHORITY: "https://example.test/tenant",
        SPA_CLIENT_ID: "web",
        API_SCOPE: "api://test/access_as_user",
        SPA_REDIRECT_URI: "https://example.test/",
        API_BASE_URL: "https://api.example.test",
      },
      msal,
      addEventListener(name, callback) { events.set(name, callback); },
    },
    document: {
      body: { appendChild() {} },
      createElement(tag) {
        if (tag === "dialog") return dialog;
        if (!headerButtonCreated && tag === "button") {
          headerButtonCreated = true;
          return openButton;
        }
        return element(tag);
      },
      querySelector: () => ({ shadowRoot: { querySelector: () => ({ prepend() {} }) } }),
    },
    location: { href: "https://example.test/" },
    sessionStorage: {
      getItem: key => session.get(key) ?? null,
      setItem: (key, value) => session.set(key, value),
      removeItem: key => session.delete(key),
    },
    localStorage: {
      getItem: key => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value),
    },
    navigator: { clipboard: { async writeText(value) { copied.push(value); } } },
    PendingResults,
    PuzzleCalendar,
    async fetch(url, { method, body }) {
      const { pathname: path, searchParams } = new URL(url);
      const data = body && JSON.parse(body);
      requests.push({ path, method, data, puzzleId: searchParams.get("puzzleId") });
      let payload;
      if (path === "/profile") {
        if (method === "PUT") currentNickname = data.nickname;
        payload = { nickname: currentNickname };
      } else if (path === "/invites/preview") {
        payload = { id: "team", name: "Amici", inviter: "Bruno" };
      } else if (path === "/invites/accept") {
        payload = { id: "team" };
      } else if (path === "/results") {
        await saveGate;
        payload = { status: "saved" };
      } else if (path === "/teams") {
        payload = { teams };
      } else if (path.endsWith("/invites")) {
        payload = { token: inviteToken };
      } else {
        assert.ok(teams.some(team => path === "/teams/" + team.id));
        payload = { reveal: true, members: [{ nickname, isYou: true, rank: 1, played: true, attempts: 2, points: 5 }] };
      }
      return { ok: true, json: async () => payload };
    },
    setTimeout(callback) { recoveryTimer = callback; return 1; },
    clearTimeout(id) { if (id) recoveryTimer = undefined; },
    msal,
    URL,
    AbortSignal,
  });
  if (!invite && !returning) {
    await setImmediate();
    if (open) openButton.onclick();
  }
  await setImmediate();
  return {
    get selectedAccount() { return selectedAccount; },
    usedAccounts,
    requests,
    copied,
    cacheOptions,
    nicknameBadge: openButton.children[1],
    session,
    control: selector => controls.get(selector),
    get status() { return controls.get(".status").textContent; },
    showRecovery: () => recoveryTimer(),
    emit: (name, detail) => events.get(name)({ detail }),
    async saveNickname(value) {
      nicknameInput.value = value;
      await nicknameForm.onsubmit({ preventDefault() {} });
    },
    async signIn() {
      const login = controls.get('[data-action="login"]');
      assert.equal(login.hidden, false);
      await login.onclick();
      assert.equal(signIns, 1);
    },
  };
}

test("Squadre resumes the valid cached session even when the active account is from another tenant", async () => {
  const result = await openTeams({ active: foreignAccount, cached: [foreignAccount, legacyAccount, player] });
  assert.equal(result.selectedAccount, player);
  assert.ok(result.usedAccounts.length && result.usedAccounts.every(account => account === player));
});

test("unusable cached accounts leave the sign-in button working", async () => {
  const result = await openTeams({ active: legacyAccount, cached: [foreignAccount, legacyAccount] });
  assert.equal(result.selectedAccount, null);
  assert.deepEqual(result.usedAccounts, []);
  assert.equal(result.status, "Accedi per usare le squadre.");
  await result.signIn();
});

test("a new player sees who invited them and must choose a nickname before accepting", async () => {
  const result = await openTeams({ active: player, cached: [player], invite: true, nickname: null });
  const accept = result.control('[data-action="accept-invite"]');
  assert.equal(result.control(".profile-heading").textContent, "Scegli un nickname");
  assert.equal(result.control(".signed").hidden, true);
  assert.equal(result.control(".invite-summary").textContent, "Bruno ti invita a unirti alla squadra «Amici».");
  assert.equal(accept.disabled, true);
  await accept.onclick();
  assert.deepEqual(result.requests.map(({ path }) => path), ["/profile", "/invites/preview"]);

  await result.saveNickname("Ada");
  assert.equal(accept.disabled, false);
  assert.equal(result.requests.some(({ path }) => path === "/invites/accept"), false);
  await accept.onclick();
  const acceptance = result.requests.find(({ path }) => path === "/invites/accept");
  assert.deepEqual(acceptance.data, { token: inviteToken, confirmed: true });
  assert.equal(result.session.has("teamInvite.v1"), false);
  assert.equal(result.status, "Ora fai parte della squadra «Amici».");
});

test("a returning player can dismiss an invitation without joining", async () => {
  const result = await openTeams({ active: player, cached: [player], invite: true });
  assert.equal(result.control(".profile-heading").textContent, "Il tuo profilo");
  assert.equal(result.control(".signed").hidden, false);
  assert.equal(result.control(".invitation").hidden, false);
  result.control('[data-action="decline-invite"]').onclick();
  assert.equal(result.requests.some(({ path }) => path === "/invites/accept"), false);
  assert.equal(result.session.has("teamInvite.v1"), false);
  assert.equal(result.status, "Invito rifiutato.");
});

test("a slow sign-in callback shows guidance and a fresh-tab link that preserves the invite", async () => {
  let finishRedirect;
  const redirectGate = new Promise(resolve => { finishRedirect = resolve; });
  const result = await openTeams({ active: player, cached: [player], invite: true, returning: true, redirectGate });
  assert.match(result.status, /completando l’accesso/);
  result.showRecovery();
  const recovery = result.control(".sign-in-recovery");
  assert.equal(recovery.hidden, false);
  assert.equal(new URL(recovery.href).searchParams.get("invite"), inviteToken);
  finishRedirect();
  await setImmediate();
  assert.equal(recovery.hidden, true);
  assert.equal(result.control(".invitation").hidden, false);
});

test("a rejected redirect does not silently switch to a different cached player", async () => {
  const result = await openTeams({ active: player, cached: [player], redirect: { account: foreignAccount } });
  assert.equal(result.selectedAccount, null);
  assert.deepEqual(result.usedAccounts, []);
  await result.signIn();
});

test("the header shows the nickname and MSAL uses a persistent account cache", async () => {
  const result = await openTeams({ active: player, cached: [player], teams: [{ id: "amici", name: "Amici", nickname: "Ada" }], open: false });
  assert.equal(result.cacheOptions.cacheLocation, "localStorage");
  assert.equal(result.cacheOptions.temporaryCacheLocation, "sessionStorage");
  assert.equal(result.nicknameBadge.hidden, false);
  assert.equal(result.nicknameBadge.textContent, "Ada");
});

test("when Entra requires interaction, Squadre offers a working sign-in button again", async () => {
  const tokenError = Object.assign(new Error("interaction required"), { name: "InteractionRequiredAuthError" });
  const result = await openTeams({ active: player, cached: [player], tokenError });
  assert.equal(result.control('[data-action="login"]').textContent, "Accedi di nuovo");
  assert.equal(result.nicknameBadge.hidden, true);
  await result.signIn();
});

test("the results popup waits for publication and can switch between the player's teams", async () => {
  let finishSave;
  const saveGate = new Promise(resolve => { finishSave = resolve; });
  const teams = [{ id: "amici", name: "Amici", nickname: "Ada" }, { id: "famiglia", name: "Famiglia", nickname: "Ada" }];
  const result = await openTeams({ active: player, cached: [player], teams, open: false, saveGate });
  const puzzleId = PuzzleCalendar.puzzleId(Date.now());
  const saved = result.emit("puzzle-completed", { puzzleId, attempts: 2 });
  await setImmediate();
  let panel;
  const stats = { isConnected: true, showTeamResults(value) { panel = value; } };
  result.emit("game-results-opened", { stats, puzzleId, attempts: 2 });
  await setImmediate();
  assert.equal(panel.children[0].textContent, "Risultati delle tue squadre");
  assert.equal(result.requests.some(({ path }) => path === "/teams/amici"), false);
  finishSave();
  await saved;
  await setImmediate();
  const requests = () => result.requests.filter(({ path }) => path.startsWith("/teams/"));
  assert.equal(requests()[0].puzzleId, puzzleId);
  const picker = panel.children.find(node => node.tag === "label").children[0];
  assert.deepEqual(picker.children.map(node => node.textContent), ["Amici", "Famiglia"]);
  picker.value = "famiglia";
  picker.onchange();
  await setImmediate();
  assert.deepEqual(requests().map(({ path }) => path), ["/teams/amici", "/teams/famiglia"]);
  const table = panel.children.find(node => node.tag === "div").children[0];
  assert.equal(table.children[0].textContent, "Classifica settimanale · Famiglia");
});

test("a player with no teams keeps the solo summary", async () => {
  const result = await openTeams({ active: player, cached: [player], open: false });
  let teamSummaryOpen = false;
  const stats = { isConnected: true, showTeamResults() { teamSummaryOpen = true; } };
  result.emit("game-results-opened", { stats, puzzleId: PuzzleCalendar.puzzleId(Date.now()), attempts: null });
  await setImmediate();
  assert.equal(teamSummaryOpen, false);
  assert.equal(result.nicknameBadge.hidden, true);
});

test("the invite button copies the link without displaying the URL", async () => {
  const result = await openTeams({
    active: player, cached: [player], teams: [{ id: "amici", name: "Amici", nickname: "Ada", owner: true }],
  });
  result.control(".teams").children[0].children[1].onclick();
  await setImmediate();
  const detail = result.control(".details");
  const copy = detail.children.find(node => node.tag === "button");
  assert.equal(copy.textContent, "Copia link di invito");
  await copy.onclick();
  assert.equal(new URL(result.copied[0]).searchParams.get("invite"), inviteToken);
  assert.equal(detail.children.some(node => node.tag === "input"), false);
  assert.equal(result.status, "Link di invito copiato.");
});
