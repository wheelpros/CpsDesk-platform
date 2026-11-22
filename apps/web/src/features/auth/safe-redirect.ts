/** Only same-app paths, so a crafted link can't send people to another site after sign-in. */
export function safeRedirect(target: unknown): string {
  // One leading slash, not followed by another slash or a backslash (browsers read "/\" as "//").
  return typeof target === "string" && /^\/(?![/\\])/.test(target) ? target : "/";
}
