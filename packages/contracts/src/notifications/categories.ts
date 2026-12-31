/** Groups of notifications: the page filters by them, and preferences are set per category. */
export const NOTIFICATION_CATEGORIES = [
  "forms",
  "calendar",
  "content",
  "projects",
  "files",
  "leads",
  "clients",
  "announcements",
  "reports",
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

/** The categories each side of the portal can receive. */
export const CATEGORIES_FOR: Record<"staff" | "client", readonly NotificationCategory[]> = {
  staff: [
    "forms",
    "calendar",
    "content",
    "projects",
    "files",
    "leads",
    "clients",
    "announcements",
    "reports",
  ],
  client: ["forms", "calendar", "content", "projects", "files", "announcements"],
};

/** Categories the portal emails about; the rest are in the portal and by push only. */
export const EMAIL_CATEGORIES: readonly NotificationCategory[] = [
  "forms",
  "calendar",
  "files",
  "leads",
  "announcements",
];

export interface Channels {
  email: boolean;
  push: boolean;
}

/**
 * What a person gets beyond the portal until they choose. Email stays on
 * where the portal already sent one before notifications existed; push is on
 * for what usually needs an answer soon.
 */
export const DEFAULT_CHANNELS: Record<NotificationCategory, Channels> = {
  forms: { email: true, push: true },
  calendar: { email: true, push: true },
  content: { email: false, push: false },
  projects: { email: false, push: false },
  files: { email: true, push: false },
  leads: { email: true, push: true },
  clients: { email: false, push: false },
  announcements: { email: true, push: false },
  reports: { email: false, push: false },
};

/** A new notification plays a sound until the person turns it off. */
export const DEFAULT_SOUND = true;
