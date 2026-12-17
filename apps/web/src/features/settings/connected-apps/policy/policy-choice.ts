import type { AllowedApplication, ConnectionPolicy } from "@cpsdesk/contracts";

export const savedChoice = (policy: ConnectionPolicy): AllowedApplication[] =>
  policy.applications.filter((app) => app.allowed).map(({ id, access }) => ({ id, access }));

const key = (choice: AllowedApplication[]) =>
  choice
    .map(({ id, access }) => [id, ...access.toSorted()].join(" "))
    .toSorted()
    .join("|");

/** Same apps with the same areas, whatever order they were switched on in. */
export const sameChoice = (one: AllowedApplication[], other: AllowedApplication[]) =>
  key(one) === key(other);
