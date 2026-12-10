import type { Locale } from "@cpsdesk/contracts";

interface LeadCopy {
  subject: (title: string) => string;
  body: (name: string, title: string) => string;
  open: string;
}

export const LEAD_COPY: Record<Locale, LeadCopy> = {
  en: {
    subject: (title) => `New lead: ${title}`,
    body: (name, title) => `${name} has just answered “${title}”.`,
    open: "Open the lead",
  },
  ar: {
    subject: (title) => `عميل محتمل جديد: ${title}`,
    body: (name, title) => `أجاب ${name} للتو عن «${title}».`,
    open: "فتح العميل المحتمل",
  },
  fr: {
    subject: (title) => `Nouveau prospect : ${title}`,
    body: (name, title) => `${name} vient de répondre à « ${title} ».`,
    open: "Ouvrir le prospect",
  },
  de: {
    subject: (title) => `Neuer Lead: ${title}`,
    body: (name, title) => `${name} hat gerade „${title}“ beantwortet.`,
    open: "Lead öffnen",
  },
  es: {
    subject: (title) => `Nuevo contacto potencial: ${title}`,
    body: (name, title) => `${name} acaba de responder a «${title}».`,
    open: "Abrir el contacto",
  },
  it: {
    subject: (title) => `Nuovo contatto: ${title}`,
    body: (name, title) => `${name} ha appena risposto a «${title}».`,
    open: "Apri il contatto",
  },
};
