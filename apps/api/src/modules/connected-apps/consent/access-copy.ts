import type { AccessScope, Locale } from "@cpsdesk/contracts";

type Copy = { choose: string; limit: string; areas: Record<AccessScope, string> };

/** The areas in the person's words, with what the app can and can't do in each. */
export const accessCopy: Record<Locale, Copy> = {
  en: {
    choose: "Choose what it can view",
    limit: "It sees only what you can see. You can untick anything you don't want to share.",
    areas: {
      "work:read": "Dashboard and assigned phases",
      "announcements:read": "Announcement titles and messages",
      "clients:read": "Clients",
      "projects:read": "Projects and phases",
      "meetings:read": "Meetings",
      "notifications:read": "Your notifications",
    },
  },
  ar: {
    choose: "اختر ما يمكنه عرضه",
    limit: "يرى فقط ما يمكنك رؤيته. ألغِ تحديد أي شيء لا تريد مشاركته.",
    areas: {
      "work:read": "لوحة المعلومات والمراحل المسندة إليك",
      "announcements:read": "عناوين الإعلانات ونصوصها",
      "clients:read": "العملاء",
      "projects:read": "المشاريع والمراحل",
      "meetings:read": "الاجتماعات",
      "notifications:read": "إشعاراتك",
    },
  },
  fr: {
    choose: "Choisissez ce qu’elle peut consulter",
    limit: "Elle ne voit que ce que vous pouvez voir. Décochez ce que vous ne voulez pas partager.",
    areas: {
      "work:read": "Tableau de bord et phases attribuées",
      "announcements:read": "Titres et textes des annonces",
      "clients:read": "Clients",
      "projects:read": "Projets et phases",
      "meetings:read": "Réunions",
      "notifications:read": "Vos notifications",
    },
  },
  de: {
    choose: "Wählen Sie, was sie ansehen darf",
    limit:
      "Sie sieht nur, was Sie sehen können. Entfernen Sie das Häkchen bei allem, was Sie nicht teilen möchten.",
    areas: {
      "work:read": "Übersicht und zugewiesene Phasen",
      "announcements:read": "Titel und Inhalte von Ankündigungen",
      "clients:read": "Kunden",
      "projects:read": "Projekte und Phasen",
      "meetings:read": "Termine",
      "notifications:read": "Ihre Benachrichtigungen",
    },
  },
  es: {
    choose: "Elige qué puede consultar",
    limit: "Solo ve lo que tú puedes ver. Desmarca lo que no quieras compartir.",
    areas: {
      "work:read": "Panel y fases asignadas",
      "announcements:read": "Títulos y mensajes de los anuncios",
      "clients:read": "Clientes",
      "projects:read": "Proyectos y fases",
      "meetings:read": "Reuniones",
      "notifications:read": "Tus notificaciones",
    },
  },
  it: {
    choose: "Scegli cosa può consultare",
    limit: "Vede solo ciò che puoi vedere tu. Deseleziona ciò che non vuoi condividere.",
    areas: {
      "work:read": "Panoramica e fasi assegnate",
      "announcements:read": "Titoli e testi degli annunci",
      "clients:read": "Clienti",
      "projects:read": "Progetti e fasi",
      "meetings:read": "Riunioni",
      "notifications:read": "Le tue notifiche",
    },
  },
};
