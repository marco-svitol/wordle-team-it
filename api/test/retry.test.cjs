const { test } = require("node:test");
const assert = require("node:assert/strict");
const { isTransientSqlError, retrySql } = require("../dist/retry.js");

test("SQL retries are bounded", async () => {
  let attempts = 0;
  const delays = [];
  await assert.rejects(retrySql(async () => {
    attempts++;
    throw { code: "ETIMEOUT" };
  }, async ms => { delays.push(ms); }));
  assert.equal(attempts, 3);
  assert.deepEqual(delays, [250, 500]);
});

test("SQL retries do not mask permanent errors", async () => {
  let attempts = 0;
  const error = { number: 229 };
  await assert.rejects(retrySql(async () => { attempts++; throw error; }), value => value === error);
  assert.equal(attempts, 1);
  assert.equal(isTransientSqlError({ originalError: { number: 40613 } }), true);
  assert.equal(isTransientSqlError({ originalError: { info: { number: 40613 } } }), true);
  const cycle = {}; cycle.cause = cycle;
  assert.equal(isTransientSqlError(cycle), false);
});