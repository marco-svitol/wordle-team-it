const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const code = fs.readFileSync(require.resolve("../scripts/cutover.js"), "utf8");
const midnight = Date.parse("2026-12-31T23:00:00Z");

function simulate(time, game = {}) {
  const events = {};
  const register = (name, callback) => events[name] = callback;
  const state = { time, reloads: 0 };
  const ctx = vm.createContext({
    window: { addEventListener: register },
    document: { addEventListener: register, querySelector: () => game },
    location: { reload: () => state.reloads++ },
    setTimeout: (callback, delay) => Object.assign(state, { callback, delay }),
    clearTimeout: () => {},
  });
  vm.runInContext(code, ctx);
  state.version = ctx.selectRelease("old", "new", () => state.time);
  return { state, events };
}

test("Rome midnight, independent of browser timezone", () => {
  const { state } = simulate(midnight - 1);
  assert.equal(state.version, "old");
  assert.equal(state.delay, 1);
  state.time++;
  state.callback();
  assert.equal(state.reloads, 1);
  assert.equal(simulate(midnight).state.version, "new");
});

test("distant release and suspended tab", () => {
  const { state, events } = simulate(midnight - 60 * 86400000);
  assert.equal(state.delay, 86400000);
  state.time = midnight + 100;
  events.pageshow();
  assert.equal(state.reloads, 1);
});

test("keep typed and submitted guesses, release completed boards", () => {
  for (const board of [{ tileIndex: 1 }, { rowIndex: 2 }]) {
    const game = { ...board, gameStatus: "IN_PROGRESS" };
    const { state, events } = simulate(midnight - 10, game);
    state.time = midnight;
    events.visibilitychange();
    assert.equal(state.reloads, 0);
    game.gameStatus = "WIN";
    events.visibilitychange();
    assert.equal(state.reloads, 1);
  }
});
