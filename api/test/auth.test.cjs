const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { authenticate, AuthenticationError } = require("../dist/auth.js");

test("a device key resolves to its hash, with no identity-provider lookup", async () => {
  const key = Buffer.alloc(32, 3).toString("base64url");
  assert.deepEqual(await authenticate("Bearer " + key), {
    id: createHash("sha256").update(key).digest(),
  });
  await assert.rejects(authenticate("Bearer malformed"), AuthenticationError);
  await assert.rejects(authenticate(null), AuthenticationError);
});
