import { iso, type Sentences } from "./sentence";

export const fr: Sentences = {
  "forms.needs_review": (p) => `${iso(p.actor)} a envoyé ${iso(p.title)} pour relecture`,
  "forms.team": (p) => `Un nouveau formulaire vous attend : ${iso(p.title)}`,
  "forms.released": (p) => `Un nouveau formulaire vous attend : ${iso(p.title)}`,
  "forms.changed": (p) => `${iso(p.title)} a été mis à jour`,
  "forms.approved": (p) => `${iso(p.actor)} a approuvé ${iso(p.title)}`,
  "forms.returned": (p) => `${iso(p.actor)} a renvoyé ${iso(p.title)} avec des modifications`,
  "forms.answered": (p) => `${iso(p.actor)} a répondu à ${iso(p.title)}`,
  "meetings.booked": (p, w) => `${iso(p.actor)} a réservé ${iso(p.topic)} pour le ${w}`,
  "meetings.proposed": (p, w) => `${iso(p.actor)} a proposé ${iso(p.topic)} pour le ${w}`,
  "meetings.moved": (p, w) => `${iso(p.actor)} a déplacé ${iso(p.topic)} au ${w}`,
  "meetings.handed_over": (p, w) =>
    `${iso(p.actor)} a confié ${iso(p.topic)} du ${w} à une autre personne de votre équipe`,
  "meetings.new_host": (p, w) => `${iso(p.actor)} mènera désormais ${iso(p.topic)} le ${w}`,
  "meetings.host_assigned": (p, w) =>
    `${iso(p.actor)} vous a demandé de mener ${iso(p.topic)} le ${w}`,
  "meetings.confirmed": (p, w) => `${iso(p.actor)} a confirmé ${iso(p.topic)} le ${w}`,
  "meetings.declined": (p, w) => `${iso(p.actor)} a refusé ${iso(p.topic)}${w && ` le ${w}`}`,
  "meetings.cancelled": (p, w) => `${iso(p.actor)} a annulé ${iso(p.topic)} le ${w}`,
  "meetings.requested": (p, w) =>
    `${iso(p.actor)} a demandé une réunion : ${iso(p.topic)}${w && `, ${w}`}`,
  "meetings.request_changed": (p) => `${iso(p.actor)} a modifié sa demande : ${iso(p.topic)}`,
  "meetings.withdrawn": (p) => `${iso(p.actor)} a retiré sa demande : ${iso(p.topic)}`,
  "meetings.picked": (p, w) => `${iso(p.actor)} a réservé un créneau : ${w}`,
  "content.awaiting_approval": (p) => `${iso(p.title)} attend votre approbation`,
  "content.published": (p) => `${iso(p.title)} est prête à être consultée`,
  "content.approved": (p) => `${iso(p.actor)} a approuvé ${iso(p.title)}`,
  "content.changes_requested": (p) =>
    `${iso(p.actor)} a demandé des modifications sur ${iso(p.title)}`,
  "content.assigned": (p) => `${iso(p.actor)} vous a ajouté à la publication ${iso(p.title)}`,
  "projects.phase_published": (p) =>
    `${iso(p.phase)} de ${iso(p.project)} est prête à être consultée`,
  "projects.phase_awaiting_approval": (p) =>
    `${iso(p.phase)} de ${iso(p.project)} attend votre approbation`,
  "projects.phase_approved": (p) =>
    `${iso(p.actor)} a approuvé ${iso(p.phase)} de ${iso(p.project)}`,
  "projects.phase_changes_requested": (p) =>
    `${iso(p.actor)} a demandé des modifications sur ${iso(p.phase)} de ${iso(p.project)}`,
  "projects.added_to_team": (p) => `Vous avez été ajouté à l'équipe de ${iso(p.project)}`,
  "projects.phase_assigned": (p) =>
    `${iso(p.actor)} vous a ajouté à la phase ${iso(p.phase)} de ${iso(p.project)}`,
  "projects.manager_assigned": (p) =>
    `${iso(p.actor)} vous a confié la gestion de ${iso(p.project)}`,
  "files.shared": (p) =>
    p.count === 1
      ? "Un nouveau fichier vous attend"
      : `${p.count} nouveaux fichiers vous attendent`,
  "contracts.to_sign": (p) => `${iso(p.title)} attend votre signature`,
  "contracts.signed": (p) => `${iso(p.actor)} a signé ${iso(p.title)}`,
  "contracts.changes_requested": (p) =>
    `${iso(p.actor)} a demandé des modifications de ${iso(p.title)}`,
  "contracts.ending": (p, w) => `${iso(p.title)} prend fin le ${w}`,
  "leads.new": (p) => `Nouveau prospect via ${iso(p.inquiry)} : ${iso(p.name)}`,
  "clients.manager_assigned": (p) =>
    `Vous êtes désormais le gestionnaire du compte ${iso(p.client)}`,
  "clients.team_added": (p) => `${iso(p.actor)} vous a ajouté à l'équipe de ${iso(p.client)}`,
  "clients.sign_up_waiting": (p) =>
    `${iso(p.name)} de ${iso(p.company)} a demandé à rejoindre le portail`,
  "announcements.sent": (p) => `Annonce : ${iso(p.title)}`,
  "reports.requested": (p) => `${iso(p.actor)} vous a demandé un rapport : ${iso(p.title)}`,
  "reports.plan_changed": (p) =>
    `${iso(p.actor)} a modifié le plan de votre rapport ${iso(p.title)}`,
  "reports.withdrawn": (p) => `${iso(p.actor)} a retiré le rapport ${iso(p.title)}`,
  "reports.due_today": (p) => `${iso(p.title)} est attendu aujourd’hui et n’est pas encore envoyé`,
  "reports.sent": (p) => `${iso(p.actor)} vous a envoyé ${iso(p.title)} à relire`,
  "reports.returned": (p) =>
    `${iso(p.actor)} a renvoyé votre rapport ${iso(p.title)} avec des modifications`,
  "reports.reviewed": (p) => `${iso(p.actor)} a relu votre rapport ${iso(p.title)}`,
};
