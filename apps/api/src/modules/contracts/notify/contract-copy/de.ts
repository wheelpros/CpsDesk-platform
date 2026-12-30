import type { ContractCopy } from "./contract-message";

export const de: ContractCopy = {
  to_sign: {
    subject: ({ title }) => `Ein Vertrag zum Unterschreiben: ${title}`,
    body: ({ title }) =>
      `„${title}“ wartet auf Ihre Unterschrift. Lesen Sie den Vertrag und unterschreiben Sie ihn oder bitten Sie um Änderungen.`,
    open: "Lesen und unterschreiben",
  },
  signed: {
    subject: ({ title }) => `Vertrag unterschrieben: ${title}`,
    body: ({ title, by }) =>
      `${by} hat „${title}“ unterschrieben. Die Unterschrift der anderen Seite fehlt noch.`,
    open: "Vertrag öffnen",
  },
  complete: {
    subject: ({ title }) => `Von beiden Seiten unterschrieben: ${title}`,
    body: ({ title }) =>
      `„${title}“ trägt jetzt beide Unterschriften. Sie können den Vertrag jederzeit öffnen und herunterladen.`,
    open: "Vertrag öffnen",
  },
  changes_requested: {
    subject: ({ title }) => `Änderungen gewünscht: ${title}`,
    body: ({ title, by }) =>
      `${by} hat um Änderungen an „${title}“ gebeten. Öffnen Sie den Vertrag, um die Nachricht zu lesen.`,
    open: "Nachricht lesen",
  },
  ending: {
    subject: ({ title }) => `Vertrag endet bald: ${title}`,
    body: ({ title, day }) =>
      `„${title}“ endet am ${day}. Geht die Arbeit weiter, können Sie den Vertrag auf seiner Seite verlängern.`,
    open: "Vertrag öffnen",
  },
};
