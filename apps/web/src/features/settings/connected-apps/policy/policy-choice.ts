import type { ConnectionPolicy, ConnectionPolicyUpdate } from "@cpsdesk/contracts";

export type PlatformChoice = ConnectionPolicyUpdate["applications"][number];
type Platform = ConnectionPolicy["applications"][number];

export function sharedChoice({ id, access, directory }: Platform): PlatformChoice {
  return directory ? { id, access, methods: "both" } : { id, access };
}

/** Keep earlier method-specific permissions until the Director explicitly combines them. */
export function initialChoice(app: Platform): PlatformChoice {
  if (app.directory && app.directory.mode !== "shared")
    return { id: app.id, methods: "preserve", access: [] };
  return sharedChoice(app);
}

export const savedChoice = (policy: ConnectionPolicy) =>
  policy.applications.filter((app) => app.allowed).map(initialChoice);

const key = (choice: PlatformChoice[]) =>
  choice
    .map(({ id, access, methods }) => [id, methods, ...access.toSorted()].join(" "))
    .toSorted()
    .join("|");

/** Same apps with the same areas, whatever order they were switched on in. */
export const sameChoice = (one: PlatformChoice[], other: PlatformChoice[]) =>
  key(one) === key(other);
