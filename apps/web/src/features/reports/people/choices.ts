import type { ReportPerson } from "@cpsdesk/contracts";

/** Someone who can be picked, or was picked earlier. */
export interface Choice {
  id: string;
  name: string;
  role: string | null;
}

/** People already on a report stay in the list even when they couldn't be picked today. */
export function withSaved(
  choices: readonly Choice[],
  saved: readonly ReportPerson[],
  formerName: string,
): Choice[] {
  const missing = saved.filter((person) => !choices.some((choice) => choice.id === person.id));
  return [
    ...choices,
    ...missing.map(({ id, name, role }) => ({ id, name: name ?? formerName, role })),
  ];
}

export const chosenFrom = (choices: readonly Choice[], ids: readonly string[]): Choice[] =>
  ids.flatMap((id) => choices.find((choice) => choice.id === id) ?? []);
