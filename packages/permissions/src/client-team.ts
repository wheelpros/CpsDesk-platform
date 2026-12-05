import { DIRECTOR_ROLE, type Role, type StaffRole } from "./catalog";

/*
 * Who may change which column of a client's staff team. Like staff-rules,
 * this is the hierarchy, not a permission (the original portal's
 * api/team-scope.php): each role manages the roles under it.
 *   the Director         Account Managers, Super Admins and Admins
 *   an Account Manager   Super Admins and Admins
 *   a Super Admin        Admins
 *   an Admin             nobody
 */

/** A client team's columns, in the order the profile shows them. */
export const TEAM_ROLES = [
  "account_manager",
  "super_admin",
  "admin",
] as const satisfies readonly StaffRole[];
export type TeamRole = (typeof TEAM_ROLES)[number];

const MANAGES: Record<Role, readonly TeamRole[]> = {
  [DIRECTOR_ROLE]: TEAM_ROLES,
  account_manager: ["super_admin", "admin"],
  super_admin: ["admin"],
  admin: [],
};

export function teamColumnsFor(role: Role | null): readonly TeamRole[] {
  return role ? (MANAGES[role] ?? []) : [];
}

export function isTeamRole(value: unknown): value is TeamRole {
  return (TEAM_ROLES as readonly unknown[]).includes(value);
}

/** Columns that hold one person: adding someone there replaces whoever held it. */
export const SOLE_TEAM_ROLES: readonly TeamRole[] = ["account_manager"];

export function isSoleTeamRole(role: TeamRole): boolean {
  return SOLE_TEAM_ROLES.includes(role);
}
