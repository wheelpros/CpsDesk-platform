import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { toBase32 } from "./base32";

/*
 * The codes authenticator apps show (RFC 6238), with the settings every app
 * supports: SHA-1, six digits, a new code every 30 seconds.
 */
const STEP_MS = 30_000;
const DIGITS = 6;
const SECRET_BYTES = 20;
/** A code from the step before or after still works, for a phone whose clock is a little off. */
const DRIFT = [0, -1, 1];

export const newTotpSecret = (): Buffer => randomBytes(SECRET_BYTES);

export const timeStepAt = (at: Date): number => Math.floor(at.getTime() / STEP_MS);

export function totpCode(secret: Buffer, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", secret).update(counter).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const number = digest.readUInt32BE(offset) & 0x7fffffff;
  return String(number % 10 ** DIGITS).padStart(DIGITS, "0");
}

/**
 * The time step a code belongs to, or null when it is wrong. Keep the step
 * and pass it as `after` next time, so a code seen over a shoulder can't be
 * used a second time.
 */
export function matchingStep(
  secret: Buffer,
  code: string,
  { at = new Date(), after = null }: { at?: Date; after?: number | null } = {},
): number | null {
  const typed = Buffer.from(code);
  const now = timeStepAt(at);
  for (const drift of DRIFT) {
    const step = now + drift;
    const expected = Buffer.from(totpCode(secret, step));
    if (typed.length !== expected.length || !timingSafeEqual(typed, expected)) continue;
    return after !== null && step <= after ? null : step;
  }
  return null;
}

/** What the QR code holds: the app shows the agency and the person's email beside the code. */
export function totpUri(secret: Buffer, issuer: string, account: string): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}`;
  const query = `secret=${toBase32(secret)}&issuer=${encodeURIComponent(issuer)}`;
  return `otpauth://totp/${label}?${query}`;
}
