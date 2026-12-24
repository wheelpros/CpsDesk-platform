import type { AllowedApplication } from "@cpsdesk/contracts";
import { registry } from "../../oauth/clients";
import { isGateway } from "../../oauth/profiles/hosted";

// A Director manages one platform. OAuth, consent and audit still identify the exact client.
const gatewayIds = new Map([
  ["cpsdesk-chatgpt", "gateway-chatgpt"],
  ["cpsdesk-claude", "gateway-claude"],
]);
export const platforms = registry.applications.filter((app) => !isGateway(app.id));

/** Every application a platform has had, so ending its connections leaves none behind. */
export function applicationIds(id: string) {
  const gatewayId = gatewayIds.get(id);
  return gatewayId ? [id, gatewayId] : [id];
}

/** The application people connect a platform through right now. */
export function activeId(id: string, gatewayEnabled: boolean) {
  return (gatewayEnabled && gatewayIds.get(id)) || id;
}

export function platformChoice(
  id: string,
  selected: AllowedApplication[],
  gatewayEnabled: boolean,
) {
  const approved = selected.find((app) => app.id === activeId(id, gatewayEnabled));
  return { allowed: !!approved, access: approved?.access ?? [] };
}

/**
 * Resolve under the policy lock. With the gateway on only its approvals are stored. With it
 * off, its earlier approvals stay dormant, and removing a platform or area still withdraws them.
 */
export function resolveApplications(
  choices: AllowedApplication[],
  previous: AllowedApplication[],
  gatewayEnabled: boolean,
) {
  const selected = choices.map(({ id, access }) => ({ id: activeId(id, gatewayEnabled), access }));
  if (gatewayEnabled) return selected;
  for (const [id, gatewayId] of gatewayIds) {
    const dormant = previous.find((app) => app.id === gatewayId);
    if (!dormant) continue;
    const direct = previous.find((app) => app.id === id);
    const next = selected.find((app) => app.id === id);
    if (!direct) selected.push(dormant);
    else if (next)
      selected.push({
        id: gatewayId,
        access: dormant.access.filter(
          (area) => !direct.access.includes(area) || next.access.includes(area),
        ),
      });
  }
  return selected;
}
