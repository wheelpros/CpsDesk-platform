/** What we accept from Google about the person signing in. */
export interface GoogleIdentity {
  subject: string;
  email: string;
  emailVerified: boolean;
  /** As the person wrote it at Google; null when Google sends none. */
  name: string | null;
  nonce: string | undefined;
}

const NAME_MAX_LENGTH = 150;

const ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);

/** Reads and checks the claims of an ID token received directly from Google. */
export function identityFromIdToken(
  idToken: string,
  clientId: string,
  now = Date.now(),
): GoogleIdentity {
  const payload = idToken.split(".")[1];
  if (!payload) throw new Error("Malformed ID token");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as Record<
    string,
    unknown
  >;

  if (!ISSUERS.has(String(claims.iss))) throw new Error("ID token from another issuer");
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audience.includes(clientId)) throw new Error("ID token for another client");
  if (typeof claims.exp !== "number" || claims.exp * 1000 <= now)
    throw new Error("ID token expired");
  if (typeof claims.sub !== "string" || typeof claims.email !== "string") {
    throw new Error("ID token without subject or email");
  }
  return {
    subject: claims.sub,
    email: claims.email.toLowerCase(),
    emailVerified: claims.email_verified === true,
    name: nameFrom(claims.name),
    nonce: typeof claims.nonce === "string" ? claims.nonce : undefined,
  };
}

const nameFrom = (claim: unknown): string | null =>
  typeof claim === "string" ? claim.trim().slice(0, NAME_MAX_LENGTH) || null : null;
