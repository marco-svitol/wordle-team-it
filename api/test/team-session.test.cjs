const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { setImmediate } = require("node:timers/promises");
const { runInNewContext } = require("node:vm");
const { webcrypto } = require("node:crypto");
const PendingResults = require("../../pending.js");
const PersonalStatistics = require("../../statistics.js");

const source = readFileSync(join(__dirname, "..", "..", "teams.js"), "utf8");
const invite = "a".repeat(43);
const deviceStorageKey = "wordleTeamDevice.v2:https://api.example";

function element() {
  const elements = new Map();
  const children = [];
  return {
    isConnected: true, style: {}, elements: { name: {}, nickname: {} }, children,
    append() {}, appendChild(child) { children.push(child); }, prepend() {},
    replaceChildren(...nodes) { children.splice(0, children.length, ...nodes); }, setAttribute() {}, reset() {}, remove() {},
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, element());
      return elements.get(selector);
    },
  };
}

async function start({ href = "https://game.example/", saved = new Map(), session = new Map(), completed = null, published = false } = {}) {
  const requests = [], dialog = element(), button = element();
  const storage = map => ({
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  });
  const events = new Map(), stats = element();
  stats.showTeamResults = (_panel, name) => { stats.teamName = name; };
  const window = {
    TEAM_CONFIG: { API_BASE_URL: "https://api.example" },
    PersonalStatistics,
    addEventListener(name, listener) { events.set(name, listener); },
    confirm: () => true,
  };
  const game = {
    startupDone: Promise.resolve(),
    gameStatus: completed ? (completed.attempts === null ? "FAIL" : "WIN") : "IN_PROGRESS",
    puzzleId: completed?.puzzleId,
    rowIndex: completed?.attempts,
    hints: Array(completed?.hints ?? 0).fill({}),
    shadowRoot: element(),
    showStatsModal() { events.get("game-results-opened")({ detail: { stats } }); },
  };
  let created = false;
  let team = saved.has(deviceStorageKey) ? { id: "team", nickname: "Bruno", name: "Amici" } : null;
  let visibleUrl = href;
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  runInNewContext(source, {
    window, URL, URLSearchParams, Uint8Array, crypto: webcrypto, btoa, AbortSignal,
    location: new URL(href),
    history: { replaceState(_state, _title, url) { visibleUrl = url; } },
    localStorage: storage(saved), sessionStorage: storage(session),
    PendingResults,
    document: {
      body: { appendChild() {} },
      createElement(tag) {
        if (tag === "dialog") return dialog;
        if (tag === "button" && !created) { created = true; return button; }
        return element();
      },
      querySelector: () => game,
    },
    async fetch(url, { method, headers, body }) {
      const path = new URL(url).pathname;
      requests.push({ path, method, bearer: headers.Authorization, body: body && JSON.parse(body) });
      if (path === "/teams" && method === "POST") team = { id: "team", nickname: "Bruno", name: "Amici" };
      if (path === "/invites/accept") team = { id: "other", nickname: "Bruno", name: "Famiglia" };
      if (method === "DELETE") team = null;
      if (path === "/results") published = true;
      let result;
      if (path === "/invites/preview") result = { id: "other", name: "Famiglia", inviter: "Ada" };
      else if (path === "/teams") result = { teams: team ? [team] : [] };
      else result = { reveal: published, members: [] };
      return { ok: true, json: async () => result };
    },
  });
  await setImmediate();
  return { button, dialog, panel: dialog.querySelector("main"), stats, openStats: () => game.showStatsModal(), requests, saved, get visibleUrl() { return visibleUrl; } };
}

test("creating a team asks for a nickname once and subsequent tabs reuse the device key", async () => {
  const first = await start();
  await first.button.onclick();
  assert.equal(first.requests.length, 0);
  const form = first.panel.querySelector("#create");
  form.elements.name.value = "Amici";
  form.elements.nickname.value = "Bruno";
  await form.onsubmit({ preventDefault() {} });
  const creation = first.requests[0];
  assert.equal(creation.method, "POST");
  assert.equal(creation.body.nickname, "Bruno");
  assert.match(creation.bearer, /^Bearer [A-Za-z0-9_-]{43}$/);
  const returning = await start({ saved: first.saved });
  assert.equal(returning.requests[0].bearer, creation.bearer);
  assert.equal(returning.panel.querySelector("#create").elements.nickname.required, false);
});

test("an invite can be previewed anonymously and joins only after explicit submission", async () => {
  const result = await start({ href: "https://game.example/#invite=" + invite });
  assert.equal(result.visibleUrl, "https://game.example/");
  assert.deepEqual(result.requests, [{ path: "/invites/preview", method: "POST", bearer: undefined, body: { token: invite } }]);
  assert.match(result.panel.querySelector(".invite-summary").textContent, /Ada.*Famiglia/);
  const form = result.panel.querySelector("#accept-invite");
  form.elements.nickname.value = "Bruno";
  await form.onsubmit({ preventDefault() {} });
  const join = result.requests.find(request => request.path === "/invites/accept");
  assert.deepEqual(join.body, { token: invite, confirmed: true, nickname: "Bruno" });
  assert.match(join.bearer, /^Bearer [A-Za-z0-9_-]{43}$/);
});

