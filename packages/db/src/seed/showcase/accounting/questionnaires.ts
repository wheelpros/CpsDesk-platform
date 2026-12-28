import type { SampleTexts } from "../sample-texts";

/** The form clients fill in, and one client's answers. */
export const brief: SampleTexts["brief"] = {
  title: {
    ar: "استبيان العميل الجديد",
    en: "New client questionnaire",
    fr: "Questionnaire nouveau client",
    de: "Fragebogen für neue Mandanten",
    es: "Cuestionario para nuevos clientes",
    it: "Questionario per i nuovi clienti",
  },
  about: {
    ar: "يساعدنا على تجهيز ملفكم قبل أول شهر عمل.",
    en: "Helps us set up your file before the first month of work.",
    fr: "Nous aide à préparer votre dossier avant le premier mois.",
    de: "Hilft uns, Ihre Akte vor dem ersten Monat einzurichten.",
    es: "Nos ayuda a preparar tu expediente antes del primer mes.",
    it: "Ci aiuta a preparare la tua pratica prima del primo mese.",
  },
  opening: {
    question: {
      ar: "كيف تسجّلون حساباتكم اليوم؟",
      en: "How do you keep your books today?",
      fr: "Comment tenez-vous vos comptes aujourd’hui ?",
      de: "Wie führen Sie Ihre Bücher heute?",
      es: "¿Cómo lleváis la contabilidad hoy?",
      it: "Come tenete la contabilità oggi?",
    },
    answer: {
      ar: "جداول منفصلة للعيادة والمختبر نجمعها آخر الشهر.",
      en: "Separate sheets for the clinic and the lab, added up at month end.",
      fr: "Des tableaux séparés pour la clinique et le laboratoire, réunis en fin de mois.",
      de: "Getrennte Tabellen für Praxis und Labor, am Monatsende zusammengeführt.",
      es: "Hojas separadas para la clínica y el laboratorio, que sumamos a fin de mes.",
      it: "Fogli separati per clinica e laboratorio, riuniti a fine mese.",
    },
  },
  choice: {
    question: {
      ar: "ما الخدمات التي تحتاجون إليها؟",
      en: "Which services do you need?",
      fr: "De quels services avez-vous besoin ?",
      de: "Welche Leistungen benötigen Sie?",
      es: "¿Qué servicios necesitas?",
      it: "Di quali servizi hai bisogno?",
    },
    options: [
      {
        ar: "الإقرارات الضريبية",
        en: "Tax returns",
        fr: "Les déclarations fiscales",
        de: "Steuererklärungen",
        es: "Declaraciones fiscales",
        it: "Dichiarazioni fiscali",
      },
      {
        ar: "مسك الدفاتر",
        en: "Bookkeeping",
        fr: "La tenue de comptes",
        de: "Laufende Buchführung",
        es: "Llevar la contabilidad",
        it: "Tenuta della contabilità",
      },
      {
        ar: "الرواتب",
        en: "Payroll",
        fr: "La paie",
        de: "Lohnabrechnung",
        es: "Nóminas",
        it: "Buste paga",
      },
    ],
  },
  closing: {
    question: {
      ar: "ما أكثر ما يقلقكم في حساباتكم؟",
      en: "What worries you most about your accounts?",
      fr: "Qu’est-ce qui vous inquiète le plus dans vos comptes ?",
      de: "Was macht Ihnen bei Ihren Zahlen am meisten Sorgen?",
      es: "¿Qué es lo que más te preocupa de tus cuentas?",
      it: "Che cosa ti preoccupa di più dei tuoi conti?",
    },
    answer: {
      ar: "أن نتأخر عن موعد التقديم أو نخلط المعفى بغيره.",
      en: "Missing a deadline, or mixing exempt sales with the rest.",
      fr: "Manquer une échéance, ou mélanger les ventes exonérées et les autres.",
      de: "Eine Frist zu verpassen oder steuerfreie Umsätze falsch zuzuordnen.",
      es: "Saltarnos un plazo o mezclar las ventas exentas con las demás.",
      it: "Saltare una scadenza o confondere le vendite esenti con le altre.",
    },
  },
};

/** The public form, and the companies that answered it. */
export const inquiry: SampleTexts["inquiry"] = {
  title: {
    ar: "اطلب عرض سعر",
    en: "Ask for a quote",
    fr: "Demandez un devis",
    de: "Angebot anfordern",
    es: "Pide un presupuesto",
    it: "Chiedi un preventivo",
  },
  intro: {
    ar: "أخبرنا بحجم عملك ونرسل عرضاً واضحاً خلال يومي عمل.",
    en: "Tell us the size of your business and we'll send a clear quote within two working days.",
    fr: "Indiquez-nous la taille de votre entreprise et nous vous enverrons un devis clair sous deux jours ouvrés.",
    de: "Nennen Sie uns die Größe Ihres Unternehmens und Sie erhalten innerhalb von zwei Werktagen ein klares Angebot.",
    es: "Dinos el tamaño de tu empresa y te enviaremos un presupuesto claro en dos días laborables.",
    it: "Dicci quanto è grande la tua azienda e ti manderemo un preventivo chiaro entro due giorni lavorativi.",
  },
  needs: [
    {
      ar: "الضرائب",
      en: "Tax",
      fr: "La fiscalité",
      de: "Steuern",
      es: "Impuestos",
      it: "Imposte",
    },
    {
      ar: "حسابات شهرية",
      en: "Monthly accounts",
      fr: "Des comptes mensuels",
      de: "Monatliche Abrechnung",
      es: "Cuentas mensuales",
      it: "Conti mensili",
    },
    {
      ar: "حسابات ختامية",
      en: "Annual accounts",
      fr: "Des comptes de fin d’année",
      de: "Abschluss zum Jahresende",
      es: "Cuentas de fin de año",
      it: "Conti di fine anno",
    },
  ],
  leads: [
    {
      company: {
        ar: "ورشة إتقان للنجارة",
        en: "Itqan Joinery",
        fr: "Menuiserie Itqan",
        de: "Schreinerei Itqan",
        es: "Carpintería Itqan",
        it: "Falegnameria Itqan",
      },
      email: "office@itqan-joinery.example",
    },
    {
      company: {
        ar: "مشاتل ظلال",
        en: "Dhilal Garden Centre",
        fr: "Pépinières Dhilal",
        de: "Gärtnerei Dhilal",
        es: "Viveros Dhilal",
        it: "Vivai Dhilal",
      },
      email: "hello@dhilal-gardens.example",
    },
    {
      company: {
        ar: "سفريات وجهة",
        en: "Wijha Travel",
        fr: "Voyages Wijha",
        de: "Reisebüro Wijha",
        es: "Viajes Wijha",
        it: "Viaggi Wijha",
      },
      email: "manager@wijha-travel.example",
    },
  ],
};
