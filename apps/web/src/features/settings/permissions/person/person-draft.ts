import type { PersonPermissions } from "@cpsdesk/contracts";
import { withoutKey } from "../without-key";

/** For one permission: follow the role, or allow or deny for this person alone. */
export type PersonChoice = "role" | "allow" | "deny";
export type PersonDraft = Readonly<Record<string, PersonChoice>>;
type Row = PersonPermissions["rows"][number];

export const savedChoice = (row: Row): PersonChoice =>
  row.source === "override" ? (row.allowed ? "allow" : "deny") : "role";

export const choiceOf = (row: Row, draft: PersonDraft): PersonChoice =>
  draft[row.permission] ?? savedChoice(row);

/** Whether they would hold it with this choice. */
export const allowedWith = (row: Row, choice: PersonChoice): boolean =>
  choice === "role" ? row.roleAllows : choice === "allow";

/** A choice put back to what was saved leaves the draft. */
export function withChoice(row: Row, draft: PersonDraft, choice: PersonChoice): PersonDraft {
  const rest = withoutKey(draft, row.permission);
  return choice === savedChoice(row) ? rest : { ...rest, [row.permission]: choice };
}

const ALLOWED: Record<PersonChoice, boolean | null> = { role: null, allow: true, deny: false };

export const personChanges = (draft: PersonDraft) =>
  Object.entries(draft).map(([permission, choice]) => ({ permission, allowed: ALLOWED[choice] }));
