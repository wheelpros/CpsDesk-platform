import {
  DIRECTOR_ROLE,
  isAssignable,
  isDirectorOnly,
  type Permission,
  type Role,
  type StaffRole,
} from "./catalog";

/*
 * Which staff member an action may touch. These are not permissions: no
 * grant switches them off. The Director and staff who manage permissions
 * are still held to them:
 *   - nobody changes the Director's role, permissions, active state or
 *     manager, edits the Director here, or removes them;
 *   - nobody changes their own role, permissions, active state or manager,
 *     or removes themself; that would be granting yourself access;
 *   - only the Director acts on someone who holds a Director-only key, so
 *     two people handed one can't undo each other or the Director's choice.
 */

export type StaffAction = "edit" | "role" | "permissions" | "active" | "manager" | "remove";

export interface StaffMember {
  id: string;
  role: Role;
  /** Director-only keys this person holds through a one-person grant. */
  directorPermissions: readonly Permission[];
}

/** Refusal codes; the web app turns each into a sentence in the viewer's language. */
export type StaffRefusal =
  | `director.${StaffAction}`
  | `self.${Exclude<StaffAction, "edit">}`
  | "holds_director_permission"
  | "director_only_permission"
  | "own_role";

export function staffActionRefusal(
  actor: StaffMember,
  target: StaffMember,
  action: StaffAction,
): StaffRefusal | null {
  if (target.role === DIRECTOR_ROLE) return `director.${action}`;
  if (action !== "edit" && target.id === actor.id) return `self.${action}`;
  if (actor.role !== DIRECTOR_ROLE && target.directorPermissions.length > 0) {
    return "holds_director_permission";
  }
  return null;
}

/**
 * Why the actor may not save these permission changes, or null. Only the
 * Director hands out a Director-only key, and nobody but the Director changes
 * the row of their own role: that is changing their own permissions by
 * another door. roleBeingChanged is null for a one-person change.
 */
export function permissionChangeRefusal(
  actor: StaffMember,
  changes: readonly Permission[],
  roleBeingChanged: StaffRole | null,
): StaffRefusal | null {
  if (changes.some((key) => !isAssignable(key))) return "director_only_permission";
  if (actor.role === DIRECTOR_ROLE) return null;
  if (changes.some(isDirectorOnly)) return "director_only_permission";
  if (roleBeingChanged !== null && roleBeingChanged === actor.role) return "own_role";
  return null;
}
