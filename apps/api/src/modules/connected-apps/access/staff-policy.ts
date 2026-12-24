import { isClientScope, type ClientScope, type AccessScope } from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { staffReads } from "../../../core/permissions/staff-reads";

interface AccessRule {
  /** Without it the area stays closed, whatever was approved. */
  required: Permission | null;
  /** Permissions that widen what the area returns. Approval freezes the ones held then. */
  optional: readonly Permission[];
}

const rules: Record<Exclude<AccessScope, ClientScope>, AccessRule> = {
  // Any colleague can receive a form. What they sent or were sent bounds the rest.
  "team_forms:read": { required: null, optional: ["team_forms.responses"] },
  "team_forms:write": { required: "team_forms.send", optional: [] },
  "team_form_answers:write": { required: null, optional: [] },
  // Client forms need the Forms page, team forms only the right to send them.
  "form_deletion:write": {
    required: null,
    optional: ["pages.forms", "forms.review", "team_forms.send"],
  },
  "staff:write": { required: "staff.manage", optional: [] },
  "permissions:write": { required: "permissions.manage", optional: [] },
  "phase_deletion:write": {
    required: "pages.projects",
    optional: ["projects.view_all", "projects.be_manager", "tasks.see_drafts", "tasks.edit_any"],
  },
  "branding:write": { required: "settings.manage", optional: [] },
  // Changing one's own photo requires an active staff session, just like Profile.
  "profile_photo:write": { required: null, optional: [] },
  "content_images:write": { required: "pages.content", optional: [] },
  "chat_sending:write": { required: "pages.messages", optional: [] },
  "announcements:write": { required: "announcements.send", optional: [] },
  "meetings:write": { required: "calendar.use", optional: ["clients.view_all"] },
  "publishing:write": {
    required: "pages.content",
    optional: ["content.publish", "content.view_all", "clients.view_all"],
  },
  "phases:write": {
    required: "pages.projects",
    optional: [
      "projects.view_all",
      "projects.be_manager",
      "tasks.see_drafts",
      "tasks.write",
      "tasks.edit_any",
      "tasks.ask_approval",
    ],
  },
  "form_review:write": { required: "pages.forms", optional: ["forms.review", "clients.view_all"] },
  "inquiry_updates:write": { required: "inquiries.write", optional: ["inquiries.read"] },
  "report_submission:write": { required: "pages.daily_reports", optional: ["reports.self"] },
  "report_reviews:write": {
    required: "pages.daily_reports",
    optional: ["reports.create", "reports.review", "reports.view_all"],
  },
  // Every signed-in staff member can edit their own contact details.
  "profile:write": { required: null, optional: [] },
  "website:write": { required: "settings.manage", optional: [] },
  "client_notes:write": {
    required: "clients.edit",
    optional: ["clients.details", "clients.view_all"],
  },
  "messages:write": { required: "pages.messages", optional: [] },
  "notifications:write": { required: "pages.notifications", optional: [] },
  "projects:write": {
    required: "pages.projects",
    optional: ["projects.view_all", "projects.be_manager", "tasks.see_drafts"],
  },
  "content:write": {
    required: "pages.content",
    optional: [
      "content.create",
      "content.edit",
      "content.publish",
      "content.view_all",
      "clients.view_all",
    ],
  },
  "forms:write": { required: "pages.forms", optional: ["forms.review", "clients.view_all"] },
  "reports:write": { required: "pages.daily_reports", optional: ["reports.self"] },
  "inquiries:write": { required: "inquiries.write", optional: ["inquiries.read"] },
  "client_notes:read": {
    required: "clients.edit",
    optional: ["clients.details", "clients.view_all"],
  },
  "content:read": { required: "pages.content", optional: ["content.view_all"] },
  "forms:read": {
    required: "pages.forms",
    optional: ["forms.review", "forms.responses", "clients.view_all"],
  },
  "inquiries:read": { required: "inquiries.read", optional: [] },
  "reports:read": {
    required: "pages.daily_reports",
    optional: ["reports.create", "reports.review", "reports.view_all", "reports.self"],
  },
  "messages:read": { required: "pages.messages", optional: [] },
  "tracking:read": { required: "events.view", optional: [] },
  "settings:read": { required: "settings.manage", optional: [] },
  "permissions:read": { required: "permissions.manage", optional: [] },
  "summaries:read": {
    required: "pages.projects",
    optional: ["projects.view_all", "projects.be_manager"],
  },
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
  "announcements:read": {
    required: staffReads.notifications,
    optional: ["announcements.send"],
  },
  "notifications:read": { required: staffReads.notifications, optional: [] },
};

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
  "team_forms:read",
  "team_forms:write",
  "form_deletion:write",
  "announcements:read",
  "announcements:write",
] as const satisfies readonly AccessScope[];
export type DirectorArea = (typeof directorAreas)[number];

// Changing roles can change which colleagues or role rows a delegate may edit.
function roleBound(scope: AccessScope) {
  return scope === "staff:write" || scope === "permissions:write";
}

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
    case "report_reviews:write":
      return held.has("reports.review") || held.has("reports.create");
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
