/** The parts of the app a change belongs to; Tracking's Area filter, in its order. */
export const AUDIT_AREAS = [
  "clients",
  "projects",
  "phases",
  "content",
  "forms",
  "inquiries",
  "meetings",
  "files",
  "reports",
  "announcements",
  "account",
  "settings",
] as const;
export type AuditArea = (typeof AUDIT_AREAS)[number];
