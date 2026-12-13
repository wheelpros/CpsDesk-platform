import type { PermissionGroup } from "../permission-groups";

/** Areas keeping only the permissions whose label holds the search; empty areas drop out. */
export function matchingGroups<R extends { permission: string }>(
  groups: readonly PermissionGroup<R>[],
  query: string,
  labelOf: (permission: string) => string,
): PermissionGroup<R>[] {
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
