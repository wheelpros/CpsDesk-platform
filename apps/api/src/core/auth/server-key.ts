import { timingSafeEqual } from "node:crypto";
import type { FastifyRequest } from "fastify";
import { hashToken } from "./tokens";

const BEARER_KEY = /^Bearer ([\w-]{43})$/;

/**
 * Whether another server sent the key this one was given the hash of. The key
 * is 32 random bytes from newToken(), so its plain SHA-256 is safe to keep in
 * the settings. Without a hash nobody has a key.
 */
export function hasServerKey(
  { headers }: Pick<FastifyRequest, "headers">,
  keyHash: string | undefined,
): boolean {
  const key = BEARER_KEY.exec(headers.authorization ?? "")?.[1];
  if (!key || !keyHash) return false;
  return timingSafeEqual(Buffer.from(hashToken(key), "hex"), Buffer.from(keyHash, "hex"));
}
