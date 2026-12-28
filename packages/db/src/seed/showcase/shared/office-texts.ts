import type { DemoText } from "../../demo-text-type";

/** The company's announcements, to its clients and to its team. */
export const announcements = {
  portalTitle: {
    ar: "بوابة العملاء الجديدة",
    en: "Our new client portal",
    fr: "Notre nouveau portail client",
    de: "Unser neues Kundenportal",
    es: "Nuestro nuevo portal de clientes",
    it: "Il nostro nuovo portale clienti",
  },
  portalBody: {
    ar: "تابعوا مشاريعكم واعتمدوا المحتوى وتواصلوا مع فريقكم من مكان واحد.",
    en: "Follow your projects, approve content and talk to your team in one place.",
    fr: "Suivez vos projets, validez les contenus et échangez avec votre équipe au même endroit.",
    de: "Verfolgen Sie Ihre Projekte, geben Sie Inhalte frei und sprechen Sie mit Ihrem Team an einem Ort.",
    es: "Sigue tus proyectos, aprueba contenidos y habla con tu equipo en un solo lugar.",
    it: "Segui i tuoi progetti, approva i contenuti e parla con il tuo team in un unico posto.",
  },
  holidayTitle: {
    ar: "إجازة اليوم الوطني",
    en: "National Day holiday",
    fr: "Congé de la fête nationale",
    de: "Feiertag zum Nationalfeiertag",
    es: "Festivo del Día Nacional",
    it: "Festa nazionale",
  },
  holidayBody: {
    ar: "المكتب مغلق يوم الإجازة، وسنرد على الرسائل في اليوم التالي.",
    en: "The office is closed on the holiday; we'll answer messages the next day.",
    fr: "Le bureau est fermé ce jour-là ; nous répondrons aux messages le lendemain.",
    de: "Das Büro ist am Feiertag geschlossen; Nachrichten beantworten wir am Folgetag.",
    es: "La oficina cierra ese día; responderemos a los mensajes al día siguiente.",
    it: "L’ufficio è chiuso quel giorno; risponderemo ai messaggi il giorno dopo.",
  },
} satisfies Record<string, DemoText>;

/** What is said when work goes to a client and comes back. */
export const approvals = {
  ask: {
    ar: "هذه الصور المقترحة للمنشور، نرجو الاعتماد.",
    en: "Here are the proposed images for the post. Please approve.",
    fr: "Voici les visuels proposés pour la publication. Merci de valider.",
    de: "Hier sind die vorgeschlagenen Bilder für den Beitrag. Bitte freigeben.",
    es: "Estas son las imágenes propuestas para la publicación. Por favor, apruébalas.",
    it: "Ecco le immagini proposte per il post. Vi chiediamo di approvarle.",
  },
  approved: {
    ar: "ممتاز، تم الاعتماد.",
    en: "Looks great, approved.",
    fr: "Parfait, c’est validé.",
    de: "Sieht super aus, freigegeben.",
    es: "Perfecto, aprobado.",
    it: "Perfetto, approvato.",
  },
} satisfies Record<string, DemoText>;

/** What the second person on a phase does. */
export const workNotes = {
  review: {
    ar: "مراجعة مع العميل",
    en: "Reviews with the client",
    fr: "Fait la revue avec le client",
    de: "Stimmt sich mit dem Kunden ab",
    es: "Revisa con el cliente",
    it: "Fa la revisione con il cliente",
  },
  approval: {
    ar: "الاعتماد النهائي",
    en: "Gives the final sign-off",
    fr: "Donne la validation finale",
    de: "Erteilt die finale Freigabe",
    es: "Da la aprobación final",
    it: "Dà l’approvazione finale",
  },
} satisfies Record<string, DemoText>;

/** The first meeting with a new client. */
export const meetingTexts = {
  firstCall: {
    ar: "مكالمة تعارف",
    en: "Introductory call",
    fr: "Appel de présentation",
    de: "Kennenlerngespräch",
    es: "Llamada de presentación",
    it: "Chiamata conoscitiva",
  },
} satisfies Record<string, DemoText>;
