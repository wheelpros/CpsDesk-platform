import { useState } from "react";

/**
 * The secret from an emailed link. It travels in the fragment (#token=...),
 * which browsers never send to a server or put in a Referer header.
 */
export function useLinkToken(): string | null {
  const [token] = useState(() => readToken(window.location.hash));
  return token;
}

export function readToken(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("token");
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}
