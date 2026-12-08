import { createHash } from "node:crypto";

export type Player = { id: Buffer };

export class AuthenticationError extends Error {}

export async function authenticate(header: string | null): Promise<Player> {
  const match = header?.match(/^Bearer ([A-Za-z0-9_-]{43})$/i);
  if (!match) throw new AuthenticationError("missing_device_key");
  return { id: createHash("sha256").update(match[1], "ascii").digest() };
}
