import type { SampleTexts } from "../sample-texts";

/** The form clients fill in, and one client's answers. */
export const brief: SampleTexts["brief"] = {
  title: {
    ar: "استبيان موجز التصميم",
    en: "Design brief questionnaire",
    fr: "Questionnaire de brief créatif",
    de: "Fragebogen zum Designbriefing",
    es: "Cuestionario de briefing de diseño",
    it: "Questionario per il brief di progetto",
  },
  about: {
    ar: "يساعدنا على فهم شخصية علامتكم قبل أول رسم.",
    en: "Helps us understand your brand's character before the first sketch.",
    fr: "Nous aide à comprendre le caractère de votre marque avant le premier croquis.",
    de: "Hilft uns, den Charakter Ihrer Marke vor der ersten Skizze zu verstehen.",
    es: "Nos ayuda a entender el carácter de tu marca antes del primer boceto.",
    it: "Ci aiuta a capire il carattere del tuo marchio prima del primo schizzo.",
  },
  opening: {
    question: {
      ar: "صفوا علامتكم في جملة واحدة.",
      en: "Describe your brand in one sentence.",
      fr: "Décrivez votre marque en une phrase.",
      de: "Beschreiben Sie Ihre Marke in einem Satz.",
      es: "Describe tu marca en una frase.",
      it: "Descrivi il tuo marchio in una frase.",
    },
    answer: {
      ar: "قهوة نعرف مزارعها ونحمّصها كل صباح.",
      en: "Coffee whose growers we know, roasted every morning.",
      fr: "Un café dont nous connaissons les producteurs, torréfié chaque matin.",
      de: "Kaffee, dessen Bauern wir kennen, jeden Morgen geröstet.",
      es: "Café cuyos productores conocemos, tostado cada mañana.",
      it: "Caffè di cui conosciamo i coltivatori, tostato ogni mattina.",
    },
  },
  choice: {
    question: {
      ar: "أين سيظهر التصميم أكثر؟",
      en: "Where will the design be seen most?",
      fr: "Où le design sera-t-il le plus visible ?",
      de: "Wo wird das Design am meisten zu sehen sein?",
      es: "¿Dónde se verá más el diseño?",
      it: "Dove si vedrà di più il progetto?",
    },
    options: [
      {
        ar: "على التغليف",
        en: "On packaging",
        fr: "Sur les emballages",
        de: "Auf der Verpackung",
        es: "En los envases",
        it: "Sulle confezioni",
      },
      {
        ar: "في الفروع",
        en: "In our branches",
        fr: "Dans nos points de vente",
        de: "In unseren Filialen",
        es: "En los locales",
        it: "Nei punti vendita",
      },
      {
        ar: "على الإنترنت",
        en: "Online",
        fr: "En ligne",
        de: "Online",
        es: "En internet",
        it: "Online",
      },
    ],
  },
  closing: {
    question: {
      ar: "تصاميم تعجبكم ولماذا؟",
      en: "Designs you admire, and why?",
      fr: "Des créations que vous admirez, et pourquoi ?",
      de: "Welche Gestaltungen gefallen Ihnen und warum?",
      es: "¿Qué diseños admiras y por qué?",
      it: "Quali progetti ammiri, e perché?",
    },
    answer: {
      ar: "نحب التصاميم الهادئة بلونين وخط واضح.",
      en: "We like calm designs with two colours and clear type.",
      fr: "Nous aimons les créations sobres, à deux couleurs et à la typographie claire.",
      de: "Wir mögen ruhige Gestaltung mit zwei Farben und klarer Schrift.",
      es: "Nos gustan los diseños serenos, con dos colores y letra clara.",
      it: "Ci piacciono i progetti sobri, con due colori e caratteri chiari.",
    },
  },
};

/** The public form, and the companies that answered it. */
export const inquiry: SampleTexts["inquiry"] = {
  title: {
    ar: "احكِ لنا عن مشروعك",
    en: "Tell us about your project",
    fr: "Parlez-nous de votre projet",
    de: "Erzählen Sie uns von Ihrem Projekt",
    es: "Cuéntanos tu proyecto",
    it: "Raccontaci il tuo progetto",
  },
  intro: {
    ar: "بضعة أسطر تكفي، وسنرد عليك خلال يومي عمل بفكرة أولى.",
    en: "A few lines are enough. We'll answer within two working days with a first idea.",
    fr: "Quelques lignes suffisent. Nous vous répondons sous deux jours ouvrés avec une première idée.",
    de: "Ein paar Zeilen genügen. Wir antworten innerhalb von zwei Werktagen mit einer ersten Idee.",
    es: "Bastan unas líneas. Te responderemos en dos días laborables con una primera idea.",
    it: "Bastano poche righe. Ti risponderemo entro due giorni lavorativi con una prima idea.",
  },
  needs: [
    {
      ar: "هوية بصرية كاملة",
      en: "A full visual identity",
      fr: "Une identité visuelle complète",
      de: "Ein komplettes Erscheinungsbild",
      es: "Una identidad visual completa",
      it: "Un’identità visiva completa",
    },
    {
      ar: "تصميم مطبوعات",
      en: "Print design",
      fr: "Du design imprimé",
      de: "Printgestaltung",
      es: "Diseño impreso",
      it: "Progettazione di stampati",
    },
    {
      ar: "تصميم معرض",
      en: "Exhibition design",
      fr: "Une scénographie d’exposition",
      de: "Ausstellungsgestaltung",
      es: "Diseño de una exposición",
      it: "Allestimento di una mostra",
    },
  ],
  leads: [
    {
      company: {
        ar: "مشغل طين للخزف",
        en: "Teen Ceramics",
        fr: "Céramiques Teen",
        de: "Teen Keramik",
        es: "Cerámicas Teen",
        it: "Ceramiche Teen",
      },
      email: "studio@teen-ceramics.example",
    },
    {
      company: {
        ar: "مركز علوم الأفق",
        en: "Ofoq Science Centre",
        fr: "Centre de sciences Ofoq",
        de: "Wissenschaftszentrum Ofoq",
        es: "Centro de ciencias Ofoq",
        it: "Centro scientifico Ofoq",
      },
      email: "office@ofoq-science.example",
    },
    {
      company: {
        ar: "مجلة ورق",
        en: "Waraq Magazine",
        fr: "Magazine Waraq",
        de: "Waraq Magazin",
        es: "Revista Waraq",
        it: "Rivista Waraq",
      },
      email: "editor@waraq-magazine.example",
    },
  ],
};
