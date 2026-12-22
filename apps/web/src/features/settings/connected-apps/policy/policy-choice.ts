import type { AccessScope, ConnectionPolicy, ConnectionPolicyUpdate } from "@cpsdesk/contracts";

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

/** The areas a choice stands for. An untouched earlier approval has the saved ones. */
export const areasOf = (app: Platform, choice: PlatformChoice) =>
  choice.methods === "preserve" ? app.access : choice.access;

/** Editing areas keeps the approved method. Only combining adds the other one. */
export function withAreas(
  app: Platform,
  choice: PlatformChoice,
  access: AccessScope[],
): PlatformChoice {
  if (choice.methods !== "preserve" && choice.methods !== "single") return { ...choice, access };
  const edited: PlatformChoice = { id: app.id, access, methods: "single" };
  return sameChoice([edited], [{ ...edited, access: app.access }]) ? initialChoice(app) : edited;
}

/** The gateway can be switched without a new revision, and the form sends different choices then. */
export const formKey = ({ revision, applications }: ConnectionPolicy) =>
  [revision, ...applications.map((app) => app.directory?.id ?? "")].join("|");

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
