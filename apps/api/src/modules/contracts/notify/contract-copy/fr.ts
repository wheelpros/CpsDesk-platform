import type { ContractCopy } from "./contract-message";

export const fr: ContractCopy = {
  to_sign: {
    subject: ({ title }) => `Un contrat à signer : ${title}`,
    body: ({ title }) =>
      `« ${title} » attend votre signature. Lisez-le, puis signez-le ou demandez des modifications.`,
    open: "Lire et signer",
  },
  signed: {
    subject: ({ title }) => `Contrat signé : ${title}`,
    body: ({ title, by }) =>
      `${by} a signé « ${title} ». Il manque encore la signature de l’autre partie.`,
    open: "Ouvrir le contrat",
  },
  complete: {
    subject: ({ title }) => `Signé par les deux parties : ${title}`,
    body: ({ title }) =>
      `« ${title} » porte maintenant les deux signatures. Vous pouvez l’ouvrir et le télécharger à tout moment.`,
    open: "Ouvrir le contrat",
  },
  changes_requested: {
    subject: ({ title }) => `Modifications demandées : ${title}`,
    body: ({ title, by }) =>
      `${by} a demandé des modifications de « ${title} ». Ouvrez-le pour lire sa demande.`,
    open: "Lire la demande",
  },
  ending: {
    subject: ({ title }) => `Contrat bientôt terminé : ${title}`,
    body: ({ title, day }) =>
      `« ${title} » prend fin le ${day}. Si le travail continue, vous pouvez le renouveler depuis sa page.`,
    open: "Ouvrir le contrat",
  },
};
