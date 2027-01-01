import type { DemoCounter } from "@cpsdesk/contracts";

/**
 * Everything a visitor's copy allows, as "METHOD /api/route". Whatever isn't
 * here or in refused-actions.ts is refused too, and a test fails until someone
 * has decided which of the two it belongs in.
 */

/** Work without a session, and after the demo has ended: what its pages need to say so. */
export const OPEN: readonly string[] = [
  "GET /api/agency",
  "GET /api/agency/logo",
  "GET /api/agency/slides",
  "GET /api/agency/slides/:id/image",
  "GET /api/auth/me",
  "POST /api/auth/sign-out",
  "POST /api/demo/entry/enter",
  // Answer 404 on any address but the main demo's.
  "POST /api/demo/entry/look",
  "POST /api/demo/entry/open",
];

/** For the visitor, as often as they like: changes to what is there already, and trying a public form. */
export const UNCOUNTED: readonly string[] = [
  "PUT /api/activity-reports/:id",
  "PUT /api/activity-reports/:id/activities/:activityId",
  "PUT /api/activity-reports/:id/end-of-day",
  "PUT /api/activity-reports/:id/plan",
  "POST /api/activity-reports/:id/reopen",
  "POST /api/activity-reports/:id/review",
  "PUT /api/activity-reports/:id/reviewers",
  "POST /api/activity-reports/:id/send",
  "PUT /api/activity-reports/templates/:id",

  "PATCH /api/announcements/sent/:id",

  "PATCH /api/clients/:id",
  "PUT /api/clients/:id/note",
  "POST /api/clients/:id/staff",
  "DELETE /api/clients/:id/staff/:userId",
  "POST /api/clients/sign-ups/:id/reject",

  "PATCH /api/content/:id",
  "POST /api/content/:id/approval",
  "DELETE /api/content/:id/approval",
  "POST /api/content/:id/approval/answer",
  "PUT /api/content/:id/my-estimate",
  "PUT /api/content/:id/my-note",
  "PUT /api/content/:id/my-part",
  "PUT /api/content/:id/my-status",

  "PUT /api/contracts/:id",
  "PUT /api/contracts/:id/details",
  "POST /api/contracts/:id/send",
  "POST /api/contracts/:id/sign",
  "POST /api/contracts/:id/take-back",
  "PUT /api/contracts/templates/:templateId",
  "POST /api/me/contracts/:id/changes",
  "POST /api/me/contracts/:id/sign",

  "POST /api/demo/accounts/switch",

  "PUT /api/forms/:id",
  "POST /api/forms/:id/approve",
  "POST /api/forms/:id/return",
  "POST /api/forms/:id/withdraw",
  "PUT /api/me/forms/:id/draft",
  "POST /api/me/forms/:id/submit",
  "PUT /api/team-forms/:id/state",
  "POST /api/team-forms/:id/submit",

  "GET /api/public/inquiries/:slug",
  "PUT /api/inquiries/:id",
  "POST /api/inquiries/:id/read",
  "POST /api/inquiries/:id/status",
  "POST /api/inquiries/leads/:leadId/status",

  "POST /api/library/shared/:id/seen",

  "PUT /api/meetings/:id",
  "POST /api/meetings/:id/answer",
  "POST /api/meetings/:id/time",
  "PUT /api/meetings/availability",
  "PUT /api/my-meetings/:id",
  "POST /api/my-meetings/:id/answer",
  "POST /api/booking/open-times",
  "POST /api/booking/pick",
  "POST /api/booking/view",

  // Opens the one chat two people have.
  "POST /api/messages/chats",
  "POST /api/messages/chats/:chatId/marks",
  "PATCH /api/messages/chats/:chatId/messages/:messageId",
  "PUT /api/messages/chats/:chatId/mute",
  "POST /api/messages/chats/:chatId/typing",

  "POST /api/notifications/:id/read",
  "POST /api/notifications/:id/unread",
  "POST /api/notifications/read-all",

  // Once, from the visitor's browser, so their copy's days turn over with theirs.
  "POST /api/settings/time-zone/detected",

  "PATCH /api/projects/:id",
  "PATCH /api/projects/:projectId/phases/:phaseId",
  "POST /api/projects/:projectId/phases/:phaseId/approval",
  "DELETE /api/projects/:projectId/phases/:phaseId/approval",
  "POST /api/projects/:projectId/phases/:phaseId/approval/answer",
  "PUT /api/projects/:projectId/phases/:phaseId/my-estimate",
  "PUT /api/projects/:projectId/phases/:phaseId/my-note",
  "PUT /api/projects/:projectId/phases/:phaseId/my-part",
  "PUT /api/projects/:projectId/phases/:phaseId/my-status",
];

