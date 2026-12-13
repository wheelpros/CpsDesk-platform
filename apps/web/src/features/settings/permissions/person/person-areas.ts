import type { PersonPermissions } from "@cpsdesk/contracts";
import { allowedWith, choiceOf, type PersonDraft } from "./person-draft";

type Row = PersonPermissions["rows"][number];

/** How many of the area's permissions they would hold, counting unsaved choices. */
export const personHeldIn = (draft: PersonDraft, rows: readonly Row[]): number =>
  rows.filter((row) => allowedWith(row, choiceOf(row, draft))).length;

export const personHasUnsaved = (draft: PersonDraft, rows: readonly Row[]): boolean =>
  rows.some((row) => row.permission in draft);
