import type { ContractBlank } from "@cpsdesk/contracts";
import type { ReactNode } from "react";

/** One name for a part of the form, so the list of what is missing can open it. */
export const partOf = (blank: ContractBlank): string =>
  "id" in blank ? `${blank.id}-${blank.input}` : blank.part;

/** Whether this part is among what is marked as missing. */
export const isMarkedIn = (marked: readonly ContractBlank[], part: string) =>
  marked.some((blank) => partOf(blank) === part);

export function FormPart({ part, children }: { part: string; children: ReactNode }) {
  return <div data-part={part}>{children}</div>;
}
