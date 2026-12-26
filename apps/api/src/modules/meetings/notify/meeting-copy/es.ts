import type { MeetingCopy } from "./meeting-copy";

export const es: MeetingCopy = {
  events: {
    booked: {
      subject: (t) => `Reunión reservada: ${t}`,
      heading: (a) => `${a} ha reservado una reunión contigo`,
    },
    proposed: {
      subject: (t) => `¿Puedes reunirte? ${t}`,
      heading: (a) => `${a} propone una reunión. Confírmala o recházala en el portal`,
    },
    moved: {
      subject: (t) => `Reunión cambiada: ${t}`,
      heading: (a) => `${a} ha cambiado tu reunión`,
    },
    handed_over: {
      subject: (t) => `Reunión traspasada: ${t}`,
      heading: (a) => `${a} se reunirá ahora con otra persona de tu equipo`,
    },
    host_assigned: {
      subject: (t) => `Ahora llevas una reunión: ${t}`,
      heading: (a) => `${a} te ha pedido que lleves esta reunión`,
    },
    new_host: {
      subject: (t) => `Otra persona llevará tu reunión: ${t}`,
      heading: (a) => `${a} llevará ahora tu reunión`,
    },
    confirmed: {
      subject: (t) => `Reunión confirmada: ${t}`,
      heading: (a) => `${a} ha confirmado la reunión`,
    },
    declined: {
      subject: (t) => `Reunión rechazada: ${t}`,
      heading: (a) => `${a} ha rechazado la reunión`,
    },
    cancelled: {
      subject: (t) => `Reunión cancelada: ${t}`,
      heading: (a) => `${a} ha cancelado la reunión`,
    },
    requested: {
      subject: (t) => `Solicitud de reunión: ${t}`,
      heading: (a) => `${a} ha solicitado una reunión`,
    },
    request_changed: {
      subject: (t) => `Solicitud de reunión modificada: ${t}`,
      heading: (a) => `${a} ha modificado su solicitud de reunión`,
    },
    withdrawn: {
      subject: (t) => `Solicitud de reunión retirada: ${t}`,
      heading: (a) => `${a} ha retirado su solicitud de reunión`,
    },
    picked: {
      subject: (t) => `Horario elegido: ${t}`,
      heading: (a) => `${a} ha elegido un horario para reunirse`,
    },
  },
  lines: {
    when: "Cuándo",
    topic: "Tema",
    message: "Mensaje",
    reason: "Motivo",
    open: "Abrir la reunión",
  },
  link: {
    subject: (topic) => `Elige un horario para reunirte: ${topic}`,
    heading: (host) => `${host} te pide que elijas un horario para reuniros`,
    action: "Elegir horario",
    footnote: (until) =>
      `Hay horarios disponibles hasta el ${until}. Si el botón no funciona, abre esta dirección:`,
  },
  minutes: (count) => `${count} minutos`,
};
