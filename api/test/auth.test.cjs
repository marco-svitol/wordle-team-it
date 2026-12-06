const { test } = require("node:test");
const assert = require("node:assert/strict");
const { generateKeyPair, SignJWT, exportJWK, createLocalJWKSet } = require("jose");
const { verifyToken, AuthenticationError, metadataUrl } = require("../dist/auth.js");

test("External ID discovery accepts root and tenant-scoped authorities", () => {
  const tenant = "01234567-0123-0123-0123-0123456789ab";
  const expected = `https://example.ciamlogin.com/${tenant}/v2.0/.well-known/openid-configuration`;
  assert.equal(metadataUrl("https://example.ciamlogin.com/", tenant), expected);
  assert.equal(metadataUrl(`https://example.ciamlogin.com/${tenant}/v2.0`, tenant), expected);
  assert.throws(() => metadataUrl("http://example.ciamlogin.com/", tenant));
});

test("signed access tokens require issuer, audience, expiry, tenant and scope", async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const jwk = await exportJWK(publicKey); jwk.kid = "test";
  const keys = createLocalJWKSet({ keys: [jwk] });
  const tenant = "01234567-0123-0123-0123-0123456789ab";
  const claims = { tid: tenant, oid: tenant, scp: "access_as_user" };
  async function signed(overrides = {}, issuer = "https://issuer", audience = "api", expiry = "1h") {
    return new SignJWT({ ...claims, ...overrides }).setProtectedHeader({ alg: "RS256", kid: "test" }).setIssuer(issuer).setAudience(audience).setExpirationTime(expiry).sign(privateKey);
  }
  assert.equal((await verifyToken(await signed(), keys, "https://issuer", "api", tenant)).tenantId, tenant);
  const otherKey = await generateKeyPair("RS256");
  const forged = await new SignJWT(claims).setProtectedHeader({ alg: "RS256", kid: "test" }).setIssuer("https://issuer").setAudience("api").setExpirationTime("1h").sign(otherKey.privateKey);
  await assert.rejects(verifyToken(forged, keys, "https://issuer", "api", tenant), AuthenticationError);
  for (const token of [await signed({}, "https://wrong"), await signed({}, "https://issuer", "wrong"), await signed({}, "https://issuer", "api", "-1h"), await signed({ scp: "other" }), await signed({ tid: "other" })]) {
    await assert.rejects(verifyToken(token, keys, "https://issuer", "api", tenant), AuthenticationError);
  }
});