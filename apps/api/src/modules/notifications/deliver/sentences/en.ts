import { iso, type Sentences } from "./sentence";

export const en: Sentences = {
  "forms.needs_review": (p) => `${iso(p.actor)} sent ${iso(p.title)} for review`,
  "forms.team": (p) => `A new form is waiting for you: ${iso(p.title)}`,
  "forms.released": (p) => `A new form is waiting for you: ${iso(p.title)}`,
  "forms.changed": (p) => `${iso(p.title)} was updated`,
  "forms.approved": (p) => `${iso(p.actor)} approved ${iso(p.title)}`,
  "forms.returned": (p) => `${iso(p.actor)} sent ${iso(p.title)} back with changes`,
  "forms.answered": (p) => `${iso(p.actor)} answered ${iso(p.title)}`,
  "meetings.booked": (p, w) => `${iso(p.actor)} booked ${iso(p.topic)} for ${w}`,
  "meetings.proposed": (p, w) => `${iso(p.actor)} proposed ${iso(p.topic)} for ${w}`,
  "meetings.moved": (p, w) => `${iso(p.actor)} moved ${iso(p.topic)} to ${w}`,
  "meetings.handed_over": (p, w) =>
    `${iso(p.actor)} handed ${iso(p.topic)} on ${w} to someone else on your team`,
  "meetings.confirmed": (p, w) => `${iso(p.actor)} confirmed ${iso(p.topic)} on ${w}`,
  "meetings.declined": (p, w) => `${iso(p.actor)} declined ${iso(p.topic)}${w && ` on ${w}`}`,
  "meetings.cancelled": (p, w) => `${iso(p.actor)} cancelled ${iso(p.topic)} on ${w}`,
  "meetings.requested": (p, w) =>
    `${iso(p.actor)} asked for a meeting: ${iso(p.topic)}${w && `, ${w}`}`,
  "meetings.request_changed": (p) => `${iso(p.actor)} changed their request: ${iso(p.topic)}`,
  "meetings.withdrawn": (p) => `${iso(p.actor)} withdrew their request: ${iso(p.topic)}`,
  "meetings.picked": (p, w) => `${iso(p.actor)} booked a time: ${w}`,
  "content.awaiting_approval": (p) => `${iso(p.title)} is waiting for your approval`,
  "content.published": (p) => `${iso(p.title)} is ready to view`,
  "content.approved": (p) => `${iso(p.actor)} approved ${iso(p.title)}`,
  "content.changes_requested": (p) => `${iso(p.actor)} asked for changes to ${iso(p.title)}`,
  "content.assigned": (p) => `${iso(p.actor)} added you to the post ${iso(p.title)}`,
  "projects.phase_published": (p) => `${iso(p.phase)} of ${iso(p.project)} is ready to view`,
  "projects.phase_awaiting_approval": (p) =>
    `${iso(p.phase)} of ${iso(p.project)} is waiting for your approval`,
  "projects.phase_approved": (p) => `${iso(p.actor)} approved ${iso(p.phase)} of ${iso(p.project)}`,
  "projects.phase_changes_requested": (p) =>
    `${iso(p.actor)} asked for changes to ${iso(p.phase)} of ${iso(p.project)}`,
  "projects.added_to_team": (p) => `You were added to the team of ${iso(p.project)}`,
  "projects.phase_assigned": (p) =>
    `${iso(p.actor)} added you to the phase ${iso(p.phase)} of ${iso(p.project)}`,
  "projects.manager_assigned": (p) => `${iso(p.actor)} made you the manager of ${iso(p.project)}`,
  "files.shared": (p) =>
    p.count === 1 ? "A new file is waiting for you" : `${p.count} new files are waiting for you`,
  "leads.new": (p) => `New lead from ${iso(p.inquiry)}: ${iso(p.name)}`,
  "clients.manager_assigned": (p) => `You are now the account manager for ${iso(p.client)}`,
  "clients.team_added": (p) => `${iso(p.actor)} added you to the team of ${iso(p.client)}`,
  "clients.sign_up_waiting": (p) => `${iso(p.name)} of ${iso(p.company)} asked to join`,
  "announcements.sent": (p) => `Announcement: ${iso(p.title)}`,
  "reports.requested": (p) => `${iso(p.actor)} asked you for a report: ${iso(p.title)}`,
  "reports.plan_changed": (p) => `${iso(p.actor)} changed the plan of your report ${iso(p.title)}`,
  "reports.withdrawn": (p) => `${iso(p.actor)} withdrew the report ${iso(p.title)}`,
  "reports.due_today": (p) => `${iso(p.title)} is due today and not sent yet`,
  "reports.sent": (p) => `${iso(p.actor)} sent ${iso(p.title)} for your review`,
  "reports.returned": (p) => `${iso(p.actor)} sent your report ${iso(p.title)} back with changes`,
  "reports.reviewed": (p) => `${iso(p.actor)} reviewed your report ${iso(p.title)}`,
};
