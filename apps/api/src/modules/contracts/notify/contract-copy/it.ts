import type { ContractCopy } from "./contract-message";

export const it: ContractCopy = {
  to_sign: {
    subject: ({ title }) => `Un contratto da firmare: ${title}`,
    body: ({ title }) =>
      `«${title}» è pronto per la tua firma. Leggilo, poi firmalo o chiedi delle modifiche.`,
    open: "Leggi e firma",
  },
  signed: {
    subject: ({ title }) => `Contratto firmato: ${title}`,
    body: ({ title, by }) => `${by} ha firmato «${title}». Manca ancora la firma dell’altra parte.`,
    open: "Apri il contratto",
  },
  complete: {
    subject: ({ title }) => `Firmato da entrambe le parti: ${title}`,
    body: ({ title }) =>
      `«${title}» ha ora entrambe le firme. Puoi aprirlo e scaricarlo quando vuoi.`,
    open: "Apri il contratto",
  },
  changes_requested: {
    subject: ({ title }) => `Modifiche richieste: ${title}`,
    body: ({ title, by }) =>
      `${by} ha chiesto delle modifiche a «${title}». Aprilo per leggere cosa ha scritto.`,
    open: "Leggi la richiesta",
  },
  ending: {
    subject: ({ title }) => `Contratto in scadenza: ${title}`,
    body: ({ title, day }) =>
      `«${title}» termina il ${day}. Se il lavoro continua, puoi rinnovarlo dalla sua pagina.`,
    open: "Apri il contratto",
  },
};
