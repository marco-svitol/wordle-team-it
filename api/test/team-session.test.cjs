const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { setImmediate } = require("node:timers/promises");
const { runInNewContext } = require("node:vm");
const { webcrypto } = require("node:crypto");

const source = readFileSync(join(__dirname, "..", "..", "teams.js"), "utf8");
const invite = "a".repeat(43);

function element() {
  const elements = new Map();
  const children = [];
  return {
    style: {}, elements: { name: {}, nickname: {} }, children,
    append() {}, appendChild(child) { children.push(child); }, prepend() {},
    replaceChildren(...nodes) { children.splice(0, children.length, ...nodes); }, setAttribute() {}, reset() {},
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, element());
      return elements.get(selector);
    },
  };
}

async function start({ href = "https://game.example/", saved = new Map() } = {}) {
  const session = new Map(), requests = [], dialog = element(), button = element();
  const storage = map => ({
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  });
  const window = { TEAM_CONFIG: { API_BASE_URL: "https://api.example" }, addEventListener() {}, confirm: () => true };
  let created = false;
  let team = saved.size > 0 ? { id: "team", nickname: "Bruno", name: "Amici" } : null;
  let visibleUrl = href;
  dialog.showModal = () => { dialog.open = true; };
  runInNewContext(source, {
    window, URL, URLSearchParams, Uint8Array, crypto: webcrypto, btoa, AbortSignal,
    location: new URL(href),
    history: { replaceState(_state, _title, url) { visibleUrl = url; } },
    localStorage: storage(saved), sessionStorage: storage(session),
    PendingResults: { read: () => [], flush: async () => [] },
    document: {
      body: { appendChild() {} },
      createElement(tag) {
        if (tag === "dialog") return dialog;
        if (tag === "button" && !created) { created = true; return button; }
        return element();
      },
      querySelector: () => ({ shadowRoot: element() }),
    },
    async fetch(url, { method, headers, body }) {
      const path = new URL(url).pathname;
      requests.push({ path, method, bearer: headers.Authorization, body: body && JSON.parse(body) });
      if (path === "/teams" && method === "POST") team = { id: "team", nickname: "Bruno", name: "Amici" };
      if (path === "/invites/accept") team = { id: "other", nickname: "Bruno", name: "Famiglia" };
      if (method === "DELETE") team = null;
      let result;
      if (path === "/invites/preview") result = { id: "other", name: "Famiglia", inviter: "Ada" };
      else if (path === "/teams") result = { teams: team ? [team] : [] };
      else result = { reveal: true, members: [] };
      return { ok: true, json: async () => result };
    },
  });
  await setImmediate();
  return { button, dialog, requests, saved, get visibleUrl() { return visibleUrl; } };
}

test("creating a team asks for a nickname once and subsequent tabs reuse the device key", async () => {
  const first = await start();
  await first.button.onclick();
  assert.equal(first.requests.length, 0);
  const form = first.dialog.querySelector("#create");
  form.elements.name.value = "Amici";
  form.elements.nickname.value = "Bruno";
  await form.onsubmit({ preventDefault() {} });
  const creation = first.requests[0];
  assert.equal(creation.method, "POST");
  assert.equal(creation.body.nickname, "Bruno");
  assert.match(creation.bearer, /^Bearer [A-Za-z0-9_-]{43}$/);
  const returning = await start({ saved: first.saved });
  assert.equal(returning.requests[0].bearer, creation.bearer);
  assert.equal(returning.dialog.querySelector("#create").elements.nickname.required, false);
});

test("an invite can be previewed anonymously and joins only after explicit submission", async () => {
  const result = await start({ href: "https://game.example/#invite=" + invite });
  assert.equal(result.visibleUrl, "https://game.example/");
  assert.deepEqual(result.requests, [{ path: "/invites/preview", method: "POST", bearer: undefined, body: { token: invite } }]);
  assert.match(result.dialog.querySelector(".invite-summary").textContent, /Ada.*Famiglia/);
  const form = result.dialog.querySelector("#accept-invite");
  form.elements.nickname.value = "Bruno";
  await form.onsubmit({ preventDefault() {} });
  const join = result.requests.find(request => request.path === "/invites/accept");
  assert.deepEqual(join.body, { token: invite, confirmed: true, nickname: "Bruno" });
  assert.match(join.bearer, /^Bearer [A-Za-z0-9_-]{43}$/);
});

test("the current team opens directly, and a different invite waits until the player leaves", async () => {
  const saved = new Map([["wordleTeamDevice.v1:https://api.example", "b".repeat(43)]]);
  const result = await start({ href: "https://game.example/#invite=" + invite, saved });
  const { dialog, requests } = result;
  const activeTeam = dialog.querySelector(".details").children[0];
  assert.equal(activeTeam.children[0].textContent, "Amici");
  assert.ok(requests.some(request => request.path === "/teams/team" && request.method === "GET"));
  assert.equal(dialog.querySelector(".create-section").hidden, true);
  assert.equal(dialog.querySelector(".invite-blocked").hidden, false);
  const form = dialog.querySelector("#accept-invite");
  const accept = form.querySelector('button:not([type="button"])');
  assert.equal(accept.disabled, true);
  await form.onsubmit({ preventDefault() {} });
  await dialog.querySelector("#create").onsubmit({ preventDefault() {} });
  assert.equal(requests.some(request => request.method === "POST" && ["/teams", "/invites/accept"].includes(request.path)), false);
  const leave = activeTeam.children.find(child => child.textContent === "Lascia la squadra");
  await leave.onclick();
  assert.ok(requests.some(request => request.path === "/teams/team/membership" && request.method === "DELETE"));
  assert.equal(accept.disabled, false);
  form.elements.nickname.value = "Bruno";
  await form.onsubmit({ preventDefault() {} });
  assert.equal(dialog.querySelector(".details").children[0].children[0].textContent, "Famiglia");
});

test("declining an invitation never creates a key or issues a join request", async () => {
  const result = await start({ href: "https://game.example/#invite=" + invite });
  result.dialog.querySelector("#accept-invite").querySelector(".decline").onclick();
  assert.equal(result.requests.some(request => request.path === "/invites/accept"), false);
  assert.equal(result.saved.size, 0);
});
