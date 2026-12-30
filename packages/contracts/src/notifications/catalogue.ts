import { z } from "zod";
import type { NotificationCategory } from "./categories";

/** What a notification points at; the web turns it into a page address. */
export const NOTIFICATION_TARGETS = [
  "form",
  "team_form",
  "meeting",
  "post",
  "phase",
  "project",
  "files",
  "contract",
  "lead",
  "client",
  "sign_up",
  "announcement",
  "report",
] as const;
export type NotificationTarget = (typeof NOTIFICATION_TARGETS)[number];

const text = z.string().max(300);
const titled = z.object({ title: text });
const byActor = titled.extend({ actor: text });
/** `edited` is set on notices already sent when their announcement changes. */
const announcement = titled.extend({ edited: z.literal(1).optional() });
const meeting = z.object({
  topic: text,
  actor: text,
  /** Both left out for a client's request that has no time yet. */
  startsAt: z.iso.datetime({ offset: true }).optional(),
  timeZone: z.string().max(64).optional(),
  /** What the other side wrote with it, such as why they cancelled. */
  note: text.optional(),
});
const project = z.object({ project: text });
const phase = project.extend({ phase: text, projectId: z.uuid() });
const phaseByActor = phase.extend({ actor: text });

interface Kind {
  category: NotificationCategory;
  target: NotificationTarget;
  params: z.ZodObject;
}

const kind = <P extends z.ZodObject>(
  category: NotificationCategory,
  target: NotificationTarget,
  params: P,
) => ({ category, target, params }) satisfies Kind;

const meetingKind = () => kind("calendar", "meeting", meeting);

/**
 * Every kind of notification, with its category, what it points at and the
 * values its sentence needs. The words themselves live in the web's locales.
 */
export const NOTIFICATION_KINDS = {
  "forms.needs_review": kind("forms", "form", byActor),
  "forms.team": kind("forms", "team_form", titled),
  "forms.released": kind("forms", "form", titled),
  "forms.changed": kind("forms", "form", titled),
  "forms.approved": kind("forms", "form", byActor),
  "forms.returned": kind("forms", "form", byActor),
  "forms.answered": kind("forms", "form", byActor),

  "meetings.booked": meetingKind(),
  "meetings.proposed": meetingKind(),
  "meetings.moved": meetingKind(),
  "meetings.handed_over": meetingKind(),
  /** The client hears who leads it now; the new host, that it is theirs. */
  "meetings.new_host": meetingKind(),
  "meetings.host_assigned": meetingKind(),
  "meetings.confirmed": meetingKind(),
  "meetings.declined": meetingKind(),
  "meetings.cancelled": meetingKind(),
  "meetings.requested": meetingKind(),
  "meetings.request_changed": meetingKind(),
  "meetings.withdrawn": meetingKind(),
  "meetings.picked": meetingKind(),

  "content.awaiting_approval": kind("content", "post", titled),
  "content.published": kind("content", "post", titled),
  "content.approved": kind("content", "post", byActor),
  "content.changes_requested": kind("content", "post", byActor),
  "content.assigned": kind("content", "post", byActor),

  "projects.phase_published": kind("projects", "phase", phase),
  "projects.phase_awaiting_approval": kind("projects", "phase", phase),
  "projects.phase_approved": kind("projects", "phase", phaseByActor),
  "projects.phase_changes_requested": kind("projects", "phase", phaseByActor),
  "projects.added_to_team": kind("projects", "project", project),
  "projects.phase_assigned": kind("projects", "phase", phaseByActor),
  "projects.manager_assigned": kind("projects", "project", project.extend({ actor: text })),

  "files.shared": kind("files", "files", z.object({ count: z.number().int().positive() })),

  /** Both sides hear it: whoever is asked to sign. */
  "contracts.to_sign": kind("files", "contract", titled),
  "contracts.signed": kind("files", "contract", byActor),
  "contracts.changes_requested": kind("files", "contract", byActor),
  "contracts.ending": kind("files", "contract", titled.extend({ endsOn: z.iso.date() })),

  "leads.new": kind("leads", "lead", z.object({ inquiry: text, name: text, inquiryId: z.uuid() })),

  "clients.manager_assigned": kind("clients", "client", z.object({ client: text })),
  "clients.team_added": kind("clients", "client", z.object({ client: text, actor: text })),
  "clients.sign_up_waiting": kind("clients", "sign_up", z.object({ name: text, company: text })),

  "announcements.sent": kind("announcements", "announcement", announcement),

  "reports.requested": kind("reports", "report", byActor),
  "reports.plan_changed": kind("reports", "report", byActor),
  "reports.withdrawn": kind("reports", "report", byActor),
  "reports.due_today": kind("reports", "report", titled),
  "reports.sent": kind("reports", "report", byActor),
  "reports.returned": kind("reports", "report", byActor),
  "reports.reviewed": kind("reports", "report", byActor),
} as const;

export type NotificationType = keyof typeof NOTIFICATION_KINDS;
export const NOTIFICATION_TYPES = Object.keys(NOTIFICATION_KINDS) as [
  NotificationType,
  ...NotificationType[],
];
export type NotificationParams<T extends NotificationType> = z.infer<
  (typeof NOTIFICATION_KINDS)[T]["params"]
>;
