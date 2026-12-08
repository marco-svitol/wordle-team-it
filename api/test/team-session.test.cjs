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

async function openTeams({ active, cached, redirect = null }) {
  const controls = new Map();
  const dialog = {
    showModal() {},
    querySelector(selector) {
      if (!controls.has(selector)) controls.set(selector, { replaceChildren() {} });
      return controls.get(selector);
    },
  };
  const openButton = { style: {} };
  const usedAccounts = [];
  let selectedAccount = active;
  let signIns = 0;
  class PublicClientApplication {
    async initialize() {}
    async handleRedirectPromise() { return redirect; }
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
    sessionStorage: { getItem() { return null; }, setItem() {} },
    localStorage: {},
    PendingResults: { read: () => [], flush: async () => [] },
    fetch: async () => ({ ok: true, json: async () => ({ teams: [] }) }),
    msal,
    URL,
    AbortSignal,
  });
  openButton.onclick();
  await setImmediate();
  return {
    selectedAccount,
    usedAccounts,
    status: controls.get(".status").textContent,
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
  assert.deepEqual(result.usedAccounts, [player]);
});

test("unusable cached accounts leave the sign-in button working", async () => {
  const result = await openTeams({ active: legacyAccount, cached: [foreignAccount, legacyAccount] });
  assert.equal(result.selectedAccount, null);
  assert.deepEqual(result.usedAccounts, []);
  assert.equal(result.status, "Accedi per usare le squadre.");
  await result.signIn();
});

test("a rejected redirect does not silently switch to a different cached player", async () => {
  const result = await openTeams({ active: player, cached: [player], redirect: { account: foreignAccount } });
  assert.equal(result.selectedAccount, null);
  assert.deepEqual(result.usedAccounts, []);
  await result.signIn();
});
