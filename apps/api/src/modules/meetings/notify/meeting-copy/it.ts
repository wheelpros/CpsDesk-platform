import type { MeetingCopy } from "./meeting-copy";

export const it: MeetingCopy = {
  events: {
    booked: {
      subject: (t) => `Riunione prenotata: ${t}`,
      heading: (a) => `${a} ha prenotato una riunione con te`,
    },
    proposed: {
      subject: (t) => `Puoi incontrarti? ${t}`,
      heading: (a) => `${a} propone una riunione. Conferma o rifiuta nel portale`,
    },
    moved: {
      subject: (t) => `Riunione spostata: ${t}`,
      heading: (a) => `${a} ha spostato la tua riunione`,
    },
    handed_over: {
      subject: (t) => `Riunione passata a un'altra persona: ${t}`,
      heading: (a) => `${a} incontrerà ora un'altra persona del tuo team`,
    },
    host_assigned: {
      subject: (t) => `Ora conduci una riunione: ${t}`,
      heading: (a) => `${a} ti ha chiesto di condurre questa riunione`,
    },
    new_host: {
      subject: (t) => `Un'altra persona condurrà la tua riunione: ${t}`,
      heading: (a) => `${a} condurrà ora la tua riunione`,
    },
    confirmed: {
      subject: (t) => `Riunione confermata: ${t}`,
      heading: (a) => `${a} ha confermato la riunione`,
    },
    declined: {
      subject: (t) => `Riunione rifiutata: ${t}`,
      heading: (a) => `${a} ha rifiutato la riunione`,
    },
    cancelled: {
      subject: (t) => `Riunione annullata: ${t}`,
      heading: (a) => `${a} ha annullato la riunione`,
    },
    requested: {
      subject: (t) => `Richiesta di riunione: ${t}`,
      heading: (a) => `${a} ha chiesto una riunione`,
    },
    request_changed: {
      subject: (t) => `Richiesta di riunione modificata: ${t}`,
      heading: (a) => `${a} ha modificato la sua richiesta di riunione`,
    },
    withdrawn: {
      subject: (t) => `Richiesta di riunione ritirata: ${t}`,
      heading: (a) => `${a} ha ritirato la sua richiesta di riunione`,
    },
    picked: {
      subject: (t) => `Orario scelto: ${t}`,
      heading: (a) => `${a} ha scelto un orario per la riunione`,
    },
  },
  lines: {
    when: "Quando",
    topic: "Argomento",
    message: "Messaggio",
    reason: "Motivo",
    open: "Apri la riunione",
  },
  link: {
    subject: (topic) => `Scegli un orario per la riunione: ${topic}`,
    heading: (host) => `${host} ti chiede di scegliere un orario per la riunione`,
    action: "Scegli un orario",
    footnote: (until) =>
      `Gli orari sono disponibili fino al ${until}. Se il pulsante non funziona, apri questo indirizzo:`,
  },
  minutes: (count) => `${count} minuti`,
};
