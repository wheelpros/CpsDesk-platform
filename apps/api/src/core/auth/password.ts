import { randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";

// Verified against when the account doesn't exist or has no password yet,
// so a wrong email takes as long as a wrong password.
const unknownAccountHash = hash(randomBytes(32).toString("hex"));

/** argon2id with the library's OWASP-aligned defaults (19 MiB, 2 passes). */
export function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export async function verifyPassword(
  storedHash: string | null,
  password: string,
): Promise<boolean> {
  const isMatch = await verify(storedHash ?? (await unknownAccountHash), password).catch(
    () => false,
  );
  return storedHash !== null && isMatch;
}
