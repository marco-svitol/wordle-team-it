const assert = require("node:assert/strict");
const { test } = require("node:test");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const calendar = require("../calendar.js");
const { wordFor } = require("../solutions.js");

const root = resolve(__dirname, "..");
const scheduled = readFileSync(resolve(root, "dict/parole.txt"), "utf8").trim().split(/\r?\n/);
const bundle = readFileSync(resolve(root, "wordle-it.js"), "utf8");
const acceptedGuesses = JSON.parse(bundle.match(/\bLa = (\[[^\n]+?\]),/)[1]);
const revisionStart = "2027-01-01";
const epoch = Date.parse("2022-01-03T00:00:00Z");
const dateForIndex = index => new Date(epoch + 86400000 * index).toISOString().slice(0, 10);

test("every puzzle before 2027 keeps the original word and index", () => {
  for (let index = 0; index < calendar.index(revisionStart); index++) {
    assert.equal(wordFor(dateForIndex(index), scheduled), scheduled[index % scheduled.length]);
  }
});

test("curation replaces nine future solutions using distinct accepted guesses", () => {
  const start = calendar.index(revisionStart);
  let changes = 0;
  const future = new Set();
  for (let index = start; index < start + scheduled.length; index++) {
    const original = scheduled[index % scheduled.length];
    const chosen = wordFor(dateForIndex(index), scheduled);
    if (chosen !== original) {
      changes++;
      assert.ok(acceptedGuesses.includes(chosen));
      assert.ok(scheduled.includes(original));
    }
    assert.equal(future.has(chosen), false);
    future.add(chosen);
  }
  assert.equal(changes, 9);
  assert.equal([...future].filter(word => /^.etto$/.test(word)).length, 6);
});
