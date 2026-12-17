import type { AccessScope } from "@cpsdesk/contracts";

/** Where each area's name lives. Scopes hold a colon, which i18next reads as a namespace. */
export const AREA_LABEL = {
  "notifications:write": "connectedApps.areas.notifications_write",
  "messages:write": "connectedApps.areas.messages_write",
  "client_notes:write": "connectedApps.areas.client_notes_write",
  "projects:write": "connectedApps.areas.projects_write",
  "content:write": "connectedApps.areas.content_write",
  "forms:write": "connectedApps.areas.forms_write",
  "inquiries:write": "connectedApps.areas.inquiries_write",
  "reports:write": "connectedApps.areas.reports_write",
  "client_notes:read": "connectedApps.areas.client_notes",
  "content:read": "connectedApps.areas.content",
  "forms:read": "connectedApps.areas.forms",
  "inquiries:read": "connectedApps.areas.inquiries",
  "reports:read": "connectedApps.areas.reports",
  "messages:read": "connectedApps.areas.messages",
  "tracking:read": "connectedApps.areas.tracking",
  "settings:read": "connectedApps.areas.settings",
  "permissions:read": "connectedApps.areas.permissions",
  "summaries:read": "connectedApps.areas.summaries",
  "work:read": "connectedApps.areas.work",
  "clients:read": "connectedApps.areas.clients",
  "projects:read": "connectedApps.areas.projects",
  "meetings:read": "connectedApps.areas.meetings",
  "announcements:read": "connectedApps.areas.announcements",
  "notifications:read": "connectedApps.areas.notifications",
} as const satisfies Record<AccessScope, string>;
