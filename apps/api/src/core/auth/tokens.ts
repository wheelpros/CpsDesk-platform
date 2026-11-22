import { createHash, randomBytes } from "node:crypto";

const TOKEN_BYTES = 32;

/** A secret for a cookie or a link: 32 random bytes, base64url (43 characters). */
export const newToken = () => randomBytes(TOKEN_BYTES).toString("base64url");

/** What the database keeps instead of the secret, so a leak can't be replayed. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
