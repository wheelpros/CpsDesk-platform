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
export const ACCESS_SCOPES = [
  ...READ_SCOPES,
  ...WRITE_SCOPES,
  ...SHARED_SCOPES,
  ...ADMIN_SCOPES,
  ...IMAGE_SCOPES,
  ...TEAM_FORM_SCOPES,
] as const;
export const accessScope = z.enum(ACCESS_SCOPES);
export type AccessScope = z.infer<typeof accessScope>;

export const accessScopes = z
  .array(accessScope)
  .refine((scopes) => new Set(scopes).size === scopes.length, "Repeated access");

export const capabilities = z.tuple([z.literal(IDENTITY_SCOPE)]).rest(accessScope);
export type Capabilities = z.infer<typeof capabilities>;
