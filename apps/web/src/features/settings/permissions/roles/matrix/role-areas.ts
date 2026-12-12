import type { AssignableStaffRole, RolePermissions } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { cellValue, type RoleDraft } from "../role-draft";

type Row = RolePermissions["rows"][number];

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

/** A role's count for HeldCount, read out with the role's name. */
export function roleHeld(t: TFunction, role: AssignableStaffRole, held: number, total: number) {
  return {
    held,
    total,
    label: t("settings.permissions.held", { role: t(`roles.${role}`), held, total }),
  };
}
