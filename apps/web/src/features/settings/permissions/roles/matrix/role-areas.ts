import type { AssignableStaffRole, RolePermissions } from "@cpsdesk/contracts";
import type { PermissionGroup } from "../../permission-groups";
import { cellValue, type RoleDraft } from "../role-draft";

type Row = RolePermissions["rows"][number];

/** Areas keeping only the permissions whose label holds the search; empty areas drop out. */
export function matchingGroups(
  groups: readonly PermissionGroup<Row>[],
  query: string,
  labelOf: (permission: string) => string,
): PermissionGroup<Row>[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return [...groups];
  return groups
    .map((group) => ({
      ...group,
      rows: group.rows.filter((row) =>
        labelOf(row.permission).toLocaleLowerCase().includes(needle),
      ),
    }))
    .filter((group) => group.rows.length > 0);
}

/** How many of the area's permissions the role holds, counting unsaved switches. */
export function heldIn(
  saved: RolePermissions,
  draft: RoleDraft,
  role: AssignableStaffRole,
  rows: readonly Row[],
): number {
  return rows.filter((row) => cellValue(saved, draft, role, row.permission)).length;
}

export function hasUnsaved(draft: RoleDraft, rows: readonly Row[]): boolean {
  const permissions = new Set(rows.map((row) => row.permission));
  return Object.keys(draft).some((key) => permissions.has(key.slice(key.indexOf("|") + 1)));
}
