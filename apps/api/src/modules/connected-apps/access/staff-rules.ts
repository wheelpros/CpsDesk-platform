import type { AccessScope, ClientScope } from "@cpsdesk/contracts";
import type { Permission } from "@cpsdesk/permissions";
import { staffReads } from "../../../core/permissions/staff-reads";

interface AccessRule {
  /** Without it the area stays closed, whatever was approved. */
  required: Permission | null;
  /** Permissions that widen what the area returns. Approval freezes the ones held then. */
  optional: readonly Permission[];
}

/** A note and an input belong to whoever is on the phase or the post, so either page will do. */
const ownWork: AccessRule = {
  required: null,
  optional: [
    "pages.projects",
    "projects.view_all",
    "projects.be_manager",
    "tasks.see_drafts",
    "pages.content",
    "content.view_all",
  ],
};

/** What each area needs from the person's own permissions. */
export const rules: Record<Exclude<AccessScope, ClientScope>, AccessRule> = {
  // Any colleague can receive a form. What they sent or were sent bounds the rest.
  "team_forms:read": { required: null, optional: ["team_forms.responses"] },
  "team_forms:write": { required: "team_forms.send", optional: [] },
  "team_form_answers:write": { required: null, optional: [] },
  // Client forms need the Forms page, team forms only the right to send them.
  "form_deletion:write": {
    required: null,
    optional: ["pages.forms", "forms.review", "team_forms.send"],
  },
  "team_work:read": {
    required: "team.overview",
    optional: [
      "pages.dashboard",
      "projects.view_all",
      "projects.be_manager",
      "tasks.see_drafts",
      "pages.content",
      "content.view_all",
      "clients.view_all",
      "inquiries.read",
      "inquiries.write",
      "pages.daily_reports",
      "reports.create",
      "reports.review",
      "reports.view_all",
    ],
  },
  // Who decides on sign-ups sees them, and so does anyone who sees every client.
  "sign_ups:read": {
    required: "clients.details",
    optional: ["clients.approve", "clients.view_all"],
  },
  "clients:write": {
    required: "clients.details",
    optional: ["clients.edit", "clients.approve", "clients.view_all"],
  },
  "project_details:write": {
    required: "pages.projects",
    optional: [
      "projects.create",
      "projects.manage_any",
      "projects.be_manager",
      "projects.view_all",
      "clients.view_all",
    ],
  },
  "content_management:write": {
    required: "pages.content",
    optional: ["content.publish", "content.ask_approval", "content.view_all", "clients.view_all"],
  },
  "form_withdrawal:write": {
    required: "pages.forms",
    optional: ["forms.review", "clients.view_all"],
  },
  "leads:write": {
    required: "inquiries.read",
    optional: ["inquiries.write", "clients.approve"],
  },
  "files:read": { required: "pages.files", optional: ["clients.view_all"] },
  "files:write": {
    required: "pages.files",
    optional: ["clients.details", "clients.view_all"],
  },
  "contracts:read": {
    required: "pages.files",
    optional: ["contracts.create", "clients.view_all"],
  },
  "contracts:write": {
    required: "contracts.create",
    optional: ["pages.files", "clients.view_all"],
  },
  "availability:write": { required: "calendar.use", optional: [] },
  "chat_management:write": { required: "pages.messages", optional: [] },
  "notification_settings:write": { required: "pages.notifications", optional: [] },
  "report_requests:write": {
    required: "pages.daily_reports",
    optional: ["reports.create", "reports.self", "reports.review", "reports.view_all"],
  },
  "staff:read": { required: "staff.manage", optional: [] },
  "company:write": { required: "settings.manage", optional: [] },
  "help_center:read": { required: "help.manage", optional: [] },
  "help_center:write": { required: "help.manage", optional: [] },
  "work_notes:write": ownWork,
  "assigned_inputs:write": ownWork,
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
