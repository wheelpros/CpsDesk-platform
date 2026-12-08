import { MUTED_ALWAYS_UNTIL, type MuteDuration } from "@cpsdesk/contracts";

const HOUR_MS = 60 * 60 * 1000;
const LENGTH_MS = { "8h": 8 * HOUR_MS, "1w": 7 * 24 * HOUR_MS } as const;

/** When a mute chosen now ends; null turns notifications back on. */
export function muteUntil(duration: MuteDuration, now = new Date()): Date | null {
  if (duration === "off") return null;
  if (duration === "always") return new Date(MUTED_ALWAYS_UNTIL);
  return new Date(now.getTime() + LENGTH_MS[duration]);
}
