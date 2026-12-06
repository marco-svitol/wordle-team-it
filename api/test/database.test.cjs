const { test } = require("node:test");
const assert = require("node:assert/strict");
const { SqlUnavailableError, usingConnection } = require("../dist/database.js");

test("SQL errors become temporary failures and connections close", async () => {
  let closed = 0;
  await assert.rejects(usingConnection(async () => ({ close: async () => { closed++; } }), async () => {
    throw { code: "ESOCKET" };
  }), SqlUnavailableError);
  assert.equal(closed, 1);
});

test("permanent SQL errors do not become availability errors", async () => {
  const error = { number: 229 };
  await assert.rejects(usingConnection(async () => ({ close: async () => {} }), async () => { throw error; }), value => value === error);
});