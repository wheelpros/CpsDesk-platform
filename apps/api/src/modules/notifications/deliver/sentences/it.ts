import { iso, type Sentences } from "./sentence";

export const it: Sentences = {
  "forms.needs_review": (p) => `${iso(p.actor)} ha inviato ${iso(p.title)} per la revisione`,
  "forms.team": (p) => `Un nuovo modulo ti aspetta: ${iso(p.title)}`,
  "forms.released": (p) => `Un nuovo modulo ti aspetta: ${iso(p.title)}`,
  "forms.changed": (p) => `${iso(p.title)} è stato aggiornato`,
  "forms.approved": (p) => `${iso(p.actor)} ha approvato ${iso(p.title)}`,
  "forms.returned": (p) => `${iso(p.actor)} ha restituito ${iso(p.title)} con modifiche`,
  "forms.answered": (p) => `${iso(p.actor)} ha risposto a ${iso(p.title)}`,
  "meetings.booked": (p, w) => `${iso(p.actor)} ha prenotato ${iso(p.topic)} per ${w}`,
  "meetings.proposed": (p, w) => `${iso(p.actor)} ha proposto ${iso(p.topic)} per ${w}`,
  "meetings.moved": (p, w) => `${iso(p.actor)} ha spostato ${iso(p.topic)} a ${w}`,
  "meetings.handed_over": (p, w) =>
    `${iso(p.actor)} ha passato ${iso(p.topic)} del ${w} a un'altra persona del tuo team`,
  "meetings.new_host": (p, w) => `${iso(p.actor)} condurrà ora ${iso(p.topic)} il ${w}`,
  "meetings.host_assigned": (p, w) =>
    `${iso(p.actor)} ti ha chiesto di condurre ${iso(p.topic)} il ${w}`,
  "meetings.confirmed": (p, w) => `${iso(p.actor)} ha confermato ${iso(p.topic)} il ${w}`,
  "meetings.declined": (p, w) => `${iso(p.actor)} ha rifiutato ${iso(p.topic)}${w && ` il ${w}`}`,
  "meetings.cancelled": (p, w) => `${iso(p.actor)} ha annullato ${iso(p.topic)} il ${w}`,
  "meetings.requested": (p, w) =>
    `${iso(p.actor)} ha chiesto una riunione: ${iso(p.topic)}${w && `, ${w}`}`,
  "meetings.request_changed": (p) => `${iso(p.actor)} ha modificato la richiesta: ${iso(p.topic)}`,
  "meetings.withdrawn": (p) => `${iso(p.actor)} ha ritirato la richiesta: ${iso(p.topic)}`,
  "meetings.picked": (p, w) => `${iso(p.actor)} ha prenotato un orario: ${w}`,
  "content.awaiting_approval": (p) => `${iso(p.title)} attende la tua approvazione`,
  "content.published": (p) => `${iso(p.title)} è pronto da vedere`,
  "content.approved": (p) => `${iso(p.actor)} ha approvato ${iso(p.title)}`,
  "content.changes_requested": (p) => `${iso(p.actor)} ha chiesto modifiche a ${iso(p.title)}`,
  "content.assigned": (p) => `${iso(p.actor)} ti ha aggiunto al post ${iso(p.title)}`,
  "projects.phase_published": (p) => `${iso(p.phase)} di ${iso(p.project)} è pronta da vedere`,
  "projects.phase_awaiting_approval": (p) =>
    `${iso(p.phase)} di ${iso(p.project)} attende la tua approvazione`,
  "projects.phase_approved": (p) =>
    `${iso(p.actor)} ha approvato ${iso(p.phase)} di ${iso(p.project)}`,
  "projects.phase_changes_requested": (p) =>
    `${iso(p.actor)} ha chiesto modifiche a ${iso(p.phase)} di ${iso(p.project)}`,
  "projects.added_to_team": (p) => `Sei stato aggiunto al team di ${iso(p.project)}`,
  "projects.phase_assigned": (p) =>
    `${iso(p.actor)} ti ha aggiunto alla fase ${iso(p.phase)} di ${iso(p.project)}`,
  "projects.manager_assigned": (p) =>
    `${iso(p.actor)} ti ha affidato la gestione di ${iso(p.project)}`,
  "files.shared": (p) =>
    p.count === 1 ? "Un nuovo file ti aspetta" : `${p.count} nuovi file ti aspettano`,
  "contracts.to_sign": (p) => `${iso(p.title)} attende la tua firma`,
  "contracts.signed": (p) => `${iso(p.actor)} ha firmato ${iso(p.title)}`,
  "contracts.changes_requested": (p) =>
    `${iso(p.actor)} ha chiesto delle modifiche a ${iso(p.title)}`,
  "contracts.ending": (p, w) => `${iso(p.title)} termina il ${w}`,
  "leads.new": (p) => `Nuovo contatto da ${iso(p.inquiry)}: ${iso(p.name)}`,
  "clients.manager_assigned": (p) => `Ora sei l'account manager di ${iso(p.client)}`,
  "clients.team_added": (p) => `${iso(p.actor)} ti ha aggiunto al team di ${iso(p.client)}`,
  "clients.sign_up_waiting": (p) => `${iso(p.name)} di ${iso(p.company)} ha chiesto di unirsi`,
  "announcements.sent": (p) => `Annuncio: ${iso(p.title)}`,
  "reports.requested": (p) => `${iso(p.actor)} ti ha chiesto un report: ${iso(p.title)}`,
  "reports.plan_changed": (p) =>
    `${iso(p.actor)} ha modificato il piano del tuo report ${iso(p.title)}`,
  "reports.withdrawn": (p) => `${iso(p.actor)} ha ritirato il report ${iso(p.title)}`,
  "reports.due_today": (p) => `${iso(p.title)} scade oggi e non è ancora stato inviato`,
  "reports.sent": (p) => `${iso(p.actor)} ti ha inviato ${iso(p.title)} da revisionare`,
  "reports.returned": (p) =>
    `${iso(p.actor)} ha rimandato il tuo report ${iso(p.title)} con modifiche`,
  "reports.reviewed": (p) => `${iso(p.actor)} ha revisionato il tuo report ${iso(p.title)}`,
};
