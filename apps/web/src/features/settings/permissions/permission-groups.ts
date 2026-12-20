import {
  isAssignable,
  isPermission,
  PERMISSION_AREAS,
  PERMISSIONS,
  type Permission,
  type PermissionArea,
  type StaffRole,
} from "@cpsdesk/permissions";

export interface PermissionGroup<R> {
  area: PermissionArea;
  rows: R[];
}

/**
 * Rows under their area, in catalog order. Keys this web app doesn't know
 * (a newer API) are left out rather than shown unlabelled.
 */
export function groupByArea<R extends { permission: string }>(
  rows: readonly R[],
  { withDirector }: { withDirector: boolean },
): PermissionGroup<R>[] {
  return PERMISSION_AREAS.filter((area) => withDirector || area !== "director")
    .map((area) => ({
      area,
      rows: rows.filter(
        (row) =>
          isPermission(row.permission) &&
          isAssignable(row.permission) &&
          PERMISSIONS[row.permission].area === area,
      ),
    }))
    .filter((group) => group.rows.length > 0);
}

/** What the role holds before the Director changes anything. */
export const roleDefault = (role: StaffRole, permission: Permission): boolean =>
  (PERMISSIONS[permission].roles as readonly StaffRole[]).includes(role);

/** Its label lives under settings.permissions.keys, nested by its dots. */
export const permissionLabel = (permission: string) => `settings.permissions.keys.${permission}`;
