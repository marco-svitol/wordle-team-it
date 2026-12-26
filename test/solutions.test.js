const assert = require("node:assert/strict");
const test = require("node:test");
const { load, archiveMonths, archiveWords } = require("../solutions.js");
const today = "2027-01-02";

test("today resumes offline and an unfinished game survives midnight", async () => {
  const local = { puzzleId: today, solution: "mare", gameStatus: "IN_PROGRESS", boardState: ["casa"] };
  for (const date of [today, "2027-01-03"]) {
    assert.equal((await load(date, local, assert.fail)).word, "mare");
  }
  local.gameStatus = "WIN";
  assert.equal((await load("2027-01-03", local, async () => ({ puzzleId: "2027-01-03", word: "limone" }))).word, "limone");
});
test("reject stale and invalid responses", async () => {
  for (const puzzle of [{ puzzleId: today, word: "abc" }, { puzzleId: "2027-01-01", word: "prato" }])
    await assert.rejects(load(today, {}, async () => puzzle));
});
test("archive excludes today and masks unfinished games", async () => {
  assert.deepEqual(archiveMonths("2022-02-01"), ["2022-01"]);
  global.window = { TEAM_CONFIG: { API_BASE_URL: "/api" } };
  global.fetch = async () => Response.json([{ puzzleId: today, word: "mare" }, { puzzleId: "2027-01-01", word: "anno" }]);
  assert.deepEqual(await archiveWords("2027-01", today, "2027-01-01"), [{ puzzleId: "2027-01-01", word: null }]);
});
