import type { ConnectionPolicy } from "@cpsdesk/contracts";

export const DISCONNECT_WORD = "DISCONNECT";

// A new grant can arrive without changing the policy revision or the displayed counts.
export function policyConfirmation(policy: ConnectionPolicy, enabled: boolean, chosen: string[]) {
  if (!policy.staffEnabled) return "none";
  if (!enabled) return "shutdown";
  const removed = policy.applications.some((app) => app.allowed && !chosen.includes(app.id));
  return removed ? "remove" : "none";
}
