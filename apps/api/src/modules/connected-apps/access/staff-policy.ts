import type { AccessScope } from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { staffReads } from "../../../core/permissions/staff-reads";

interface AccessRule {
  /** Without it the area stays closed, whatever was approved. */
  required: Permission;
  /** Permissions that widen what the area returns. Approval freezes the ones held then. */
  optional: readonly Permission[];
}

const rules: Record<AccessScope, AccessRule> = {
  "work:read": {
    required: staffReads.myWork,
    optional: ["projects.view_all", "projects.be_manager", "tasks.see_drafts"],
  },
  "clients:read": { required: staffReads.clients, optional: ["clients.view_all"] },
  "projects:read": {
    required: staffReads.projects,
    optional: ["projects.view_all", "projects.be_manager"],
  },
  "meetings:read": { required: staffReads.meetings, optional: ["clients.view_all"] },
  "announcements:read": { required: staffReads.notifications, optional: [] },
  "notifications:read": { required: staffReads.notifications, optional: [] },
};

/** The approved areas, each with the widening permissions the person held when they approved. */
export type AccessCeiling = Partial<Record<AccessScope, readonly Permission[]>>;

/** The areas open right now, each with the permissions it may use. */
export type LiveAccess = ReadonlyMap<AccessScope, ReadonlySet<Permission>>;

export interface AccessLimits {
  /** What the Director allows the app. */
  allowed: readonly AccessScope[];
  approved: AccessCeiling;
}

/** What the person could approve: asked for, allowed by the Director and open to them. */
export function offeredAccess(
  requested: readonly AccessScope[],
  allowed: readonly AccessScope[],
  held: ReadonlySet<Permission>,
) {
  return requested.filter((scope) => allowed.includes(scope) && held.has(rules[scope].required));
}

export function captureCeiling(
  chosen: readonly AccessScope[],
  held: ReadonlySet<Permission>,
): AccessCeiling {
  return Object.fromEntries(
    chosen.map((scope) => [scope, rules[scope].optional.filter((key) => held.has(key))]),
  );
}

/** Losing a permission narrows a connection at once. Gaining one never widens it. */
export function liveAccess(
  { allowed, approved }: AccessLimits,
  held: ReadonlySet<Permission>,
): LiveAccess {
  const live = new Map<AccessScope, ReadonlySet<Permission>>();
  for (const scope of allowed) {
    const ceiling = approved[scope];
    const { required, optional } = rules[scope];
    if (!ceiling || !held.has(required)) continue;
    const widening = optional.filter((key) => ceiling.includes(key) && held.has(key));
    live.set(scope, new Set([required, ...widening]));
  }
  return live;
}
