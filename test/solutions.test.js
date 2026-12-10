const assert = require("node:assert/strict");
const { test } = require("node:test");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const calendar = require("../calendar.js");
const { wordFor, archiveMonths, archiveWords } = require("../solutions.js");

const root = resolve(__dirname, "..");
const scheduled = readFileSync(resolve(root, "dict/parole.txt"), "utf8").trim().split(/\r?\n/);
const bundle = readFileSync(resolve(root, "wordle-it.js"), "utf8");
const acceptedGuesses = JSON.parse(bundle.match(/\bLa = (\[[^\n]+?\]),/)[1]);
const revisionStart = "2027-01-01";
const dateForIndex = calendar.idAt;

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

test("the archive starts with the first published puzzle and excludes the current month until it has past games", () => {
  assert.deepEqual(archiveMonths("2022-01-03"), []);
  assert.deepEqual(archiveMonths("2022-02-01"), ["2022-01"]);
  assert.deepEqual(archiveMonths("2022-02-02"), ["2022-02", "2022-01"]);
  assert.deepEqual(archiveWords("2022-01", "2022-01-05", scheduled), [
    { puzzleId: "2022-01-04", word: scheduled[1] },
    { puzzleId: "2022-01-03", word: scheduled[0] },
  ]);
  assert.deepEqual(archiveWords("2022-01", "2022-01-03", scheduled), []);
  assert.deepEqual(archiveWords("2022-02", "2022-02-01", scheduled), []);
  assert.deepEqual(archiveWords("2022-00", "2022-02-01", scheduled), []);
});

test("the archive follows Rome midnight, hides unfinished puzzles and uses the published revision", () => {
  const before = calendar.puzzleId("2027-04-12T21:59:59Z");
  const after = calendar.puzzleId("2027-04-12T22:00:00Z");
  assert.equal(archiveWords("2027-04", before, scheduled)[0].puzzleId, "2027-04-11");
  assert.deepEqual(archiveWords("2027-04", after, scheduled, "2027-04-12")[0], {
    puzzleId: "2027-04-12", word: null,
  });
  assert.deepEqual(archiveWords("2027-04", after, scheduled)[0], {
    puzzleId: "2027-04-12", word: wordFor("2027-04-12", scheduled),
  });
});
