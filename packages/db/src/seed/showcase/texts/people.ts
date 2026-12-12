import type { DemoText } from "../../demo-text-type";

/**
 * The showcase's people, with a name that belongs to each language, so an
 * English reader meets English names and a French reader French ones.
 * Emails stay as they are: they are how the demo signs in.
 */
export const people = {
  director: {
    ar: "خالد العتيبي",
    en: "James Carter",
    fr: "Julien Moreau",
    de: "Jonas Becker",
    es: "Javier Ortega",
    it: "Luca Bianchi",
  },
  accountManager: {
    ar: "سارة القحطاني",
    en: "Sarah Mitchell",
    fr: "Sophie Laurent",
    de: "Sabine Keller",
    es: "Sofía Navarro",
    it: "Sara Conti",
  },
  superAdmin: {
    ar: "عمر الحربي",
    en: "Oliver Hughes",
    fr: "Olivier Dubois",
    de: "Oskar Wagner",
    es: "Óscar Romero",
    it: "Ottavio Greco",
  },
  admin: {
    ar: "لينا الزهراني",
    en: "Laura Bennett",
    fr: "Léa Girard",
    de: "Lena Fischer",
    es: "Lucía Herrera",
    it: "Lucia Ferri",
  },
  invitee: {
    ar: "نادية السالم",
    en: "Natalie Brooks",
    fr: "Nathalie Roux",
    de: "Nina Hoffmann",
    es: "Nadia Castillo",
    it: "Nadia Marino",
  },
  oasisOwner: {
    ar: "فيصل الدوسري",
    en: "Frank Wilson",
    fr: "François Petit",
    de: "Felix Schmitt",
    es: "Fernando Ruiz",
    it: "Fabio Romano",
  },
  oasisTeammate: {
    ar: "ريم الشمري",
    en: "Rachel Evans",
    fr: "Romane Lefèvre",
    de: "Rebecca Braun",
    es: "Rocío Molina",
    it: "Rita Galli",
  },
  lumenOwner: {
    ar: "نورة السبيعي",
    en: "Nora Collins",
    fr: "Noémie Fournier",
    de: "Nora Schulz",
    es: "Nuria Delgado",
    it: "Noemi Ricci",
  },
  cedarOwner: {
    ar: "ماجد الغامدي",
    en: "Matthew Turner",
    fr: "Mathieu Garnier",
    de: "Matthias Koch",
    es: "Manuel Vega",
    it: "Marco Esposito",
  },
  cedarTeammate: {
    ar: "هيا المطيري",
    en: "Hannah Price",
    fr: "Hélène Bonnet",
    de: "Hanna Richter",
    es: "Helena Prieto",
    it: "Elena Moretti",
  },
  nileOwner: {
    ar: "مريم عبد الله",
    en: "Megan Ward",
    fr: "Marion Chevalier",
    de: "Miriam Wolf",
    es: "Marta Iglesias",
    it: "Martina Lombardi",
  },
  falconOwner: {
    ar: "طارق الشهري",
    en: "Thomas Reed",
    fr: "Thibault Mercier",
    de: "Tobias Krüger",
    es: "Tomás Gil",
    it: "Tommaso De Luca",
  },
  signUp: {
    ar: "هند القرني",
    en: "Holly Grant",
    fr: "Hortense Blanc",
    de: "Heike Vogel",
    es: "Inés Fuentes",
    it: "Ilaria Costa",
  },
} satisfies Record<string, DemoText>;
