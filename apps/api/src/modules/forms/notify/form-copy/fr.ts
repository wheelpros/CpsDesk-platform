import type { FormCopy } from "./form-event";

export const fr: FormCopy = {
  needs_review: {
    subject: (title) => `Formulaire à relire : ${title}`,
    body: (title) => `« ${title} » attend votre relecture avant que le client le voie.`,
    open: "Relire le formulaire",
  },
  released: {
    subject: (title) => `Un formulaire pour vous : ${title}`,
    body: (title) => `« ${title} » est prêt à être rempli.`,
    open: "Ouvrir le formulaire",
  },
  changed: {
    subject: (title) => `Un formulaire a été mis à jour : ${title}`,
    body: (title) =>
      `« ${title} » a changé. Les réponses que vous aviez commencées sont conservées là où elles s'appliquent.`,
    open: "Ouvrir le formulaire",
  },
  approved: {
    subject: (title) => `Votre formulaire a été approuvé : ${title}`,
    body: (title) => `« ${title} » a été approuvé et envoyé au client.`,
    open: "Ouvrir le formulaire",
  },
  returned: {
    subject: (title) => `Votre formulaire a été renvoyé : ${title}`,
    body: (title) =>
      `« ${title} » vous a été renvoyé avec une note. Ouvrez-le pour voir ce qui doit changer.`,
    open: "Ouvrir le formulaire",
  },
  answered: {
    subject: (title) => `Formulaire rempli : ${title}`,
    body: (title) => `Le client a envoyé ses réponses à « ${title} ».`,
    open: "Lire les réponses",
  },
};
