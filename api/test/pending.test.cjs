const { test } = require("node:test");
const assert = require("node:assert/strict");
const queue = require("../../pending.js");
function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
}
test("offline pending result survives reload, is account-scoped and is not duplicated", async () => {
  const store = storage();
  const result = { puzzleId: "2024-06-01", attempts: 3 };
  queue.put(store, "account-a", result);
  queue.put(store, "account-a", result);
  assert.equal(queue.read(store).length, 1);
  await queue.flush(store, "account-a", async () => ({ status: 503 }));
  assert.equal(queue.read(store)[0].status, "pending");
  let calls = 0;
  await queue.flush(store, "account-b", async () => { calls++; return { status: 200 }; });
  assert.equal(calls, 0);
  await queue.flush(store, "account-a", async sent => { calls++; assert.deepEqual(sent, result); return { status: 200 }; });
  assert.equal(calls, 1);
  assert.deepEqual(queue.read(store), []);
});
test("expired results remain visible", async () => {
  const store = storage();
  queue.put(store, "account-a", { puzzleId: "2024-06-01", attempts: null });
  queue.put(store, "account-a", { puzzleId: "2024-06-02", attempts: 2 });
  await queue.flush(store, "account-a", async result => result.puzzleId === "2024-06-01" ? { status: 409, error: "expired" } : { status: 200 });
  assert.equal(queue.read(store)[0].status, "expired");
  assert.equal(queue.read(store).length, 1);
});