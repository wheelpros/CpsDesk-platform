import {
  DIRECTOR_ROLE,
  isAssignable,
  isDirectorOnly,
  isStaffRole,
  PERMISSION_KEYS,
  PERMISSIONS,
  type Permission,
  type Role,
} from "./catalog";

/** Who is asking. Clients never hold a staff permission. */
export interface Principal {
  kind: "staff" | "client";
  role: Role | null;
}

/** The Director's stored choices that apply to one person: permission -> allowed. */
export interface PermissionRows {
  role: Partial<Record<Permission, boolean>>;
  person: Partial<Record<Permission, boolean>>;
}

export type DecisionSource = "system" | "director" | "override" | "role" | "default";

export interface Decision {
  allowed: boolean;
  source: DecisionSource;
}

const NO: Decision = { allowed: false, source: "system" };

/**
 * May this person do this, and why. In order:
 *   system    a client, no role, or an unknown role: no
 *   director  the Director: yes
 *   override  this person's own Allow or Deny
 *   role      their role's row, which the Director set
 *   default   the catalog default for their role
 * Assignable Director-only keys count one-person overrides only.
 */
export function decide(
  principal: Principal,
  permission: Permission,
  rows: PermissionRows,
): Decision {
  if (principal.kind !== "staff" || !principal.role) return NO;
  if (principal.role === DIRECTOR_ROLE) return { allowed: true, source: "director" };
  if (!isStaffRole(principal.role) || !isAssignable(permission)) return NO;

  const override = rows.person[permission];
  if (override !== undefined) return { allowed: override, source: "override" };
  if (isDirectorOnly(permission)) return { allowed: false, source: "default" };

  const roleRow = rows.role[permission];
  if (roleRow !== undefined) return { allowed: roleRow, source: "role" };

  const defaults: readonly string[] = PERMISSIONS[permission].roles;
  return { allowed: defaults.includes(principal.role), source: "default" };
}

/** Every key the person holds: what the web app shows and hides by. */
export function effectivePermissions(principal: Principal, rows: PermissionRows): Permission[] {
  return PERMISSION_KEYS.filter((permission) => decide(principal, permission, rows).allowed);
}

/** For the few choices nobody can be handed: the Director's role itself, not a permission. */
export function isDirector(principal: Principal) {
  return principal.kind === "staff" && principal.role === DIRECTOR_ROLE;
}
