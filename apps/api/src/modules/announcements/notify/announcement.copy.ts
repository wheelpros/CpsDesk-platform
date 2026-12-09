import type { Locale } from "@cpsdesk/contracts";

interface AnnouncementCopy {
  subject: (title: string) => string;
  on: (date: string) => string;
  from: (name: string) => string;
  open: string;
}

export const ANNOUNCEMENT_COPY: Record<Locale, AnnouncementCopy> = {
  en: {
    subject: (title) => `Announcement: ${title}`,
    on: (date) => `Date: ${date}`,
    from: (name) => `From ${name}`,
    open: "Open in the portal",
  },
  ar: {
    subject: (title) => `إعلان: ${title}`,
    on: (date) => `التاريخ: ${date}`,
    from: (name) => `من ${name}`,
    open: "فتح في البوابة",
  },
  fr: {
    subject: (title) => `Annonce : ${title}`,
    on: (date) => `Date : ${date}`,
    from: (name) => `De la part de ${name}`,
    open: "Ouvrir dans le portail",
  },
  de: {
    subject: (title) => `Mitteilung: ${title}`,
    on: (date) => `Datum: ${date}`,
    from: (name) => `Von ${name}`,
    open: "Im Portal öffnen",
  },
  es: {
    subject: (title) => `Anuncio: ${title}`,
    on: (date) => `Fecha: ${date}`,
    from: (name) => `De ${name}`,
    open: "Abrir en el portal",
  },
  it: {
    subject: (title) => `Annuncio: ${title}`,
    on: (date) => `Data: ${date}`,
    from: (name) => `Da ${name}`,
    open: "Apri nel portale",
  },
};
