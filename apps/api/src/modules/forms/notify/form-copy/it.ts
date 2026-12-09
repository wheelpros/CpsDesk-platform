import type { FormCopy } from "./form-event";

export const it: FormCopy = {
  needs_review: {
    subject: (title) => `Modulo da rivedere: ${title}`,
    body: (title) => `«${title}» attende la tua revisione prima che il cliente lo veda.`,
    open: "Rivedi il modulo",
  },
  released: {
    subject: (title) => `Un modulo per te: ${title}`,
    body: (title) => `«${title}» è pronto da compilare.`,
    open: "Apri il modulo",
  },
  changed: {
    subject: (title) => `Un modulo è stato aggiornato: ${title}`,
    body: (title) =>
      `«${title}» è cambiato. Le risposte che avevi iniziato restano dove sono ancora valide.`,
    open: "Apri il modulo",
  },
  approved: {
    subject: (title) => `Il tuo modulo è stato approvato: ${title}`,
    body: (title) => `«${title}» è stato approvato e inviato al cliente.`,
    open: "Apri il modulo",
  },
  returned: {
    subject: (title) => `Il tuo modulo è stato restituito: ${title}`,
    body: (title) => `«${title}» è tornato con una nota. Aprilo per vedere cosa cambiare.`,
    open: "Apri il modulo",
  },
  answered: {
    subject: (title) => `Modulo compilato: ${title}`,
    body: (title) => `Il cliente ha inviato le sue risposte a «${title}».`,
    open: "Leggi le risposte",
  },
};
