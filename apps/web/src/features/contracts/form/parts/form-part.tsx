import type { ContractBlank } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { partOf } from "./contract-place";

/** Whether this part is among what is marked as missing. */
export const isMarkedIn = (marked: readonly ContractBlank[], part: string) =>
  marked.some((blank) => partOf(blank) === part);

/** Carries the name its place goes by, so the form can put the reader there. */
export function FormPart({ part, children }: { part: string; children: ReactNode }) {
  return <div data-part={part}>{children}</div>;
}
