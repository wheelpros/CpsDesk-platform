import type { Permission } from "@cpsdesk/permissions";
import { staffReads } from "../../../core/permissions/staff-reads";

const clients = { required: staffReads.clients, optional: ["clients.view_all"] } as const;
const projects = {
  required: staffReads.projects,
  optional: ["projects.view_all", "projects.be_manager"],
} as const;

interface ReadRule {
  required: Permission | null;
  optional: readonly Permission[];
}

const rules = {
  whoami: { required: null, optional: [] },
  search_clients: clients,
  get_client_overview: clients,
  list_projects: projects,
  get_project: projects,
  get_my_work_summary: { required: staffReads.myWork, optional: [] },
  list_meetings: { required: staffReads.meetings, optional: ["clients.view_all"] },
  list_my_notifications: { required: staffReads.notifications, optional: [] },
} satisfies Record<string, ReadRule>;

export type StaffRead = keyof typeof rules;
export type ReadCeiling = Partial<Record<StaffRead, readonly Permission[]>>;

export interface StaffAccess {
  enabled: boolean;
  applicationId: string;
  allowed: ReadCeiling;
}

export interface StaffConsent {
  applicationId: string;
  approved: ReadCeiling;
}

// Freeze only the requested access the person could actually use at approval.
export function captureConsent(
  policy: StaffAccess,
  requested: StaffConsent,
  held: ReadonlySet<Permission>,
): StaffConsent {
  const reads = allowedReads(policy, requested, held);
  const approved: ReadCeiling = {};
  for (const [operation, permissions] of reads) {
    approved[operation] = [...permissions].filter((key) => key !== rules[operation].required);
  }
  return { applicationId: requested.applicationId, approved };
}

export function allowedReads(
  policy: StaffAccess,
  grant: StaffConsent,
  held: ReadonlySet<Permission>,
) {
  const reads = new Map<StaffRead, ReadonlySet<Permission>>();
  if (!policy.enabled || policy.applicationId !== grant.applicationId) return reads;
  for (const operation of Object.keys(rules) as StaffRead[]) {
    const allowed = policy.allowed[operation];
    const approved = grant.approved[operation];
    if (!allowed || !approved) continue;
    const { required, optional }: ReadRule = rules[operation];
    if (required && !held.has(required)) continue;
    const scope = optional.filter(
      (key) => allowed.includes(key) && approved.includes(key) && held.has(key),
    );
    if (required) scope.push(required);
    reads.set(operation, new Set(scope));
  }
  return reads;
}
