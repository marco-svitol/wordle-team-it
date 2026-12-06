import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

export type Player = { tenantId: string; objectId: string };
export class AuthenticationError extends Error {}

let metadataPromise: Promise<{ issuer: string; keys: ReturnType<typeof createRemoteJWKSet> }> | undefined;
export function metadataUrl(authority: string, tenant: string): string {
  const url = new URL(authority);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) throw new Error("Invalid ENTRA_AUTHORITY");
  let path = url.pathname.replace(/\/+$/, "").replace(/\/v2\.0$/, "");
  if (!path) {
    if (!/^[0-9a-f-]{36}$/i.test(tenant)) throw new Error("Invalid ENTRA_EXTERNAL_TENANT_ID");
    path = "/" + tenant;
  }
  return url.origin + path + "/v2.0/.well-known/openid-configuration";
}
async function metadata(tenant: string) {
  if (!metadataPromise) {
    metadataPromise = (async () => {
      const authority = process.env.ENTRA_AUTHORITY;
      if (!authority) throw new Error("Invalid ENTRA_AUTHORITY");
      const response = await fetch(metadataUrl(authority, tenant), { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error("OIDC metadata unavailable");
      const data = await response.json() as { issuer?: string; jwks_uri?: string };
      if (!data.issuer?.startsWith("https://") || !data.jwks_uri?.startsWith("https://")) throw new Error("Invalid OIDC metadata");
      return { issuer: data.issuer, keys: createRemoteJWKSet(new URL(data.jwks_uri)) };
    })().catch(error => { metadataPromise = undefined; throw error; });
  }
  return metadataPromise;
}

export function playerFromClaims(payload: JWTPayload, tenant: string): Player {
  const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (typeof payload.tid !== "string" || payload.tid.toLowerCase() !== tenant.toLowerCase() ||
      typeof payload.oid !== "string" || !guid.test(payload.oid) ||
      typeof payload.scp !== "string" || !payload.scp.split(" ").includes("access_as_user")) {
    throw new AuthenticationError("Invalid claims");
  }
  return { tenantId: payload.tid.toLowerCase(), objectId: payload.oid.toLowerCase() };
}

export async function verifyToken(token: string, keys: ReturnType<typeof createRemoteJWKSet>, issuer: string, audience: string, tenant: string): Promise<Player> {
  try {
    const { payload } = await jwtVerify(token, keys, { issuer, audience, algorithms: ["RS256"], requiredClaims: ["exp", "tid", "oid", "scp"] });
    return playerFromClaims(payload, tenant);
  } catch (error) {
    if (error instanceof AuthenticationError) throw error;
    throw new AuthenticationError("Invalid token");
  }
}

export async function authenticate(header: string | null): Promise<Player> {
  const match = /^Bearer ([^\s]+)$/i.exec(header || "");
  if (!match) throw new AuthenticationError("Missing token");
  const tenant = process.env.ENTRA_EXTERNAL_TENANT_ID;
  const audience = process.env.API_CLIENT_ID;
  if (!tenant || !audience) throw new Error("Entra configuration is incomplete");
  const oidc = await metadata(tenant);
  return verifyToken(match[1], oidc.keys, oidc.issuer, audience, tenant);
}