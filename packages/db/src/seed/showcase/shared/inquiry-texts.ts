import type { DemoText } from "../../demo-text-type";

/** What every public form says. */
export const inquiryTexts = {
  thanks: {
    ar: "شكراً لك، سنتصل بك قريباً.",
    en: "Thank you, we'll call you soon.",
    fr: "Merci, nous vous appelons bientôt.",
    de: "Danke, wir rufen Sie bald an.",
    es: "Gracias, te llamaremos pronto.",
    it: "Grazie, ti chiameremo presto.",
  },
  company: {
    ar: "اسم النشاط التجاري",
    en: "Business name",
    fr: "Nom de l’entreprise",
    de: "Name des Unternehmens",
    es: "Nombre del negocio",
    it: "Nome dell’attività",
  },
  need: {
    ar: "بماذا نبدأ؟",
    en: "Where should we start?",
    fr: "Par quoi commencer ?",
    de: "Womit sollen wir anfangen?",
    es: "¿Por dónde empezamos?",
    it: "Da dove iniziamo?",
  },
} satisfies Record<string, DemoText>;
