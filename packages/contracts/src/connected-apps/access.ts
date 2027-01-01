import { z } from "zod";

/** Always granted: who the person is and which agency they are in. */
export const IDENTITY_SCOPE = "whoami";

/** What a person can approve on top of their identity: an area, and whether it is only viewed. */
export const CORE_SCOPES = [
  "work:read",
  "clients:read",
  "projects:read",
  "meetings:read",
  "notifications:read",
  "announcements:read",
] as const;
export const STAFF_SCOPES = [
  "client_notes:read",
  "content:read",
  "forms:read",
  "inquiries:read",
  "reports:read",
  "messages:read",
  "tracking:read",
  "settings:read",
  "permissions:read",
  "summaries:read",
] as const;
export const WRITE_SCOPES = [
  "notifications:write",
  "messages:write",
  "client_notes:write",
  "projects:write",
  "content:write",
  "forms:write",
  "inquiries:write",
  "reports:write",
] as const;
export const SHARED_SCOPES = [
  "chat_sending:write",
  "announcements:write",
  "meetings:write",
  "publishing:write",
  "phases:write",
  "form_review:write",
  "inquiry_updates:write",
  "report_submission:write",
  "report_reviews:write",
  "profile:write",
  "website:write",
] as const;
export const ADMIN_SCOPES = ["staff:write", "permissions:write", "phase_deletion:write"] as const;
export const READ_SCOPES = [...CORE_SCOPES, ...STAFF_SCOPES] as const;
export const IMAGE_SCOPES = [
  "content_images:write",
  "branding:write",
  "profile_photo:write",
] as const;
export const TEAM_FORM_SCOPES = [
  "team_forms:read",
  "team_forms:write",
  "team_form_answers:write",
] as const;
export const FORM_DELETION_SCOPES = ["form_deletion:write"] as const;
/** What the portal's pages can do beyond the areas above, released together. */
export const PAGE_SCOPES = [
  "team_work:read",
  "sign_ups:read",
  "clients:write",
  "project_details:write",
  "work_notes:write",
  "assigned_inputs:write",
  "content_management:write",
  "form_withdrawal:write",
  "leads:write",
  "files:read",
  "files:write",
  "contracts:read",
  "contracts:write",
  "availability:write",
  "chat_management:write",
  "notification_settings:write",
  "report_requests:write",
  "staff:read",
  "company:write",
  "help_center:read",
  "help_center:write",
] as const;
export const CLIENT_SCOPES = [
  "my_overview:read",
  "my_calendar:read",
  "my_meetings:read",
  "my_forms:read",
  "my_content:read",
  "my_projects:read",
  "my_team:read",
  "my_messages:read",
  "my_notifications:read",
  "my_announcements:read",
  "my_responses:write",
  "my_bookings:read",
  "my_meetings:write",
  "my_forms:write",
  "my_sending:write",
  "my_messages:write",
  "my_notifications:write",
  "my_team:write",
] as const;
/** What a client's pages can do beyond the areas above, released with PAGE_SCOPES. */
export const CLIENT_PAGE_SCOPES = [
  "my_files:read",
  "my_contracts:read",
  "my_help_center:read",
  "my_approvals:write",
  "my_meeting_changes:write",
  "my_company:write",
] as const;
export const CLIENT_ACCESS = [...CLIENT_SCOPES, ...CLIENT_PAGE_SCOPES] as const;
export type ClientScope = (typeof CLIENT_ACCESS)[number];
export const isClientScope = (scope: string): scope is ClientScope =>
  CLIENT_ACCESS.some((area) => area === scope);
export const STAFF_ACCESS = [
  ...READ_SCOPES,
  ...WRITE_SCOPES,
  ...SHARED_SCOPES,
  ...ADMIN_SCOPES,
  ...IMAGE_SCOPES,
  ...TEAM_FORM_SCOPES,
  ...FORM_DELETION_SCOPES,
  ...PAGE_SCOPES,
] as const;
export const ACCESS_SCOPES = [...STAFF_ACCESS, ...CLIENT_ACCESS] as const;
export const accessScope = z.enum(ACCESS_SCOPES);
export type AccessScope = z.infer<typeof accessScope>;

export const accessScopes = z
  .array(accessScope)
  .refine((scopes) => new Set(scopes).size === scopes.length, "Repeated access");

export const capabilities = z.tuple([z.literal(IDENTITY_SCOPE)]).rest(accessScope);
export type Capabilities = z.infer<typeof capabilities>;
