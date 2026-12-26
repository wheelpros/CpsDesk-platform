import type { MeetingCopy } from "./meeting-copy";

export const fr: MeetingCopy = {
  events: {
    booked: {
      subject: (t) => `Réunion réservée : ${t}`,
      heading: (a) => `${a} a réservé une réunion avec vous`,
    },
    proposed: {
      subject: (t) => `Êtes-vous disponible ? ${t}`,
      heading: (a) => `${a} vous propose une réunion. Confirmez ou refusez dans le portail`,
    },
    moved: {
      subject: (t) => `Réunion déplacée : ${t}`,
      heading: (a) => `${a} a déplacé votre réunion`,
    },
    handed_over: {
      subject: (t) => `Réunion confiée à quelqu'un d'autre : ${t}`,
      heading: (a) => `${a} rencontrera désormais une autre personne de votre équipe`,
    },
    host_assigned: {
      subject: (t) => `Vous menez désormais une réunion : ${t}`,
      heading: (a) => `${a} vous a demandé de mener cette réunion`,
    },
    new_host: {
      subject: (t) => `Votre réunion change d'interlocuteur : ${t}`,
      heading: (a) => `${a} mènera désormais votre réunion`,
    },
    confirmed: {
      subject: (t) => `Réunion confirmée : ${t}`,
      heading: (a) => `${a} a confirmé la réunion`,
    },
    declined: {
      subject: (t) => `Réunion refusée : ${t}`,
      heading: (a) => `${a} a refusé la réunion`,
    },
    cancelled: {
      subject: (t) => `Réunion annulée : ${t}`,
      heading: (a) => `${a} a annulé la réunion`,
    },
    requested: {
      subject: (t) => `Demande de réunion : ${t}`,
      heading: (a) => `${a} a demandé une réunion`,
    },
    request_changed: {
      subject: (t) => `Demande de réunion modifiée : ${t}`,
      heading: (a) => `${a} a modifié sa demande de réunion`,
    },
    withdrawn: {
      subject: (t) => `Demande de réunion retirée : ${t}`,
      heading: (a) => `${a} a retiré sa demande de réunion`,
    },
    picked: {
      subject: (t) => `Créneau choisi : ${t}`,
      heading: (a) => `${a} a choisi un créneau pour la réunion`,
    },
  },
  lines: {
    when: "Quand",
    topic: "Sujet",
    message: "Message",
    reason: "Motif",
    open: "Ouvrir la réunion",
  },
  link: {
    subject: (topic) => `Choisissez un créneau : ${topic}`,
    heading: (host) => `${host} vous invite à choisir un créneau de réunion`,
    action: "Choisir un créneau",
    footnote: (until) =>
      `Les créneaux sont ouverts jusqu'au ${until}. Si le bouton ne fonctionne pas, ouvrez cette adresse :`,
  },
  minutes: (count) => `${count} minutes`,
};
