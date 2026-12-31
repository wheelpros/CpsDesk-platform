/*
 * The schema. Policies apply to every role (with FORCE, the owner too), so
 * seeds and migrations obey them as well. Rules every agency-owned table follows (checked by
 * test/rls.test.ts, so a new table can't skip them):
 *   - agency_id uuid NOT NULL, a foreign key to agencies, and an index
 *   - row-level security on and forced, with the tenantIsolation policy
 *   - UNIQUE (agency_id, id), so child tables can reference (agency_id, id)
 *     and a row can never point at another agency's row
 */
export { agencyMoment, agencyToday, currentAgency } from "./core/tenancy";
export * from "./core/agencies";
export { LOCALES, type DbLocale } from "./core/locales";
export * from "./core/departments";
export * from "./core/people";
export * from "./core/sessions";
export * from "./core/known-devices";
export * from "./core/two-step";
export * from "./connected-apps/clients";
export * from "./connected-apps/grants";
export * from "./connected-apps/activity";
export * from "./connected-apps/confirmations";
export * from "./connected-apps/policies";
export * from "./clients/clients";
export * from "./core/permissions";
export * from "./core/audit";
export * from "./core/sign-in";
export * from "./core/media";
export * from "./core/login-slides";
export * from "./help-center/help-questions";
export * from "./core/push";
export * from "./projects/projects";
export * from "./projects/phases";
export * from "./projects/phase-approval-rounds";
export * from "./projects/phase-assignments";
export * from "./projects/project-files";
export * from "./meetings/meetings";
export * from "./meetings/availability";
export * from "./meetings/booking-requests";
export * from "./library/library";
export * from "./library/library-shares";
export * from "./contracts/contract-text";
export * from "./contracts/contracts";
export * from "./contracts/contract-records";
export * from "./contracts/contract-templates";
export * from "./forms/forms";
export * from "./team-forms/team-forms";
export * from "./forms/form-questions";
export * from "./forms/form-answers";
export * from "./forms/form-drafts";
export * from "./content/posts";
export * from "./content/content-files";
export * from "./content/approval-rounds";
export * from "./messages/messages";
export * from "./messages/message-settings";
export * from "./notifications/notifications";
export * from "./notifications/notification-preferences";
export * from "./notifications/announcement-recipients";
export * from "./notifications/announcements";

export * from "./inquiries/inquiries";
export * from "./inquiries/inquiry-questions";
export * from "./inquiries/inquiry-leads";
export * from "./inquiries/inquiry-lead-details";
export * from "./reports/reports";
export * from "./reports/report-activities";
export * from "./reports/report-reviews";
export * from "./reports/report-files";
export * from "./reports/report-templates";
export * from "./demo/demo-links";
export * from "./demo/demo-copies";
export * from "./sales/demo-requests";
export * from "./platform/agency-names";