test("the current team opens directly, and a different invite waits until the player leaves", async () => {
  const saved = new Map([[deviceStorageKey, "b".repeat(43)]]);
  const result = await start({ href: "https://game.example/#invite=" + invite, saved });
  const { panel, dialog, requests, stats } = result;
  const activeTeam = panel.querySelector(".my-teams").children[0];
  assert.equal(dialog.querySelector("#teams-title").textContent, "Amici");
  assert.equal(dialog.open, true);
  assert.equal(requests.some(request => request.path === "/teams/team"), false);
  assert.equal(stats.teamName, undefined);
  assert.equal(panel.querySelector(".create-section").hidden, true);
  assert.equal(panel.querySelector(".invite-blocked").hidden, false);
  const form = panel.querySelector("#accept-invite");
  const accept = form.querySelector('button:not([type="button"])');
  assert.equal(accept.disabled, true);
  await form.onsubmit({ preventDefault() {} });
  await panel.querySelector("#create").onsubmit({ preventDefault() {} });
  assert.equal(requests.some(request => request.method === "POST" && ["/teams", "/invites/accept"].includes(request.path)), false);
  const leave = activeTeam.children[0].children.find(child => child.textContent === "Lascia la squadra");
  await leave.onclick();
  assert.ok(requests.some(request => request.path === "/teams/team/membership" && request.method === "DELETE"));
  assert.equal(accept.disabled, false);
  form.elements.nickname.value = "Bruno";
  await form.onsubmit({ preventDefault() {} });
  assert.equal(dialog.querySelector("#teams-title").textContent, "Famiglia");
  assert.equal(dialog.open, true);
  dialog.close();
  result.openStats();
  await setImmediate();
  assert.equal(stats.teamName, "Famiglia");
  assert.ok(requests.some(request => request.path === "/teams/other" && request.method === "GET"));
});

test("declining an invitation never creates a key or issues a join request", async () => {
  const result = await start({ href: "https://game.example/#invite=" + invite });
  result.panel.querySelector("#accept-invite").querySelector(".decline").onclick();
  assert.equal(result.requests.some(request => request.path === "/invites/accept"), false);
  assert.equal(result.saved.size, 0);
});

test("the new beta ignores a previous browser identity and pending invitation", async () => {
  const saved = new Map([["wordleTeamDevice.v1:https://api.example", "b".repeat(43)]]);
  const session = new Map([["wordleTeamInvite.v2", invite]]);
  const result = await start({ saved, session });
  assert.deepEqual(result.requests, []);
  await result.button.onclick();
  assert.equal(result.panel.querySelector("#create").elements.nickname.required, true);
  assert.equal(saved.size, 1);
});

test("a completed solo puzzle is published when the player creates a team", async () => {
  const completed = { puzzleId: "2026-12-09", attempts: 3, hints: 2 };
  const entry = await start({ completed });
  await entry.button.onclick();
  const form = entry.panel.querySelector("#create");
  form.elements.name.value = "Amici";
  form.elements.nickname.value = "Bruno";
  await form.onsubmit({ preventDefault() {} });
  await setImmediate();

  const results = entry.requests.filter(request => request.path === "/results");
  assert.equal(results.length, 1);
  assert.deepEqual(results[0].body, completed);
  assert.ok(entry.requests.indexOf(results[0]) > entry.requests.findIndex(request => request.path === "/teams" && request.method === "POST"));

  const reload = await start({ saved: entry.saved, completed, published: true });
  assert.equal(reload.requests.some(request => request.path === "/results"), false);
});

test("reopening an existing team publishes a completed puzzle the old UI left unsent", async () => {
  const completed = { puzzleId: "2026-12-09", attempts: null };
  const saved = new Map([[deviceStorageKey, "b".repeat(43)]]);
  const result = await start({ saved, completed });
  const resultRequests = result.requests.filter(request => request.path === "/results");
  assert.equal(resultRequests.length, 1);
  assert.deepEqual(resultRequests[0].body, completed);
});


test("switching profiles does not publish an already completed local board as the restored player", async () => {
  const completed = { puzzleId: "2026-12-09", attempts: 2 };
  const saved = new Map([
    [deviceStorageKey, "b".repeat(43)],
    ["statistics.v2", JSON.stringify({ excludedTeamBackfillPuzzleId: completed.puzzleId })],
  ]);
  const result = await start({ saved, completed });
  assert.ok(result.requests.some(request => request.path === "/teams/team"));
  assert.equal(result.requests.some(request => request.path === "/results"), false);
});
