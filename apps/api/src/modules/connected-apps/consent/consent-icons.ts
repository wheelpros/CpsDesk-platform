import type { AccessScope } from "@cpsdesk/contracts";

const paths = {
  grid: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
  people:
    "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 3.5a4 4 0 0 1 0 7M18 14.5a6 6 0 0 1 4 5.5v1",
  folder: "M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  flag: "M5 21V4h13l-3 4.5 3 4.5H5",
  calendar:
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4",
  bell: "M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0",
  megaphone: "M4 10v4h4l9 5V5l-9 5zM20 10v4",
  note: "M5 3h10l4 4v14H5zM9 11h6M9 15h6",
  pen: "M4 20l1-5L16 4l4 4L9 19zM14 6l4 4",
  form: "M5 3h14v18H5zM8 8l1 1 2-2M13 8h3M8 14l1 1 2-2M13 14h3",
  inbox: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5",
  chart: "M4 20h16M7 16v-5M12 16V6M17 16v-8",
  chat: "M21 12a8 8 0 0 1-8 8H4l2-3.5A8 8 0 1 1 21 12z",
  pulse: "M3 12h4l3-8 4 16 3-8h4",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
  globe:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5a1.5 1.5 0 1 0 0-.01",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17h.01",
  person: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1",
  send: "M21 3L3 10l7 3 3 7zM10 13l4-4",
};
type Icon = keyof typeof paths;

/** Keyed by the area's name without its access level or the client prefix. */
const iconOf: Record<string, Icon> = {
  work: "grid",
  overview: "grid",
  clients: "people",
  team: "people",
  staff: "people",
  projects: "folder",
  phases: "folder",
  meetings: "calendar",
  calendar: "calendar",
  bookings: "calendar",
  responses: "calendar",
  notifications: "bell",
  announcements: "megaphone",
  client_notes: "note",
  content: "pen",
  publishing: "send",
  forms: "form",
  form_review: "form",
  team_forms: "form",
  team_form_answers: "form",
  inquiries: "inbox",
  inquiry_updates: "inbox",
  reports: "chart",
  report_submission: "chart",
  report_reviews: "chart",
  summaries: "chart",
  messages: "chat",
  chat_sending: "chat",
  sending: "chat",
  tracking: "pulse",
  settings: "gear",
  website: "globe",
  permissions: "shield",
  phase_deletion: "trash",
  form_deletion: "trash",
  content_images: "image",
  branding: "image",
  profile_photo: "image",
  team_work: "people",
  sign_ups: "people",
  project_details: "folder",
  work_notes: "note",
  assigned_inputs: "pen",
  content_management: "calendar",
  form_withdrawal: "form",
  leads: "inbox",
  files: "folder",
  contracts: "note",
  availability: "calendar",
  chat_management: "chat",
  notification_settings: "bell",
  report_requests: "chart",
  company: "gear",
  help_center: "help",
  approvals: "form",
  meeting_changes: "calendar",
  profile: "person",
};

export const areaIconName = (scope: AccessScope): Icon | undefined =>
  scope === "projects:write" ? "flag" : iconOf[scope.split(":")[0]!.replace(/^my_/, "")];

export function areaIcon(scope: AccessScope) {
  const name = areaIconName(scope);
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name ?? "grid"]}"/></svg>`;
}

export const linkIcon = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
export const chevron = `<svg class="chevron" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>`;
