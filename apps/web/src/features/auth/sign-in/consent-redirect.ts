/** Only the server-rendered consent route needs a full page load after sign-in. */
export function isConsentRedirect(path: string): boolean {
  return /^\/api\/oauth\/connect\/[A-Za-z0-9_-]+$/.test(path);
}
