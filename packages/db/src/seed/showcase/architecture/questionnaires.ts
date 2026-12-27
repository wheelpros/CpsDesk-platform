import type { SampleTexts } from "../sample-texts";

/** The form clients fill in, and one client's answers. */
export const brief: SampleTexts["brief"] = {
  title: {
    ar: "استبيان احتياجات المبنى",
    en: "Building needs questionnaire",
    fr: "Questionnaire sur vos besoins",
    de: "Fragebogen zum Bauvorhaben",
    es: "Cuestionario sobre el edificio",
    it: "Questionario sull’edificio",
  },
  about: {
    ar: "نبدأ التصميم من طريقة حياتكم أو عملكم في المكان.",
    en: "The design starts from how you live or work in the place.",
    fr: "La conception part de votre façon de vivre ou de travailler dans le lieu.",
    de: "Der Entwurf beginnt damit, wie Sie dort leben oder arbeiten.",
    es: "El diseño parte de cómo vives o trabajas en el lugar.",
    it: "Il progetto parte da come vivi o lavori in quel luogo.",
  },
  opening: {
    question: {
      ar: "كيف يبدو يومكم المعتاد في المكان؟",
      en: "What does a normal day there look like?",
      fr: "À quoi ressemble une journée habituelle sur place ?",
      de: "Wie sieht dort ein normaler Tag aus?",
      es: "¿Cómo es un día normal allí?",
      it: "Com’è una giornata normale in quel posto?",
    },
    answer: {
      ar: "نجتمع في المطبخ، والأولاد يدرسون على طاولة واحدة.",
      en: "We gather in the kitchen, and the children study at one table.",
      fr: "Nous nous retrouvons dans la cuisine et les enfants étudient à la même table.",
      de: "Wir treffen uns in der Küche, und die Kinder lernen an einem Tisch.",
      es: "Nos reunimos en la cocina y los niños estudian en una misma mesa.",
      it: "Ci ritroviamo in cucina e i bambini studiano allo stesso tavolo.",
    },
  },
  choice: {
    question: {
      ar: "ما الأهم لكم في التصميم؟",
      en: "What matters most to you in the design?",
      fr: "Qu’est-ce qui compte le plus pour vous ?",
      de: "Was ist Ihnen am Entwurf am wichtigsten?",
      es: "¿Qué es lo más importante para ti en el diseño?",
      it: "Che cosa conta di più per te nel progetto?",
    },
    options: [
      {
        ar: "ضوء طبيعي",
        en: "Natural light",
        fr: "La lumière naturelle",
        de: "Tageslicht",
        es: "Luz natural",
        it: "Luce naturale",
      },
      {
        ar: "خصوصية العائلة",
        en: "Privacy for the family",
        fr: "L’intimité de la famille",
        de: "Privatsphäre für die Familie",
        es: "Intimidad para la familia",
        it: "Privacy per la famiglia",
      },
      {
        ar: "كلفة تشغيل أقل",
        en: "Lower running costs",
        fr: "Des frais d’entretien réduits",
        de: "Niedrige Betriebskosten",
        es: "Menos gastos de mantenimiento",
        it: "Costi di gestione più bassi",
      },
    ],
  },
  closing: {
    question: {
      ar: "هل يوجد شيء لا تريدونه إطلاقاً؟",
      en: "Is there anything you definitely don't want?",
      fr: "Y a-t-il quelque chose que vous refusez absolument ?",
      de: "Gibt es etwas, das Sie auf keinen Fall möchten?",
      es: "¿Hay algo que no quieras de ninguna manera?",
      it: "C’è qualcosa che proprio non vuoi?",
    },
    answer: {
      ar: "درج ضيق، ونوافذ تطل على الجيران مباشرة.",
      en: "Narrow stairs, or windows that look straight at the neighbours.",
      fr: "Un escalier étroit et des fenêtres qui donnent droit chez les voisins.",
      de: "Eine enge Treppe und Fenster direkt zu den Nachbarn.",
      es: "Una escalera estrecha y ventanas que den directamente a los vecinos.",
      it: "Scale strette e finestre affacciate direttamente sui vicini.",
    },
  },
};

/** The public form, and the companies that answered it. */
export const inquiry: SampleTexts["inquiry"] = {
  title: {
    ar: "ابدأ مشروعك معنا",
    en: "Start your building project",
    fr: "Lancez votre projet de construction",
    de: "Starten Sie Ihr Bauvorhaben",
    es: "Empieza tu proyecto de obra",
    it: "Inizia il tuo progetto edilizio",
  },
  intro: {
    ar: "أخبرنا بالموقع والمساحة وما تحلم به، ونرتب زيارة مجانية.",
    en: "Tell us the place, the size and what you dream of, and we'll arrange a free visit.",
    fr: "Dites-nous le lieu, la surface et ce dont vous rêvez : nous organisons une visite gratuite.",
    de: "Nennen Sie uns Ort, Größe und Ihre Wünsche, und wir vereinbaren einen kostenlosen Besuch.",
    es: "Cuéntanos el lugar, el tamaño y lo que sueñas, y organizamos una visita gratuita.",
    it: "Raccontaci il luogo, la misura e il tuo sogno, e organizziamo una visita gratuita.",
  },
  needs: [
    {
      ar: "مبنى جديد",
      en: "A new building",
      fr: "Un bâtiment neuf",
      de: "Ein Neubau",
      es: "Un edificio nuevo",
      it: "Un edificio nuovo",
    },
    {
      ar: "إشراف على موقع",
      en: "Someone to supervise a site",
      fr: "Quelqu’un pour suivre un chantier",
      de: "Jemand für die Bauleitung",
      es: "Alguien que supervise una obra",
      it: "Qualcuno che segua un cantiere",
    },
    {
      ar: "تجديد مبنى قائم",
      en: "Renovating a building",
      fr: "Rénover un bâtiment",
      de: "Ein Gebäude sanieren",
      es: "Reformar un edificio",
      it: "Ristrutturare un edificio",
    },
  ],
  leads: [
    {
      company: {
        ar: "مزرعة خيول الصهيل",
        en: "Saheel Stables",
        fr: "Écuries Saheel",
        de: "Reitstall Saheel",
        es: "Cuadras Saheel",
        it: "Scuderie Saheel",
      },
      email: "office@saheel-stables.example",
    },
    {
      company: {
        ar: "مسرح الستارة",
        en: "Sitara Theatre",
        fr: "Théâtre Sitara",
        de: "Theater Sitara",
        es: "Teatro La Sitara",
        it: "Teatro Sitara",
      },
      email: "hello@sitara-theatre.example",
    },
    {
      company: {
        ar: "عيادة أسنان لؤلؤ",
        en: "Lulu Dental Clinic",
        fr: "Cabinet dentaire Lulu",
        de: "Zahnarztpraxis Lulu",
        es: "Clínica dental Lulu",
        it: "Studio dentistico Lulu",
      },
      email: "manager@lulu-dental.example",
    },
  ],
};
