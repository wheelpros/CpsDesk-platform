import type { DemoText } from "../../demo-text-type";

/** Private notes staff keep on clients, and the agency's announcements. */
export const noteTexts = {
  oasisNote: {
    ar: "يفضّل فيصل الاجتماعات صباح الأحد، والقرار النهائي عنده.",
    en: "Frank prefers Sunday morning meetings and has the final say.",
    fr: "François préfère les réunions le dimanche matin et a le dernier mot.",
    de: "Felix bevorzugt Termine am Sonntagvormittag und entscheidet letztlich.",
    es: "Fernando prefiere las reuniones los domingos por la mañana y tiene la última palabra.",
    it: "Fabio preferisce le riunioni la domenica mattina e ha l’ultima parola.",
  },
  cedarNote: {
    ar: "الميزانية الإعلانية تُعتمد شهرياً، أرسلوا التقرير قبل يوم ٢٥.",
    en: "The ad budget is approved monthly; send the report before the 25th.",
    fr: "Le budget publicitaire est validé chaque mois ; envoyez le rapport avant le 25.",
    de: "Das Werbebudget wird monatlich freigegeben; den Bericht vor dem 25. schicken.",
    es: "El presupuesto publicitario se aprueba cada mes; enviad el informe antes del día 25.",
    it: "Il budget pubblicitario si approva ogni mese; inviate il report prima del 25.",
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
} satisfies Record<string, DemoText>;
