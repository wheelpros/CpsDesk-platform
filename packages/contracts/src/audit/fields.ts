/** The value lists a status field can hold, each with its own words in the web's locales. */
export const AUDIT_STATUS_SETS = [
  "project",
  "publish",
  "work",
  "form",
  "contract",
  "inquiry",
  "lead",
  "meeting",
  "approval",
  "role",
  "access",
] as const;
export type AuditStatusSet = (typeof AUDIT_STATUS_SETS)[number];

/** What was stored for a permission; "inherited" leaves it to the role, or to the default. */
export const PERMISSION_CHOICES = ["allowed", "denied", "inherited"] as const;
export type PermissionChoiceName = (typeof PERMISSION_CHOICES)[number];

/**
 * How Tracking shows one before/after value. People arrive as user ids and
 * leave the API as names.
 */
export type AuditFieldKind =
  | { kind: "text" }
  | { kind: "date" }
  | { kind: "datetime" }
  | { kind: "count" }
  | { kind: "minutes" }
  | { kind: "percent" }
  | { kind: "person" }
  | { kind: "people" }
  /** Each permission that changed; Tracking shows one line for each. */
  | { kind: "permissions" }
  | { kind: "status"; of: AuditStatusSet };

export const text = { kind: "text" } as const;
export const date = { kind: "date" } as const;
export const datetime = { kind: "datetime" } as const;
export const count = { kind: "count" } as const;
export const minutes = { kind: "minutes" } as const;
export const percent = { kind: "percent" } as const;
export const person = { kind: "person" } as const;
export const people = { kind: "people" } as const;
export const permissions = { kind: "permissions" } as const;
export const status = (of: AuditStatusSet) => ({ kind: "status", of }) as const;
