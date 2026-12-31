import { iso, type Sentences } from "./sentence";

export const de: Sentences = {
  "forms.needs_review": (p) => `${iso(p.actor)} hat ${iso(p.title)} zur Prüfung gesendet`,
  "forms.team": (p) => `Ein neues Formular wartet auf Sie: ${iso(p.title)}`,
  "forms.released": (p) => `Ein neues Formular wartet auf Sie: ${iso(p.title)}`,
  "forms.changed": (p) => `${iso(p.title)} wurde aktualisiert`,
  "forms.approved": (p) => `${iso(p.actor)} hat ${iso(p.title)} freigegeben`,
  "forms.returned": (p) => `${iso(p.actor)} hat ${iso(p.title)} mit Änderungen zurückgegeben`,
  "forms.answered": (p) => `${iso(p.actor)} hat ${iso(p.title)} beantwortet`,
  "meetings.booked": (p, w) => `${iso(p.actor)} hat ${iso(p.topic)} für ${w} gebucht`,
  "meetings.proposed": (p, w) => `${iso(p.actor)} hat ${iso(p.topic)} für ${w} vorgeschlagen`,
  "meetings.moved": (p, w) => `${iso(p.actor)} hat ${iso(p.topic)} auf ${w} verschoben`,
  "meetings.handed_over": (p, w) =>
    `${iso(p.actor)} hat ${iso(p.topic)} am ${w} an jemand anderen aus Ihrem Team übergeben`,
  "meetings.new_host": (p, w) => `${iso(p.actor)} übernimmt ${iso(p.topic)} am ${w}`,
  "meetings.host_assigned": (p, w) =>
    `${iso(p.actor)} hat Ihnen ${iso(p.topic)} am ${w} übertragen`,
  "meetings.confirmed": (p, w) => `${iso(p.actor)} hat ${iso(p.topic)} am ${w} bestätigt`,
  "meetings.declined": (p, w) => `${iso(p.actor)} hat ${iso(p.topic)}${w && ` am ${w}`} abgelehnt`,
  "meetings.cancelled": (p, w) => `${iso(p.actor)} hat ${iso(p.topic)} am ${w} abgesagt`,
  "meetings.requested": (p, w) =>
    `${iso(p.actor)} hat einen Termin angefragt: ${iso(p.topic)}${w && `, ${w}`}`,
  "meetings.request_changed": (p) => `${iso(p.actor)} hat die Anfrage geändert: ${iso(p.topic)}`,
  "meetings.withdrawn": (p) => `${iso(p.actor)} hat die Anfrage zurückgezogen: ${iso(p.topic)}`,
  "meetings.picked": (p, w) => `${iso(p.actor)} hat eine Zeit gebucht: ${w}`,
  "content.awaiting_approval": (p) => `${iso(p.title)} wartet auf Ihre Freigabe`,
  "content.published": (p) => `${iso(p.title)} ist bereit zur Ansicht`,
  "content.approved": (p) => `${iso(p.actor)} hat ${iso(p.title)} freigegeben`,
  "content.changes_requested": (p) => `${iso(p.actor)} hat Änderungen an ${iso(p.title)} angefragt`,
  "content.assigned": (p) => `${iso(p.actor)} hat Sie dem Beitrag ${iso(p.title)} zugeteilt`,
  "projects.phase_published": (p) => `${iso(p.phase)} von ${iso(p.project)} ist bereit zur Ansicht`,
  "projects.phase_awaiting_approval": (p) =>
    `${iso(p.phase)} von ${iso(p.project)} wartet auf Ihre Freigabe`,
  "projects.phase_approved": (p) =>
    `${iso(p.actor)} hat ${iso(p.phase)} von ${iso(p.project)} freigegeben`,
  "projects.phase_changes_requested": (p) =>
    `${iso(p.actor)} hat Änderungen an ${iso(p.phase)} von ${iso(p.project)} angefragt`,
  "projects.added_to_team": (p) => `Sie wurden dem Team von ${iso(p.project)} hinzugefügt`,
  "projects.phase_assigned": (p) =>
    `${iso(p.actor)} hat Sie der Phase ${iso(p.phase)} von ${iso(p.project)} zugeteilt`,
  "projects.manager_assigned": (p) =>
    `${iso(p.actor)} hat Ihnen die Leitung von ${iso(p.project)} übertragen`,
  "files.shared": (p) =>
    p.count === 1 ? "Eine neue Datei wartet auf Sie" : `${p.count} neue Dateien warten auf Sie`,
  "contracts.to_sign": (p) => `${iso(p.title)} wartet auf Ihre Unterschrift`,
  "contracts.signed": (p) => `${iso(p.actor)} hat ${iso(p.title)} unterschrieben`,
  "contracts.changes_requested": (p) =>
    `${iso(p.actor)} hat um Änderungen an ${iso(p.title)} gebeten`,
  "contracts.ending": (p, w) => `${iso(p.title)} endet am ${w}`,
  "leads.new": (p) => `Neuer Lead aus ${iso(p.inquiry)}: ${iso(p.name)}`,
  "clients.manager_assigned": (p) => `Sie betreuen jetzt das Konto von ${iso(p.client)}`,
  "clients.team_added": (p) => `${iso(p.actor)} hat Sie dem Team von ${iso(p.client)} hinzugefügt`,
  "clients.sign_up_waiting": (p) => `${iso(p.name)} von ${iso(p.company)} möchte beitreten`,
  "announcements.sent": (p) => `Mitteilung: ${iso(p.title)}`,
  "reports.requested": (p) =>
    `${iso(p.actor)} hat einen Bericht von Ihnen angefordert: ${iso(p.title)}`,
  "reports.plan_changed": (p) =>
    `${iso(p.actor)} hat den Plan Ihres Berichts ${iso(p.title)} geändert`,
  "reports.withdrawn": (p) => `${iso(p.actor)} hat den Bericht ${iso(p.title)} zurückgezogen`,
  "reports.due_today": (p) => `${iso(p.title)} ist heute fällig und noch nicht gesendet`,
  "reports.sent": (p) => `${iso(p.actor)} hat Ihnen ${iso(p.title)} zur Prüfung gesendet`,
  "reports.returned": (p) =>
    `${iso(p.actor)} hat Ihren Bericht ${iso(p.title)} mit Änderungen zurückgeschickt`,
  "reports.reviewed": (p) => `${iso(p.actor)} hat Ihren Bericht ${iso(p.title)} geprüft`,
};
