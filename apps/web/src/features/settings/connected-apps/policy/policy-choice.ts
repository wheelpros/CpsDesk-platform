import type { AllowedApplication, ConnectionPolicy } from "@cpsdesk/contracts";

const key = (choice: AllowedApplication[]) =>
  choice
    .map(({ id, access }) => [id, ...access.toSorted()].join(" "))
    .toSorted()
    .join("|");

export const savedChoice = (policy: ConnectionPolicy): AllowedApplication[] =>
  policy.applications.filter((app) => app.allowed).map(({ id, access }) => ({ id, access }));

/** What the server counts as approved can change without a new revision. */
export const formKey = (policy: ConnectionPolicy) =>
  [policy.revision, key(savedChoice(policy))].join("|");

/** Same apps with the same areas, whatever order they were switched on in. */
export const sameChoice = (one: AllowedApplication[], other: AllowedApplication[]) =>
  key(one) === key(other);
