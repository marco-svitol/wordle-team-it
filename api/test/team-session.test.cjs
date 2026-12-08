const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { setImmediate } = require("node:timers/promises");
const { runInNewContext } = require("node:vm");

const script = readFileSync(join(__dirname, "..", "..", "teams.js"), "utf8");
const tenant = "external-tenant";
const player = { idTokenClaims: { tid: tenant.toUpperCase(), oid: "player" } };
const foreignAccount = { idTokenClaims: { tid: "another-tenant", oid: "other-player" } };
const legacyAccount = { idTokenClaims: { tid: tenant } };
const inviteToken = "a".repeat(43);

async function openTeams({ active, cached, redirect = null, nickname = "Ada", invite = false, returning = false, redirectGate }) {
  const controls = new Map();
  const session = new Map();
  const requests = [];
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
      if (!controls.has(selector)) controls.set(selector, { replaceChildren() {}, focus() {} });
      return controls.get(selector);
    },
  };
  const openButton = { style: {} };
  const usedAccounts = [];
  let selectedAccount = active;
  let recoveryTimer;
  let signIns = 0;
  let currentNickname = nickname;
  class PublicClientApplication {
    async initialize() {}
    async handleRedirectPromise() { await redirectGate; return redirect; }
    getActiveAccount() { return selectedAccount; }
    getAllAccounts() { return cached; }
    setActiveAccount(value) { selectedAccount = value; }
    async acquireTokenSilent({ account }) { usedAccounts.push(account); return { accessToken: "test-token" }; }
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
      addEventListener() {},
    },
    document: {
      body: { appendChild() {} },
      createElement: tag => tag === "dialog" ? dialog : openButton,
      querySelector: () => ({ shadowRoot: { querySelector: () => ({ prepend() {} }) } }),
    },
    location: { href: "https://example.test/" },
    sessionStorage: {
      getItem: key => session.get(key) ?? null,
      setItem: (key, value) => session.set(key, value),
      removeItem: key => session.delete(key),
    },
    localStorage: {},
    PendingResults: { read: () => [], flush: async () => [] },
    async fetch(url, { method, body }) {
      const path = new URL(url).pathname;
      const data = body && JSON.parse(body);
      requests.push({ path, method, data });
      let payload;
      if (path === "/profile") {
        if (method === "PUT") currentNickname = data.nickname;
        payload = { nickname: currentNickname };
      } else if (path === "/invites/preview") {
        payload = { id: "team", name: "Amici", inviter: "Bruno" };
      } else if (path === "/invites/accept") {
        payload = { id: "team" };
      } else {
        assert.equal(path, "/teams");
        payload = { teams: [] };
      }
      return { ok: true, json: async () => payload };
    },
    setTimeout(callback) { recoveryTimer = callback; return 1; },
    clearTimeout(id) { if (id) recoveryTimer = undefined; },
    msal,
    URL,
    AbortSignal,
  });
  openButton.onclick();
  await setImmediate();
  return {
    get selectedAccount() { return selectedAccount; },
    usedAccounts,
    requests,
    session,
    control: selector => controls.get(selector),
    get status() { return controls.get(".status").textContent; },
    showRecovery: () => recoveryTimer(),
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
  assert.deepEqual(result.usedAccounts, [player, player]);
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
