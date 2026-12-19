import type { AllowedApplication, ConnectionPolicy } from "@cpsdesk/contracts";

export const DISCONNECT_WORD = "DISCONNECT";

// A new grant can arrive without changing the policy revision or the displayed counts.
export function policyConfirmation(
  policy: ConnectionPolicy,
  enabled: boolean,
  chosen: AllowedApplication[],
  clients = false,
) {
  if (!policy.staffEnabled && !policy.clientsEnabled) return "none";
  if ((policy.staffEnabled && !enabled) || (policy.clientsEnabled && !clients)) return "shutdown";
  const kept = new Set(chosen.map((app) => app.id));
  const removed = policy.applications.some((app) => app.allowed && !kept.has(app.id));
  return removed ? "remove" : "none";
}