/** New items, a few for each page. */
export const ADDS: Record<DemoCounter, readonly string[]> = {
  activities: ["POST /api/activity-reports/:id/activities"],
  announcements: ["POST /api/announcements"],
  clients: [
    "POST /api/clients",
    "POST /api/clients/sign-ups/:id/approve",
    "POST /api/inquiries/leads/:leadId/client",
  ],
  content: ["POST /api/content"],
  contracts: [
    "POST /api/contracts",
    "POST /api/contracts/:id/copy",
    "POST /api/contracts/:id/renew",
    "POST /api/contracts/templates",
  ],
  forms: ["POST /api/forms", "POST /api/team-forms"],
  inquiries: [
    "POST /api/inquiries",
    "POST /api/inquiries/:id/duplicate",
    "POST /api/public/inquiries/:slug/leads",
  ],
  meetings: ["POST /api/meetings", "POST /api/meetings/booking-requests", "POST /api/my-meetings"],
  messages: ["POST /api/messages/chats/:chatId/messages"],
  notes: ["POST /api/inquiries/leads/:leadId/notes"],
  phases: ["POST /api/projects/:projectId/phases"],
  projects: ["POST /api/projects"],
  reports: [
    "POST /api/activity-reports",
    "POST /api/activity-reports/requests",
    "POST /api/activity-reports/templates",
  ],
};

/** What takes something away, a file or picture on it and a called-off meeting included. */
export const DELETES: Record<DemoCounter, readonly string[]> = {
  activities: ["DELETE /api/activity-reports/:id/activities/:activityId"],
  announcements: ["DELETE /api/announcements/sent/:id", "DELETE /api/announcements/sent/:id/image"],
  clients: ["DELETE /api/clients/:id"],
  content: ["DELETE /api/content/:id", "DELETE /api/content/:id/files/:fileId"],
  contracts: ["DELETE /api/contracts/:id", "DELETE /api/contracts/templates/:templateId"],
  forms: ["DELETE /api/forms/:id", "DELETE /api/team-forms/:id"],
  inquiries: ["DELETE /api/inquiries/:id", "DELETE /api/inquiries/leads/:leadId"],
  meetings: [
    "POST /api/meetings/:id/cancel",
    "POST /api/meetings/booking-requests/:id/cancel",
    "POST /api/my-meetings/:id/cancel",
    "POST /api/my-meetings/:id/withdraw",
  ],
  messages: ["DELETE /api/messages/chats/:chatId/messages/:messageId"],
  notes: [],
  phases: [
    "DELETE /api/projects/:projectId/phases/:phaseId",
    "DELETE /api/projects/:projectId/phases/:phaseId/cover",
    "DELETE /api/projects/:projectId/phases/:phaseId/files/:fileId",
  ],
  projects: ["DELETE /api/projects/:id", "DELETE /api/projects/:projectId/image"],
  reports: [
    "DELETE /api/activity-reports/:id",
    "DELETE /api/activity-reports/:id/files/:fileId",
    "DELETE /api/activity-reports/templates/:id",
  ],
};
