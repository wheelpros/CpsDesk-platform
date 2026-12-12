import type { AssignableStaffRole, RolePermissions } from "@cpsdesk/contracts";
import { isPermission, isRisky } from "@cpsdesk/permissions";
import { roleDefault } from "../permission-groups";
import { withoutKey } from "../without-key";

/** Unsaved switches, keyed "role|permission". */
export type RoleDraft = Readonly<Record<string, boolean>>;

const keyOf = (role: AssignableStaffRole, permission: string) => `${role}|${permission}`;

export interface RoleChange {
  role: AssignableStaffRole;
  permission: string;
  /** null hands the cell back to the catalog default. */
  allowed: boolean | null;
}

export function savedCell(saved: RolePermissions, role: AssignableStaffRole, permission: string) {
  return saved.rows.find((row) => row.permission === permission)?.[role];
}

export function cellValue(
  saved: RolePermissions,
  draft: RoleDraft,
  role: AssignableStaffRole,
  permission: string,
): boolean {
  return draft[keyOf(role, permission)] ?? savedCell(saved, role, permission)?.allowed ?? false;
}

/** A switch put back where it was saved leaves the draft. */
export function withSwitch(
  saved: RolePermissions,
  draft: RoleDraft,
  change: { role: AssignableStaffRole; permission: string; allowed: boolean },
): RoleDraft {
  const key = keyOf(change.role, change.permission);
  const rest = withoutKey(draft, key);
  const isSaved = savedCell(saved, change.role, change.permission)?.allowed === change.allowed;
  return isSaved ? rest : { ...rest, [key]: change.allowed };
}

/** What to send: a value that matches the catalog default is sent as null, so the role follows it again. */
export function roleChanges(draft: RoleDraft): RoleChange[] {
  return Object.entries(draft).flatMap(([key, allowed]) => {
    const [role, permission] = key.split("|") as [AssignableStaffRole, string];
    if (!isPermission(permission)) return [];
    return [
      { role, permission, allowed: allowed === roleDefault(role, permission) ? null : allowed },
    ];
  });
}

/** Switches turned on that widen access to records or erase them: Settings asks before saving them. */
export const riskyGrants = <C extends { permission: string; allowed: boolean }>(
  changes: readonly C[],
) =>
  changes.filter(
    (change) => change.allowed && isPermission(change.permission) && isRisky(change.permission),
  );

/** The draft as the switches show it, for riskyGrants. */
export const draftSwitches = (draft: RoleDraft) =>
  Object.entries(draft).map(([key, allowed]) => {
    const [role, permission] = key.split("|") as [AssignableStaffRole, string];
    return { role, permission, allowed };
  });
