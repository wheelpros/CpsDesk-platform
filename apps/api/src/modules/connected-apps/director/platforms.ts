import type {
  AccessScope,
  AllowedApplication,
  ConnectionPolicy,
  ConnectionPolicyUpdate,
} from "@cpsdesk/contracts";
import { registry } from "../../oauth/clients";
import { isGateway } from "../../oauth/profiles/hosted";

// A Director manages one platform. OAuth, consent and audit still identify the exact client.
const directoryIds = new Map([
  ["cpsdesk-chatgpt", "gateway-chatgpt"],
  ["cpsdesk-claude", "gateway-claude"],
]);
export const platforms = registry.applications.filter((app) => !isGateway(app.id));

export function methodIds(id: string) {
  const directory = directoryIds.get(id);
  return directory ? [id, directory] : [id];
}

type Directory = NonNullable<ConnectionPolicy["applications"][number]["directory"]>;

function mode(direct?: AccessScope[], directory?: AccessScope[]): Directory["mode"] {
  if (!direct) return directory ? "directoryOnly" : "shared";
  if (!directory) return "directOnly";
  return direct.length === directory.length && direct.every((area) => directory.includes(area))
    ? "shared"
    : "different";
}

/** A split approval proposes only the common areas until a Director reviews it. */
export function platformChoice(
  id: string,
  selected: AllowedApplication[],
  gatewayEnabled: boolean,
) {
  const directoryId = gatewayEnabled && directoryIds.get(id);
  const direct = selected.find((app) => app.id === id)?.access;
  const directory = selected.find((app) => app.id === directoryId)?.access;
  return {
    allowed: !!(direct || directory),
    access:
      direct && directory
        ? direct.filter((area) => directory.includes(area))
        : (direct ?? directory ?? []),
    ...(directoryId && { directory: { id: directoryId, mode: mode(direct, directory) } }),
  };
}

/** Resolve under the policy lock. Never infer directory approval from an old direct choice. */
export function resolveApplications(
  choices: ConnectionPolicyUpdate["applications"],
  previous: AllowedApplication[],
  gatewayEnabled: boolean,
) {
  const selected: AllowedApplication[] = [];
  for (const { id, access, methods } of choices) {
    const directoryId = directoryIds.get(id);
    // Reject forms opened against a different rollout state before changing any grants.
    if (!!methods !== (gatewayEnabled && !!directoryId)) return;
    if (methods === "preserve") {
      const existing = platformChoice(id, previous, true);
      if (!existing.directory || existing.directory.mode === "shared") return;
      selected.push(...previous.filter((app) => methodIds(id).includes(app.id)));
      continue;
    }
    if (methods === "single") {
      const approved = previous.filter((app) => methodIds(id).includes(app.id));
      if (approved.length !== 1) return;
      selected.push({ id: approved[0]!.id, access });
      continue;
    }
    selected.push({ id, access });
    if (!directoryId) continue;
    if (methods === "both") {
      selected.push({ id: directoryId, access });
    }
  }
  if (!gatewayEnabled) {
    // Keep dormant approvals on unrelated saves. Removing a platform or area still withdraws it.
    for (const [id, directoryId] of directoryIds) {
      const dormant = previous.find((app) => app.id === directoryId);
      if (!dormant) continue;
      const direct = previous.find((app) => app.id === id);
      const next = selected.find((app) => app.id === id);
      if (!direct) selected.push(dormant);
      else if (next)
        selected.push({
          id: directoryId,
          access: dormant.access.filter(
            (area) => !direct.access.includes(area) || next.access.includes(area),
          ),
        });
    }
  }
  return selected;
}
