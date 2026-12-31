/*
 * The permission catalog, ported from the original portal (api/permissions.php).
 * Each key is one thing staff may do. Its default roles are who held it before
 * the agency's Director changed anything; the Director changes it per role or
 * for one person. Labels live in the web app's locale files, keyed by the same
 * name, so the catalog stays language-free.
 *
 * A permission decides which actions someone may take. Which records they see
 * within it (assigned clients, their own posts, project membership) is each
 * module's job, apart from the *.view_all keys, which lift that limit.
 */

/** Staff roles the Director can set permissions for, in the order Settings shows them. */
export const STAFF_ROLES = ["admin", "super_admin", "account_manager"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

/** The agency's owner. Holds every permission; not configurable. */
export const DIRECTOR_ROLE = "director";
export type Role = StaffRole | typeof DIRECTOR_ROLE;
export const ROLES: readonly Role[] = [DIRECTOR_ROLE, ...STAFF_ROLES];

/** One area per sidebar page in sidebar order, then the two that belong to no page. */
export const PERMISSION_AREAS = [
  "dashboard",
  "forms",
  "content",
  "projects",
  "inquiries",
  "clients",
  "files",
  "calendar",
  "messages",
  "notifications",
  "tracking",
  "reports",
  "everywhere",
  "director",
] as const;
export type PermissionArea = (typeof PERMISSION_AREAS)[number];

interface PermissionDefinition {
  area: PermissionArea;
  /** Roles that hold it until the Director says otherwise. */
  roles: readonly StaffRole[];
  /** The Director holds it alone: no role or person can be given it. */
  directorOnly?: true;
  /** Lifts a record limit, or erases or moves records: Settings asks before granting. */
  risky?: true;
}

const ALL_STAFF = STAFF_ROLES;

export const PERMISSIONS = {
  "pages.dashboard": { area: "dashboard", roles: ALL_STAFF },
  "team.overview": { area: "dashboard", roles: [] },

  "pages.forms": { area: "forms", roles: ALL_STAFF },
  "forms.review": { area: "forms", roles: ["account_manager"], risky: true },
  "forms.responses": { area: "forms", roles: [], risky: true },
  "team_forms.send": { area: "forms", roles: [] },
  "team_forms.responses": { area: "forms", roles: [], risky: true },

  "pages.content": { area: "content", roles: ALL_STAFF },
  "content.view_all": { area: "content", roles: ["account_manager"], risky: true },
  "content.create": { area: "content", roles: ["super_admin", "account_manager"] },
  "content.edit": { area: "content", roles: ["account_manager"] },
  "content.ask_approval": { area: "content", roles: ["super_admin", "account_manager"] },
  "content.publish": { area: "content", roles: ["account_manager"] },

  "pages.projects": { area: "projects", roles: ALL_STAFF },
  "projects.view_all": { area: "projects", roles: [], risky: true },
  "projects.create": { area: "projects", roles: ["super_admin", "account_manager"] },
  "projects.manage_any": { area: "projects", roles: [] },
  "projects.delete_any": { area: "projects", roles: [], risky: true },
  "projects.be_manager": { area: "projects", roles: ["account_manager"] },
  "tasks.write": { area: "projects", roles: ["super_admin", "account_manager"] },
  "tasks.edit_any": { area: "projects", roles: ["account_manager"] },
  "tasks.ask_approval": { area: "projects", roles: ["super_admin", "account_manager"] },
  "tasks.see_drafts": { area: "projects", roles: ["account_manager"] },

  "inquiries.read": { area: "inquiries", roles: ["account_manager"] },
  "inquiries.write": { area: "inquiries", roles: [] },

  "clients.details": { area: "clients", roles: ["super_admin", "account_manager"] },
  "clients.edit": { area: "clients", roles: ["account_manager"] },
  "clients.approve": { area: "clients", roles: [] },
  "clients.delete": { area: "clients", roles: [], risky: true },
  "clients.manage_accounts": { area: "clients", roles: [], risky: true },

  "pages.files": { area: "files", roles: ALL_STAFF },
  "contracts.create": { area: "files", roles: [] },
  "calendar.use": { area: "calendar", roles: ["super_admin", "account_manager"] },
  "pages.messages": { area: "messages", roles: ALL_STAFF },
  "pages.notifications": { area: "notifications", roles: ALL_STAFF },
  "announcements.send": { area: "notifications", roles: [] },
  "events.view": { area: "tracking", roles: [] },

  "pages.daily_reports": { area: "reports", roles: ALL_STAFF },
  "reports.create": { area: "reports", roles: [] },
  "reports.self": { area: "reports", roles: ["super_admin", "account_manager"] },
  "reports.review": { area: "reports", roles: ["super_admin", "account_manager"] },
  "reports.view_all": { area: "reports", roles: [], risky: true },

  "clients.view_all": { area: "everywhere", roles: [], risky: true },
  "help.manage": { area: "everywhere", roles: [] },

  "settings.manage": { area: "director", roles: [], directorOnly: true, risky: true },
  "staff.manage": { area: "director", roles: [], directorOnly: true, risky: true },
  "permissions.manage": { area: "director", roles: [], directorOnly: true, risky: true },
} as const satisfies Record<string, PermissionDefinition>;

export type Permission = keyof typeof PERMISSIONS;
export const PERMISSION_KEYS = Object.keys(PERMISSIONS) as Permission[];

/** Each page area's "Open X" key, drawn as the switch heading that area in Settings. */
export const AREA_PAGE_KEYS: Partial<Record<PermissionArea, Permission>> = {
  dashboard: "pages.dashboard",
  forms: "pages.forms",
  content: "pages.content",
  projects: "pages.projects",
  inquiries: "inquiries.read",
  clients: "clients.details",
  files: "pages.files",
  calendar: "calendar.use",
  messages: "pages.messages",
  notifications: "pages.notifications",
  tracking: "events.view",
  reports: "pages.daily_reports",
};

export function isPermission(value: unknown): value is Permission {
  return typeof value === "string" && Object.hasOwn(PERMISSIONS, value);
}

/** Whether a role or person can be given it. Grants stored before a key became the Director's are ignored. */
export function isAssignable(permission: Permission): boolean {
  return !("directorOnly" in PERMISSIONS[permission]);
}

export function isRisky(permission: Permission): boolean {
  return "risky" in PERMISSIONS[permission];
}

export function isStaffRole(value: unknown): value is StaffRole {
  return (STAFF_ROLES as readonly unknown[]).includes(value);
}
