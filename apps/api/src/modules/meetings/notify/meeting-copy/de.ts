import type { MeetingCopy } from "./meeting-copy";

export const de: MeetingCopy = {
  events: {
    booked: {
      subject: (t) => `Termin gebucht: ${t}`,
      heading: (a) => `${a} hat einen Termin mit Ihnen gebucht`,
    },
    proposed: {
      subject: (t) => `Passt Ihnen dieser Termin? ${t}`,
      heading: (a) => `${a} schlägt einen Termin vor. Bestätigen oder absagen im Portal`,
    },
    moved: {
      subject: (t) => `Termin verschoben: ${t}`,
      heading: (a) => `${a} hat Ihren Termin verschoben`,
    },
    handed_over: {
      subject: (t) => `Termin übergeben: ${t}`,
      heading: (a) => `${a} trifft jetzt jemand anderen aus Ihrem Team`,
    },
    host_assigned: {
      subject: (t) => `Sie leiten jetzt einen Termin: ${t}`,
      heading: (a) => `${a} hat Ihnen diesen Termin übertragen`,
    },
    new_host: {
      subject: (t) => `Neue Ansprechperson für Ihren Termin: ${t}`,
      heading: (a) => `${a} übernimmt Ihren Termin`,
    },
    confirmed: {
      subject: (t) => `Termin bestätigt: ${t}`,
      heading: (a) => `${a} hat den Termin bestätigt`,
    },
    declined: {
      subject: (t) => `Termin abgelehnt: ${t}`,
      heading: (a) => `${a} hat den Termin abgelehnt`,
    },
    cancelled: {
      subject: (t) => `Termin abgesagt: ${t}`,
      heading: (a) => `${a} hat den Termin abgesagt`,
    },
    requested: {
      subject: (t) => `Terminanfrage: ${t}`,
      heading: (a) => `${a} hat einen Termin angefragt`,
    },
    request_changed: {
      subject: (t) => `Terminanfrage geändert: ${t}`,
      heading: (a) => `${a} hat die Terminanfrage geändert`,
    },
    withdrawn: {
      subject: (t) => `Terminanfrage zurückgezogen: ${t}`,
      heading: (a) => `${a} hat die Terminanfrage zurückgezogen`,
    },
    picked: {
      subject: (t) => `Zeit gewählt: ${t}`,
      heading: (a) => `${a} hat eine Zeit für den Termin gewählt`,
    },
  },
  lines: {
    when: "Wann",
    topic: "Thema",
    message: "Nachricht",
    reason: "Grund",
    open: "Termin öffnen",
  },
  link: {
    subject: (topic) => `Wählen Sie einen Termin: ${topic}`,
    heading: (host) => `${host} bittet Sie, eine Zeit für einen Termin zu wählen`,
    action: "Zeit wählen",
    footnote: (until) =>
      `Termine sind bis ${until} buchbar. Falls der Button nicht funktioniert, öffnen Sie diese Adresse:`,
  },
  minutes: (count) => `${count} Minuten`,
};
