import type { AccessScope } from "@cpsdesk/contracts";

/** Where each area's name lives. Scopes hold a colon, which i18next reads as a namespace. */
export const AREA_LABEL = {
  "work:read": "connectedApps.areas.work",
  "clients:read": "connectedApps.areas.clients",
  "projects:read": "connectedApps.areas.projects",
  "meetings:read": "connectedApps.areas.meetings",
  "announcements:read": "connectedApps.areas.announcements",
  "notifications:read": "connectedApps.areas.notifications",
} as const satisfies Record<AccessScope, string>;
