import { iso, type Sentences } from "./sentence";

export const es: Sentences = {
  "forms.needs_review": (p) => `${iso(p.actor)} ha enviado ${iso(p.title)} para revisión`,
  "forms.team": (p) => `Tienes un formulario nuevo: ${iso(p.title)}`,
  "forms.released": (p) => `Tienes un formulario nuevo: ${iso(p.title)}`,
  "forms.changed": (p) => `Se ha actualizado ${iso(p.title)}`,
  "forms.approved": (p) => `${iso(p.actor)} ha aprobado ${iso(p.title)}`,
  "forms.returned": (p) => `${iso(p.actor)} ha devuelto ${iso(p.title)} con cambios`,
  "forms.answered": (p) => `${iso(p.actor)} ha respondido ${iso(p.title)}`,
  "meetings.booked": (p, w) => `${iso(p.actor)} ha reservado ${iso(p.topic)} para el ${w}`,
  "meetings.proposed": (p, w) => `${iso(p.actor)} ha propuesto ${iso(p.topic)} para el ${w}`,
  "meetings.moved": (p, w) => `${iso(p.actor)} ha cambiado ${iso(p.topic)} al ${w}`,
  "meetings.handed_over": (p, w) =>
    `${iso(p.actor)} ha pasado ${iso(p.topic)} del ${w} a otra persona de tu equipo`,
  "meetings.new_host": (p, w) => `${iso(p.actor)} llevará ahora ${iso(p.topic)} el ${w}`,
  "meetings.host_assigned": (p, w) =>
    `${iso(p.actor)} te ha pedido que lleves ${iso(p.topic)} el ${w}`,
  "meetings.confirmed": (p, w) => `${iso(p.actor)} ha confirmado ${iso(p.topic)} el ${w}`,
  "meetings.declined": (p, w) => `${iso(p.actor)} ha rechazado ${iso(p.topic)}${w && ` el ${w}`}`,
  "meetings.cancelled": (p, w) => `${iso(p.actor)} ha cancelado ${iso(p.topic)} el ${w}`,
  "meetings.requested": (p, w) =>
    `${iso(p.actor)} ha solicitado una reunión: ${iso(p.topic)}${w && `, ${w}`}`,
  "meetings.request_changed": (p) => `${iso(p.actor)} ha modificado su solicitud: ${iso(p.topic)}`,
  "meetings.withdrawn": (p) => `${iso(p.actor)} ha retirado su solicitud: ${iso(p.topic)}`,
  "meetings.picked": (p, w) => `${iso(p.actor)} ha reservado un horario: ${w}`,
  "content.awaiting_approval": (p) => `${iso(p.title)} espera tu aprobación`,
  "content.published": (p) => `${iso(p.title)} ya se puede ver`,
  "content.approved": (p) => `${iso(p.actor)} ha aprobado ${iso(p.title)}`,
  "content.changes_requested": (p) => `${iso(p.actor)} ha pedido cambios en ${iso(p.title)}`,
  "content.assigned": (p) => `${iso(p.actor)} te ha añadido a la publicación ${iso(p.title)}`,
  "projects.phase_published": (p) => `${iso(p.phase)} de ${iso(p.project)} ya se puede ver`,
  "projects.phase_awaiting_approval": (p) =>
    `${iso(p.phase)} de ${iso(p.project)} espera tu aprobación`,
  "projects.phase_approved": (p) =>
    `${iso(p.actor)} ha aprobado ${iso(p.phase)} de ${iso(p.project)}`,
  "projects.phase_changes_requested": (p) =>
    `${iso(p.actor)} ha pedido cambios en ${iso(p.phase)} de ${iso(p.project)}`,
  "projects.added_to_team": (p) => `Te han añadido al equipo de ${iso(p.project)}`,
  "projects.phase_assigned": (p) =>
    `${iso(p.actor)} te ha añadido a la fase ${iso(p.phase)} de ${iso(p.project)}`,
  "projects.manager_assigned": (p) => `${iso(p.actor)} te ha puesto al frente de ${iso(p.project)}`,
  "files.shared": (p) =>
    p.count === 1 ? "Tienes un archivo nuevo" : `Tienes ${p.count} archivos nuevos`,
  "contracts.to_sign": (p) => `${iso(p.title)} espera tu firma`,
  "contracts.signed": (p) => `${iso(p.actor)} ha firmado ${iso(p.title)}`,
  "contracts.changes_requested": (p) => `${iso(p.actor)} ha pedido cambios en ${iso(p.title)}`,
  "contracts.ending": (p, w) => `${iso(p.title)} termina el ${w}`,
  "leads.new": (p) => `Nuevo contacto potencial de ${iso(p.inquiry)}: ${iso(p.name)}`,
  "clients.manager_assigned": (p) => `Ahora eres el gestor de la cuenta de ${iso(p.client)}`,
  "clients.team_added": (p) => `${iso(p.actor)} te ha añadido al equipo de ${iso(p.client)}`,
  "clients.sign_up_waiting": (p) => `${iso(p.name)}, de ${iso(p.company)}, ha pedido unirse`,
  "announcements.sent": (p) => `Anuncio: ${iso(p.title)}`,
  "reports.requested": (p) => `${iso(p.actor)} te ha pedido un informe: ${iso(p.title)}`,
  "reports.plan_changed": (p) =>
    `${iso(p.actor)} ha cambiado el plan de tu informe ${iso(p.title)}`,
  "reports.withdrawn": (p) => `${iso(p.actor)} ha retirado el informe ${iso(p.title)}`,
  "reports.due_today": (p) => `${iso(p.title)} vence hoy y aún no se ha enviado`,
  "reports.sent": (p) => `${iso(p.actor)} te ha enviado ${iso(p.title)} para revisar`,
  "reports.returned": (p) => `${iso(p.actor)} ha devuelto tu informe ${iso(p.title)} con cambios`,
  "reports.reviewed": (p) => `${iso(p.actor)} ha revisado tu informe ${iso(p.title)}`,
};
