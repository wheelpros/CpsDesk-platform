import { isClientScope, type AccessScope } from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { rules } from "./staff-rules";

export const roleMarkers = [
  "role.director",
  "role.admin",
  "role.super_admin",
  "role.account_manager",
] as const;
/** The approved areas, each with the widening permissions the person held when they approved. */
export type AccessCeiling = Partial<
  Record<AccessScope, readonly (Permission | (typeof roleMarkers)[number])[]>
>;

/** Areas where the Director reaches more than their permissions say. */
const directorAreas = [
  "messages:read",
  "messages:write",
  "reports:read",
  "chat_sending:write",
  "report_reviews:write",
  "report_requests:write",
  "team_forms:read",
  "team_forms:write",
  "form_deletion:write",
  "announcements:read",
  "announcements:write",
] as const satisfies readonly AccessScope[];
export type DirectorArea = (typeof directorAreas)[number];

// Changing roles can change which colleagues or role rows a delegate may edit.
const roleBoundAreas: ReadonlySet<AccessScope> = new Set([
  "staff:write",
  "permissions:write",
  "team_work:read",
  "clients:write",
  // The Director reaches every client chat, whoever its account manager is.
  "chat_management:write",
  // The Director answers for every request and is the one who reopens a report.
  "report_requests:write",
  // The Director may stop anyone sharing a file with a client.
  "files:write",
]);
const roleBound = (scope: AccessScope) => roleBoundAreas.has(scope);

/** The areas open right now, each with the permissions it may use. */
export type LiveAccess = ReadonlyMap<AccessScope, ReadonlySet<Permission>>;

export interface AccessLimits {
  /** What the Director allows the app. */
  allowed: readonly AccessScope[];
  approved: AccessCeiling;
  clientAccountId?: string;
}

function eligible(scope: AccessScope, held: ReadonlySet<Permission>) {
  if (isClientScope(scope)) return false;
  const { required } = rules[scope];
  if (required && !held.has(required)) return false;
  switch (scope) {
    case "client_notes:read":
    case "client_notes:write":
      return held.has("clients.details");
    case "inquiries:write":
    case "inquiry_updates:write":
      return held.has("inquiries.read");
    case "publishing:write":
      return held.has("content.publish");
    case "form_review:write":
      return held.has("forms.review");
    case "form_deletion:write":
      return held.has("pages.forms") || held.has("team_forms.send");
    case "report_requests:write":
      return held.has("reports.create") || held.has("reports.self");
    case "report_reviews:write":
      return held.has("reports.review") || held.has("reports.create");
    case "team_work:read":
      return held.has("pages.dashboard");
    case "sign_ups:read":
      return held.has("clients.approve") || held.has("clients.view_all");
    case "content_management:write":
      return held.has("content.publish") || held.has("content.ask_approval");
    case "contracts:write":
      return held.has("pages.files");
    case "work_notes:write":
    case "assigned_inputs:write":
      return held.has("pages.projects") || held.has("pages.content");
    default:
      return true;
  }
}

/** What the person could approve: asked for, allowed by the Director and open to them. */
export function offeredAccess(
  requested: readonly AccessScope[],
  allowed: readonly AccessScope[],
  held: ReadonlySet<Permission>,
) {
  return requested.filter((scope) => allowed.includes(scope) && eligible(scope, held));
}

export function captureCeiling(
  chosen: readonly AccessScope[],
  held: ReadonlySet<Permission>,
  role: string | null = null,
): AccessCeiling {
  return Object.fromEntries(
    chosen
      .filter((s) => !isClientScope(s))
      .map((scope) => [
        scope,
        [
          ...rules[scope].optional.filter((key) => held.has(key)),
          ...(roleBound(scope) ? roleMarkers.filter((key) => key === "role." + role) : []),
          ...(role === "director" && directorAreas.some((area) => area === scope)
            ? ["role.director"]
            : []),
        ],
      ]),
  );
}

/** Losing a permission narrows a connection at once. Gaining one never widens it. */
export function liveAccess(
  { allowed, approved }: AccessLimits,
  held: ReadonlySet<Permission>,
  role: string | null = null,
): LiveAccess {
  const live = new Map<AccessScope, ReadonlySet<Permission>>();
  for (const scope of allowed) {
    if (isClientScope(scope)) continue;
    const ceiling = approved[scope];
    const { required, optional } = rules[scope];
    if (!ceiling || (required && !held.has(required))) continue;
    if (roleBound(scope) && !ceiling.some((key) => key === "role." + role)) continue;
    const widening = optional.filter((key) => ceiling.includes(key) && held.has(key));
    const effective = new Set(required ? [required, ...widening] : widening);
    if (eligible(scope, effective)) live.set(scope, effective);
  }
  return live;
}
