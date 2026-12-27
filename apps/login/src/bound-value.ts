/*
 * Google carries the state and the nonce for us, so they also carry the portal:
 * "orbsai.<the portal's own value>". The state says where to send the browser
 * back. The nonce comes back signed inside Google's answer, which is what stops
 * one portal from using a sign-in that was started for another.
 */
export const bindToPortal = (portalId: string, value: string) => `${portalId}.${value}`;

export function readBoundValue(bound: string): { portalId: string; value: string } | null {
  const dot = bound.indexOf(".");
  if (dot < 1) return null;
  return { portalId: bound.slice(0, dot), value: bound.slice(dot + 1) };
}
