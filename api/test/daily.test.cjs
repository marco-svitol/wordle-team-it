const assert = require("node:assert/strict");
const test = require("node:test");
const { dailyHandler } = require("../dist/daily");

test("concurrent loads share a read until Rome midnight", async () => {
  const ids = [];
  const daily = dailyHandler(async id => { ids.push(id); return "mare"; });
  const midnight = Date.parse("2027-07-12T22:00:00Z");
  await Promise.all(Array.from({ length: 40000 }, () => daily(undefined, midnight - 1)));
  assert.equal((await daily(undefined, midnight)).jsonBody.length, 4);
  assert.deepEqual(ids, ["2027-07-12", "2027-07-13"]);
});

test("bad calendar data does not poison cache or expose errors", async () => {
  const words = ["?", "gelato"];
  const daily = dailyHandler(async () => words.shift());
  assert.equal((await daily()).status, 503);
  assert.equal((await daily()).jsonBody.length, 6);
});

test("archive limits month and passes an exclusive Rome upper bound", async () => {
  const daily = dailyHandler(undefined, async (month, before) => {
    assert.equal(before, "2027-01-02"); return [];
  });
  const now = Date.parse("2027-01-01T23:00:00Z");
  for (const month of ["2027-02", "2027-13", "2027-01-02", "2021-12"])
    assert.equal((await daily(month, now)).status, 400);
  assert.equal((await daily("2027-01", now)).status, 200);
});

const { validate, publish } = require("../scripts/calendar.cjs");
test("import rejects gaps and repeats and never overwrites a day", async () => {
  const sample = ["mare", "casa", "limone"].map((word, i) => ({ puzzleId: "2022-01-0" + (3+i), word }));
  const cutoff = "2022-01-04";
  const rows = validate(sample, cutoff);
  assert.throws(() => validate([sample[0], sample[2]], cutoff));
  assert.throws(() => validate([...sample, { puzzleId: "2022-01-06", word: "casa" }], cutoff));
  const saved = [];
  const table = {
    listEntities: () => saved,
    submitTransaction: async actions => saved.push(...actions.map(a => a[1])),
  };
  await publish(table, rows);
  await publish(table, rows);
  assert.equal(saved.length, 3);
  await assert.rejects(publish(table, [{ ...rows[0], word: "pane" }]));
});
