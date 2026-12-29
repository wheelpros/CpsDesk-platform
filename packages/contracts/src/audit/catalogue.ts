import type { AuditArea } from "./areas";
import { fileName, form, meeting, phase, post, project, report } from "./record-fields";
import {
  count,
  date,
  minutes,
  people,
  permissions,
  person,
  status,
  text,
  type AuditFieldKind,
} from "./fields";

export interface AuditActionKind {
  area: AuditArea;
  /** The before/after values Tracking may show. Anything else never leaves the API. */
  fields: Readonly<Record<string, AuditFieldKind>>;
}

const action = (area: AuditArea, fields: AuditActionKind["fields"] = {}) =>
  ({ area, fields }) satisfies AuditActionKind;

/**
 * Every action the audit trail records, with the area it belongs to and the
 * values Tracking shows. Sentences live in the web's locales. The API's
 * recordAudit only accepts these names, so an unlisted action fails to compile.
 */
export const AUDIT_ACTIONS = {
  "auth.signed_in": action("account"),
  "auth.signed_out": action("account"),
  "auth.sign_in_failed": action("account"),
  "auth.device_signed_out": action("account"),
  "auth.password_changed": action("account"),
  "auth.two_step_set_up": action("account"),
  "auth.two_step_reset": action("account"),
  "auth.two_step_failed": action("account"),
  "auth.recovery_code_used": action("account"),
  "auth.recovery_codes_renewed": action("account"),
  "auth.password_reset_requested": action("account"),
  "auth.password_reset": action("account"),
  "auth.invitation_sent": action("account"),
  "auth.invitation_accepted": action("account"),
  "auth.email_confirmed": action("account", { email: text }),
  "auth.sign_up_requested": action("clients", { name: text, email: text, company: text }),
  "profile.updated": action("account"),
  "profile.photo_changed": action("account"),
  "profile.photo_removed": action("account"),

  "client.invited": action("clients", { company: text, owner: text }),
  "client.sign_up_approved": action("clients", { company: text, owner: text }),
  "client.sign_up_rejected": action("clients", { name: text, email: text, company: text }),
  "client.details_updated": action("clients", {
    company: text,
    legalName: text,
    website: text,
    description: text,
    phone: text,
    whatsapp: text,
  }),
  "client.logo_changed": action("clients"),
  "client.logo_removed": action("clients"),
  "client.note_saved": action("clients"),
  "client.deleted": action("clients", { company: text, people: count }),
  // Tracking still displays events recorded before account merging was retired.
  "client.merged": action("clients"),
  "client.owner_changed": action("clients", { ownerUserId: person }),
  "client.person_removed": action("clients", { name: text, email: text }),
  "client.staff_added": action("clients", { userId: person }),
  "client.staff_removed": action("clients", { userId: person, replacedBy: person }),
  "client.teammate_invited": action("clients", { email: text }),
  "client.teammate_invite_resent": action("clients"),
  "client.teammate_invite_revoked": action("clients", { email: text }),
  "client.teammate_removed": action("clients", { email: text }),

  "project.created": action("projects", project),
  "project.updated": action("projects", project),
  "project.deleted": action("projects", { title: text, files: count }),
  "project.members_added": action("projects", { userIds: people }),
  "file.added": action("projects", fileName),
  "file.removed": action("projects", fileName),

  "phase.created": action("phases", phase),
  "phase.updated": action("phases", phase),
  "phase.deleted": action("phases", { title: text, files: count }),
  "phase.teammates_added": action("phases", { userIds: people }),
  "phase.team_status_set": action("phases"),
  "phase.own_inputs_changed": action("phases"),
  "phase.own_status_changed": action("phases", { status: status("work") }),
  "phase.own_estimate_changed": action("phases", { estimateMinutes: minutes }),
  "phase.own_note_changed": action("phases"),
  "phase.client_notified": action("phases"),
  "phase.approval_asked": action("phases"),
  "phase.approval_withdrawn": action("phases"),
  "phase.approval_answered": action("phases", { answer: status("approval") }),

  "content.created": action("content", post),
  "content.updated": action("content", post),
  "content.deleted": action("content", { title: text, files: count }),
  "content.team_changed": action("content", { added: people, removed: people }),
  "content.team_status_set": action("content"),
  "content.own_inputs_changed": action("content"),
  "content.own_status_changed": action("content", { status: status("work") }),
  "content.own_estimate_changed": action("content", { estimateMinutes: minutes }),
  "content.own_note_changed": action("content"),
  "content.file_added": action("content", fileName),
  "content.file_removed": action("content", fileName),
  "content.client_notified": action("content"),
  "content.approval_asked": action("content"),
  "content.approval_withdrawn": action("content"),
  "content.approval_answered": action("content", { answer: status("approval") }),

  "team_form.sent": action("forms"),
  "team_form.closed": action("forms"),
  "team_form.reopened": action("forms"),
  "team_form.answered": action("forms"),
  "team_form.exported": action("forms"),
  "team_form.downloaded": action("forms"),
  "team_form.deleted": action("forms", { title: text, answers: count }),
  "form.created": action("forms", form),
  "form.updated": action("forms", form),
  "form.approved": action("forms", { status: status("form") }),
  "form.returned": action("forms", { status: status("form") }),
  "form.withdrawn": action("forms", { status: status("form") }),
  "form.deleted": action("forms", { ...form, company: text }),
  "form.answered": action("forms", { answers: count, files: count }),
  "form.response_exported": action("forms"),
  "form.file_downloaded": action("forms", fileName),

  "inquiry.created": action("inquiries", { title: text, slug: text }),
  "inquiry.updated": action("inquiries", {
    title: text,
    slug: text,
    status: status("inquiry"),
  }),
  "inquiry.opened": action("inquiries", { status: status("inquiry") }),
  "inquiry.closed": action("inquiries", { status: status("inquiry") }),
  "inquiry.duplicated": action("inquiries"),
  "inquiry.deleted": action("inquiries", { title: text }),
  "inquiry.answered": action("inquiries"),
  "inquiry.leads_exported": action("inquiries"),
  "lead.status_changed": action("inquiries", { status: status("lead") }),
  "lead.made_client": action("inquiries", { status: status("lead") }),
  "lead.deleted": action("inquiries", { name: text }),

  "meeting.scheduled": action("meetings", meeting),
  "meeting.proposed": action("meetings", meeting),
  "meeting.requested": action("meetings", meeting),
  "meeting.booked": action("meetings", meeting),
  "meeting.updated": action("meetings", meeting),
  "meeting.confirmed": action("meetings", meeting),
  "meeting.declined": action("meetings", meeting),
  "meeting.withdrawn": action("meetings", meeting),
  "meeting.cancelled": action("meetings", meeting),
  "availability.saved": action("meetings"),
  "booking_request.sent": action("meetings", { topic: text, windowFrom: date, windowTo: date }),
  "booking_request.cancelled": action("meetings"),

  "library.file_uploaded": action("files", fileName),
  "library.file_changed": action("files", fileName),
  "library.file_deleted": action("files", fileName),
  "library.file_downloaded": action("files", fileName),
  "library.team_changed": action("files"),
  "library.shared_with_client": action("files"),
  "library.client_share_stopped": action("files"),
  "library.folder_created": action("files", fileName),
  "library.folder_renamed": action("files", fileName),
  "library.folder_deleted": action("files", fileName),

  "connected_app.policy_changed": action("settings", {
    staffAccess: status("access"),
    applications: text,
    disconnected: count,
  }),
  "connected_app.client_registered": action("settings"),
  "connected_app.client_suspended": action("settings", { disconnected: count }),
  "connected_app.client_revoked": action("settings", { disconnected: count }),
  "connected_app.approved": action("account"),
  "connected_app.refused": action("account"),
  "connected_app.disconnected": action("settings", { userId: person }),
  "connected_app.bulk_disconnected": action("settings", {
    userId: person,
    application: text,
    disconnected: count,
  }),

  "report.requested": action("reports", report),
  "report.plan_changed": action("reports", report),
  "report.withdrawn": action("reports", { title: text, userId: person }),
  "connected_app.message_sent": action("account"),
  "connected_app.marked_read": action("account"),
  "connected_app.change_saved": action("account"),
  "report.work_saved": action("reports"),
  "report.sent": action("reports"),
  "report.returned": action("reports"),
  "report.reviewed": action("reports"),
  "report.reopened": action("reports"),
  "report.reviewers_changed": action("reports", { added: people, removed: people }),
  "report.template_created": action("reports", { name: text }),
  "report.template_changed": action("reports", { name: text }),
  "report.template_deleted": action("reports", { name: text }),

  "announcement.sent": action("announcements", { title: text }),
  "announcement.updated": action("announcements", { title: text, eventDate: date }),
  "announcement.deleted": action("announcements", { title: text, recipients: count }),

  "agency.created": action("settings", { name: text, subdomain: text }),
  "agency.suspended": action("settings"),
  "agency.reactivated": action("settings"),
  "agency.archived": action("settings"),
  "agency.restored": action("settings"),
  "agency.renamed": action("settings", { subdomain: text }),
  "agency.time_zone_changed": action("settings", { timeZone: text }),
  "agency.time_zone_detected": action("settings", { timeZone: text }),
  "agency.details_changed": action("settings", {
    name: text,
    nameAr: text,
    legalName: text,
    websiteUrl: text,
    supportEmail: text,
    supportWhatsapp: text,
    defaultLocale: text,
  }),
  "agency.logo_changed": action("settings"),
  "agency.logo_removed": action("settings"),
  "agency.brand_color_changed": action("settings", { color: text }),
  "login_slide.added": action("settings", { title: text }),
  "login_slide.changed": action("settings", { title: text, subtitle: text }),
  "login_slide.removed": action("settings", { title: text }),
  "login_slide.reordered": action("settings"),
  "help_question.added": action("settings", { question: text }),
  "help_question.changed": action("settings", { question: text }),
  "help_question.removed": action("settings", { question: text }),
  "help_question.reordered": action("settings"),

  "demo_request.status_changed": action("inquiries"),
  "demo_request.deleted": action("inquiries"),
  "demo_link.created": action("settings", { days: count }),
  "demo_link.emailed": action("settings"),
  "demo_link.extended": action("settings", { days: count }),
  "demo_link.stopped": action("settings"),
  "demo_link.deleted": action("settings"),

  "staff.invited": action("settings", { name: text, email: text, role: status("role") }),
  "staff.invite_resent": action("settings"),
  "staff.updated": action("settings", {
    name: text,
    role: status("role"),
    department: text,
    reportsTo: person,
  }),
  "staff.deactivated": action("settings", { handedOverTo: person }),
  "staff.reactivated": action("settings"),
  "staff.invite_cancelled": action("settings", { name: text, email: text }),
  "staff.email_changed": action("settings", { email: text }),
  "staff.email_change_requested": action("settings", { email: text }),
  "staff.email_change_cancelled": action("settings"),
  // The count is all that changes made before each permission was named kept.
  "permissions.role_changed": action("settings", {
    role: status("role"),
    permissions,
    changes: count,
  }),
  "permissions.person_changed": action("settings", { permissions, changes: count }),
  "department.created": action("settings", { name: text }),
  "department.renamed": action("settings", { name: text }),
  "department.archived": action("settings"),
  "department.restored": action("settings"),
} as const satisfies Record<string, AuditActionKind>;

export type AuditAction = keyof typeof AUDIT_ACTIONS;
export const AUDIT_ACTION_KEYS = Object.keys(AUDIT_ACTIONS) as AuditAction[];

export function isAuditAction(value: string): value is AuditAction {
  return Object.hasOwn(AUDIT_ACTIONS, value);
}

/** The actions that belong to an area, for filtering by it. */
export function auditActionsIn(area: AuditArea): AuditAction[] {
  return AUDIT_ACTION_KEYS.filter((key) => AUDIT_ACTIONS[key].area === area);
}
