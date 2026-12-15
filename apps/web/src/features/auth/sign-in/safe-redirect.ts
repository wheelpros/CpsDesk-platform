/** Only same-app paths, so a crafted link can't send people to another site after sign-in. */
export function safeRedirect(target: unknown): string {
  // One leading slash, not followed by another slash or a backslash (browsers read "/\" as "//").
  return typeof target === "string" && /^\/(?![/\\])/.test(target) ? target : "/";
}

/** Only the server-rendered consent route needs a full page load after sign-in. */
export function isConsentRedirect(path: string): boolean {
  return /^\/api\/oauth\/connect\/[A-Za-z0-9_-]+$/.test(path);
}
