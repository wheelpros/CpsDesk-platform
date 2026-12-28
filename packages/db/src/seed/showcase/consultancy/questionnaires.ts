import type { SampleTexts } from "../sample-texts";

/** The form clients fill in, and one client's answers. */
export const brief: SampleTexts["brief"] = {
  title: {
    ar: "استبيان بداية المشروع",
    en: "Project kick-off questionnaire",
    fr: "Questionnaire de lancement de mission",
    de: "Fragebogen zum Projektstart",
    es: "Cuestionario de inicio del proyecto",
    it: "Questionario di avvio del progetto",
  },
  about: {
    ar: "يساعدنا على البدء من أهم ما يشغلكم.",
    en: "Helps us start with what matters most to you.",
    fr: "Nous aide à commencer par ce qui compte le plus pour vous.",
    de: "Hilft uns, mit dem zu beginnen, was Ihnen am wichtigsten ist.",
    es: "Nos ayuda a empezar por lo que más te importa.",
    it: "Ci aiuta a partire da ciò che conta di più per te.",
  },
  opening: {
    question: {
      ar: "ما القرار الذي تريدون الوصول إليه؟",
      en: "What decision do you want to reach?",
      fr: "À quelle décision souhaitez-vous aboutir ?",
      de: "Welche Entscheidung möchten Sie treffen?",
      es: "¿A qué decisión quieres llegar?",
      it: "A quale decisione vuoi arrivare?",
    },
    answer: {
      ar: "من يدير الشركة بعد خمس سنوات، وكيف نتفق على ذلك.",
      en: "Who runs the business in five years, and how we agree on it.",
      fr: "Qui dirigera l’entreprise dans cinq ans, et comment nous mettre d’accord.",
      de: "Wer das Unternehmen in fünf Jahren führt und wie wir uns darauf einigen.",
      es: "Quién dirigirá la empresa dentro de cinco años y cómo lo acordamos.",
      it: "Chi guiderà l’azienda tra cinque anni, e come metterci d’accordo.",
    },
  },
  choice: {
    question: {
      ar: "ما الذي يبطئكم اليوم؟",
      en: "What slows you down today?",
      fr: "Qu’est-ce qui vous freine aujourd’hui ?",
      de: "Was bremst Sie heute?",
      es: "¿Qué os frena hoy?",
      it: "Che cosa vi rallenta oggi?",
    },
    options: [
      {
        ar: "أدوار غير واضحة",
        en: "Unclear roles",
        fr: "Des rôles flous",
        de: "Unklare Rollen",
        es: "Funciones poco claras",
        it: "Ruoli poco chiari",
      },
      {
        ar: "قرارات متأخرة",
        en: "Slow decisions",
        fr: "Des décisions tardives",
        de: "Späte Entscheidungen",
        es: "Decisiones lentas",
        it: "Decisioni lente",
      },
      {
        ar: "بيانات ناقصة",
        en: "Missing data",
        fr: "Des données incomplètes",
        de: "Fehlende Daten",
        es: "Datos incompletos",
        it: "Dati incompleti",
      },
    ],
  },
  closing: {
    question: {
      ar: "كيف ستعرفون أن المشروع نجح؟",
      en: "How will you know the project worked?",
      fr: "Comment saurez-vous que la mission a réussi ?",
      de: "Woran erkennen Sie, dass das Projekt gelungen ist?",
      es: "¿Cómo sabrás que el proyecto ha funcionado?",
      it: "Come capirai che il progetto ha funzionato?",
    },
    answer: {
      ar: "حين توقّع العائلة كلها على الوثيقة نفسها.",
      en: "When the whole family signs the same document.",
      fr: "Quand toute la famille signera le même document.",
      de: "Wenn die ganze Familie dasselbe Dokument unterschreibt.",
      es: "Cuando toda la familia firme el mismo documento.",
      it: "Quando tutta la famiglia firmerà lo stesso documento.",
    },
  },
};

/** The public form, and the companies that answered it. */
export const inquiry: SampleTexts["inquiry"] = {
  title: {
    ar: "جلسة استشارية أولى",
    en: "First advisory session",
    fr: "Première séance de conseil",
    de: "Erstes Beratungsgespräch",
    es: "Primera sesión de asesoría",
    it: "Prima sessione di consulenza",
  },
  intro: {
    ar: "ساعة بلا مقابل لفهم التحدي أمامك. نرد خلال يومي عمل.",
    en: "One free hour to understand the challenge in front of you. We answer within two working days.",
    fr: "Une heure offerte pour comprendre votre défi. Nous répondons sous deux jours ouvrés.",
    de: "Eine kostenlose Stunde, um Ihre Herausforderung zu verstehen. Antwort innerhalb von zwei Werktagen.",
    es: "Una hora gratuita para entender tu reto. Respondemos en dos días laborables.",
    it: "Un’ora gratuita per capire la tua sfida. Rispondiamo entro due giorni lavorativi.",
  },
  needs: [
    {
      ar: "النمو والتوسع",
      en: "Growth and expansion",
      fr: "Croissance et développement",
      de: "Wachstum und Expansion",
      es: "Crecimiento y expansión",
      it: "Crescita ed espansione",
    },
    {
      ar: "مراجعة العمليات",
      en: "A process review",
      fr: "Une revue des processus",
      de: "Eine Prozessanalyse",
      es: "Una revisión de procesos",
      it: "Una revisione dei processi",
    },
    {
      ar: "تنظيم الشركة العائلية",
      en: "Family business structure",
      fr: "L’organisation d’une entreprise familiale",
      de: "Struktur im Familienunternehmen",
      es: "La organización de la empresa familiar",
      it: "L’organizzazione dell’azienda familiare",
    },
  ],
  leads: [
    {
      company: {
        ar: "تطبيقات سنبك",
        en: "Sunbuk Apps",
        fr: "Applications Sunbuk",
        de: "Sunbuk Softwarehaus",
        es: "Aplicaciones Sunbuk",
        it: "Applicazioni Sunbuk",
      },
      email: "founder@sunbuk-apps.example",
    },
    {
      company: {
        ar: "أبناء مهيار للتجارة",
        en: "Mahyar & Sons Trading",
        fr: "Mahyar et Fils",
        de: "Mahyar & Söhne",
        es: "Mahyar e Hijos",
        it: "Mahyar e Figli",
      },
      email: "office@mahyar-sons.example",
    },
    {
      company: {
        ar: "مطابع الحرف",
        en: "Harf Printing Press",
        fr: "Imprimeries Harf",
        de: "Harf Druckerei",
        es: "Imprentas Harf",
        it: "Stamperie Harf",
      },
      email: "manager@harf-press.example",
    },
  ],
};
