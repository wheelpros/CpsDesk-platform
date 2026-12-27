import type { SampleTexts } from "../sample-texts";

/** The form clients fill in, and one client's answers. */
export const brief: SampleTexts["brief"] = {
  title: {
    ar: "نموذج فتح ملف",
    en: "New matter form",
    fr: "Fiche d’ouverture de dossier",
    de: "Formular für neue Mandate",
    es: "Formulario de nuevo asunto",
    it: "Modulo per nuove pratiche",
  },
  about: {
    ar: "أساسيات القضية قبل أول اجتماع مع المحامي.",
    en: "The basics of your matter before the first meeting with your lawyer.",
    fr: "L’essentiel de votre dossier avant le premier rendez-vous avec l’avocat.",
    de: "Das Wichtigste zu Ihrem Anliegen vor dem ersten Gespräch in der Kanzlei.",
    es: "Lo básico de tu asunto antes de la primera reunión con el abogado.",
    it: "L’essenziale della tua pratica prima del primo incontro con l’avvocato.",
  },
  opening: {
    question: {
      ar: "ما الذي تريدون حمايته أو حلّه؟",
      en: "What do you want to protect or settle?",
      fr: "Que souhaitez-vous protéger ou régler ?",
      de: "Was möchten Sie schützen oder klären?",
      es: "¿Qué quieres proteger o resolver?",
      it: "Che cosa vuoi tutelare o risolvere?",
    },
    answer: {
      ar: "اسم التطبيق وشعاره قبل أن نطلقه في دول أخرى.",
      en: "The app's name and logo, before we launch in other countries.",
      fr: "Le nom et le logo de l’application, avant de la lancer dans d’autres pays.",
      de: "Name und Logo der App, bevor wir in anderen Ländern starten.",
      es: "El nombre y el logotipo de la aplicación, antes de lanzarla en otros países.",
      it: "Il nome e il logo dell’app, prima di lanciarla in altri paesi.",
    },
  },
  choice: {
    question: {
      ar: "ما نوع المساعدة المطلوبة؟",
      en: "What kind of help do you need?",
      fr: "De quel type d’aide avez-vous besoin ?",
      de: "Welche Art von Hilfe brauchen Sie?",
      es: "¿Qué tipo de ayuda necesitas?",
      it: "Di che tipo di aiuto hai bisogno?",
    },
    options: [
      {
        ar: "علامات تجارية",
        en: "Trademarks",
        fr: "Marques",
        de: "Marken",
        es: "Marcas",
        it: "Marchi",
      },
      {
        ar: "عقود",
        en: "Contracts",
        fr: "Contrats",
        de: "Verträge",
        es: "Contratos",
        it: "Contratti",
      },
      {
        ar: "نزاع قائم",
        en: "An open dispute",
        fr: "Un litige en cours",
        de: "Ein laufender Streitfall",
        es: "Un conflicto abierto",
        it: "Una controversia in corso",
      },
    ],
  },
  closing: {
    question: {
      ar: "هل يوجد موعد نهائي يجب أن نعرفه؟",
      en: "Is there a deadline we should know about?",
      fr: "Y a-t-il une date limite à connaître ?",
      de: "Gibt es eine Frist, die wir kennen sollten?",
      es: "¿Hay algún plazo que debamos conocer?",
      it: "C’è una scadenza che dovremmo conoscere?",
    },
    answer: {
      ar: "نعرض التطبيق على مستثمرين بعد ستة أسابيع.",
      en: "We're showing the app to investors in six weeks.",
      fr: "Nous présentons l’application à des investisseurs dans six semaines.",
      de: "In sechs Wochen zeigen wir die App Investoren.",
      es: "Dentro de seis semanas presentamos la aplicación a inversores.",
      it: "Tra sei settimane presentiamo l’app agli investitori.",
    },
  },
};

/** The public form, and the companies that answered it. */
export const inquiry: SampleTexts["inquiry"] = {
  title: {
    ar: "احجز استشارة أولى",
    en: "Book a first consultation",
    fr: "Réservez une première consultation",
    de: "Erstberatung vereinbaren",
    es: "Reserva una primera consulta",
    it: "Prenota una prima consulenza",
  },
  intro: {
    ar: "نصف ساعة لنفهم وضعكم ونخبركم بالخيارات والتكلفة.",
    en: "Half an hour to understand your situation and explain the options and the cost.",
    fr: "Une demi-heure pour comprendre votre situation et expliquer les options et leur coût.",
    de: "Eine halbe Stunde, um Ihre Lage zu verstehen und Möglichkeiten und Kosten zu erklären.",
    es: "Media hora para entender tu situación y explicarte las opciones y el coste.",
    it: "Mezz’ora per capire la tua situazione e spiegarti le opzioni e i costi.",
  },
  needs: [
    {
      ar: "مراجعة عقد",
      en: "A contract review",
      fr: "Une relecture de contrat",
      de: "Eine Vertragsprüfung",
      es: "Revisar un contrato",
      it: "Rivedere un contratto",
    },
    {
      ar: "تأسيس شركة",
      en: "Starting a company",
      fr: "Créer une société",
      de: "Ein Unternehmen gründen",
      es: "Crear una empresa",
      it: "Aprire una società",
    },
    {
      ar: "تسجيل علامة",
      en: "Registering a mark",
      fr: "Déposer une marque",
      de: "Eine Marke anmelden",
      es: "Registrar una marca",
      it: "Registrare un marchio",
    },
  ],
  leads: [
    {
      company: {
        ar: "مزارع غدير",
        en: "Ghadeer Farms",
        fr: "Fermes Ghadeer",
        de: "Höfe Ghadeer",
        es: "Granjas Ghadeer",
        it: "Fattorie Ghadeer",
      },
      email: "office@ghadeer-farms.example",
    },
    {
      company: {
        ar: "عطور لُبان",
        en: "Luban Perfumes",
        fr: "Parfums Luban",
        de: "Parfümerie Luban",
        es: "Perfumes Luban",
        it: "Profumi Luban",
      },
      email: "hello@luban-perfumes.example",
    },
    {
      company: {
        ar: "ألعاب فانوس",
        en: "Fanous Toys",
        fr: "Jouets Fanous",
        de: "Spielwaren Fanous",
        es: "Juguetes Fanous",
        it: "Giocattoli Fanous",
      },
      email: "manager@fanous-toys.example",
    },
  ],
};
