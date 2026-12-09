import type { FormCopy } from "./form-event";

export const de: FormCopy = {
  needs_review: {
    subject: (title) => `Formular zur Prüfung: ${title}`,
    body: (title) => `„${title}“ wartet auf Ihre Prüfung, bevor der Kunde es sieht.`,
    open: "Formular prüfen",
  },
  released: {
    subject: (title) => `Ein Formular für Sie: ${title}`,
    body: (title) => `„${title}“ ist bereit zum Ausfüllen.`,
    open: "Formular öffnen",
  },
  changed: {
    subject: (title) => `Ein Formular wurde aktualisiert: ${title}`,
    body: (title) =>
      `„${title}“ wurde geändert. Bereits begonnene Antworten bleiben erhalten, wo sie passen.`,
    open: "Formular öffnen",
  },
  approved: {
    subject: (title) => `Ihr Formular wurde freigegeben: ${title}`,
    body: (title) => `„${title}“ wurde freigegeben und an den Kunden gesendet.`,
    open: "Formular öffnen",
  },
  returned: {
    subject: (title) => `Ihr Formular wurde zurückgegeben: ${title}`,
    body: (title) =>
      `„${title}“ kam mit einer Anmerkung zurück. Öffnen Sie es, um zu sehen, was sich ändern soll.`,
    open: "Formular öffnen",
  },
  answered: {
    subject: (title) => `Formular beantwortet: ${title}`,
    body: (title) => `Der Kunde hat seine Antworten zu „${title}“ gesendet.`,
    open: "Antworten lesen",
  },
};
