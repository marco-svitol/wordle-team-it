const { test } = require("node:test");
const assert = require("node:assert/strict");
const { HttpRequest } = require("@azure/functions");
const { resultHandler, healthHandler, teamHandler } = require("../dist/functions.js");
const { StorageUnavailableError } = require("../dist/table-store.js");
const { storeResult } = require("../dist/results.js");
const { teamService } = require("../dist/teams.js");
const { fixture } = require("./table-fixture.cjs");
const auth = require("../dist/auth.js");

test("Table Storage unavailable returns a temporary API error", async () => {
  const handler = resultHandler({ authenticate: async () => ({ id: Buffer.alloc(32, 1) }), saveResult: async () => { throw new StorageUnavailableError({ code: "ESOCKET" }); } });
  const request = new HttpRequest({ method: "POST", url: "http://localhost/api/results", body: { string: JSON.stringify({ puzzleId: "2024-06-01", attempts: null }) } });
  const response = await handler(request);
  assert.equal(response.status, 503);
  assert.equal(response.jsonBody.error, "storage_unavailable");
});
test("publishing a result for a new player requires a nickname", async () => {
  const handler = resultHandler({
    authenticate: async () => ({ id: Buffer.alloc(32, 1) }),
    saveResult: async () => "profile_required",
  });
  const request = new HttpRequest({
    method: "POST",
    url: "http://localhost/api/results",
    body: { string: JSON.stringify({ puzzleId: "2024-06-01", attempts: 3 }) },
  });
  const response = await handler(request);
  assert.equal(response.status, 409);
  assert.deepEqual(response.jsonBody, { error: "profile_required" });
});
test("health succeeds independently of storage", async () => {
  assert.equal((await healthHandler()).status, 200);
});
test("team data returns 503 when storage is unavailable", async () => {
  const original = auth.authenticate;
  auth.authenticate = async () => ({ id: Buffer.alloc(32, 1) });
  try {
    const handler = teamHandler(async () => { throw new StorageUnavailableError({ code: "ESOCKET" }); });
    const response = await handler(new HttpRequest({ method: "GET", url: "http://localhost/api/teams" }));
    assert.equal(response.status, 503);
    assert.equal(response.jsonBody.error, "storage_unavailable");
  } finally { auth.authenticate = original; }
});

test("result writes are idempotent and only one competing outcome is recorded", async t => {
  const store = await fixture(t), player = { id: Buffer.alloc(32, 4) };
  const now = new Date("2026-07-12T22:30:00Z");
  const result = { puzzleId: "2026-07-12", attempts: 3 };
  assert.equal(await storeResult(store, player, result, now), "profile_required");
  await teamService(store).createTeam(player, "Amici", "Ada");
  const outcomes = await Promise.all([
    storeResult(store, player, result, now),
    storeResult(store, player, { ...result, attempts: null }, now),
  ]);
  assert.deepEqual(outcomes.slice().sort(), ["conflict", "saved"]);
  const winner = outcomes[0] === "saved" ? 3 : null;
  assert.equal(await storeResult(store, player, { ...result, attempts: winner }, new Date("2026-07-20")), "saved");
  assert.equal(await storeResult(store, player, { ...result, puzzleId: "2026-07-10" }, now), "expired");
});

test("hints require a prior guess each and are limited to two", () => {
  const { validResult } = require("../dist/results");
  const valid = (attempts, hints) => validResult({ puzzleId: "2026-07-14", attempts, hints });
  for (const n of [-1, 0.5, 3, "1", null, true]) assert.equal(valid(4, n), false);
  assert.equal(valid(1, 1), false);
  assert.equal(valid(2, 2), false);
  assert.ok(valid(2, 1) && valid(3, 2) && valid(null, 2) && valid(6, 0));
});

test("weekly and all-time scores deduct each hint once, clamp at zero and preserve historical rows", async t => {
  const store = await fixture(t), player = { id: Buffer.alloc(32, 7) };
  const teams = teamService(store);
  const { id } = await teams.createTeam(player, "Amici", "Sara");
  const { resultPartition, profileKey, directory } = require("../dist/table-store");
  const key = player.id.toString("hex");
  const profile = await store.get(directory, profileKey(key));
  await store.create({ partitionKey: resultPartition(key), rowKey: "2026-07-12", attempts: 2, membership: profile.membership });
  let sum = 0;
  for (const [day, attempts, hints, points] of [[13,3,1,3],[14,3,2,2],[15,5,2,0],[16,6,2,0],[17,null,1,0]]) {
    const puzzleId = "2026-07-" + day, now = new Date(puzzleId + "T12:00Z");
    const result = { puzzleId, attempts, hints };
    assert.equal(await storeResult(store, player, result, now), "saved");
    assert.equal(await storeResult(store, player, result, now), "saved");
    assert.equal(await storeResult(store, player, { puzzleId, attempts }, now), "conflict");
    const board = await teams.teamDetails(player, id, now);
    sum += points;
    assert.deepEqual(board.members[0].lastResult, { ...result, points });
    assert.equal(board.members[0].points, sum);
    assert.equal(board.allTimeMembers[0].points, sum + 5);
  }
});
