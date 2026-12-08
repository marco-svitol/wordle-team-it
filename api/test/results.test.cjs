const { test } = require("node:test");
const assert = require("node:assert/strict");
const { HttpRequest } = require("@azure/functions");
const { resultHandler, healthHandler, teamHandler } = require("../dist/functions.js");
const { SqlUnavailableError } = require("../dist/database.js");
const auth = require("../dist/auth.js");

test("SQL unavailable returns a temporary API error", async () => {
  const handler = resultHandler({ authenticate: async () => ({ id: Buffer.alloc(32, 1) }), saveResult: async () => { throw new SqlUnavailableError({ code: "ESOCKET" }); } });
  const request = new HttpRequest({ method: "POST", url: "http://localhost/api/results", body: { string: JSON.stringify({ puzzleId: "2024-06-01", attempts: null }) } });
  const response = await handler(request);
  assert.equal(response.status, 503);
  assert.equal(response.jsonBody.error, "sql_unavailable");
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
test("health succeeds independently of SQL", async () => {
  assert.equal((await healthHandler()).status, 200);
});
test("team data returns 503 when SQL is unavailable", async () => {
  const original = auth.authenticate;
  auth.authenticate = async () => ({ id: Buffer.alloc(32, 1) });
  try {
    const handler = teamHandler(async () => { throw new SqlUnavailableError({ code: "ESOCKET" }); });
    const response = await handler(new HttpRequest({ method: "GET", url: "http://localhost/api/teams" }));
    assert.equal(response.status, 503);
    assert.equal(response.jsonBody.error, "sql_unavailable");
  } finally { auth.authenticate = original; }
});
