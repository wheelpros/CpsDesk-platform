import { createHash } from "node:crypto";

export const pkceChallenge = (verifier: string) =>
  createHash("sha256").update(verifier).digest("base64url");
