import type { SampleTexts } from "../sample-texts";

/** The form clients fill in, and one client's answers. */
export const brief: SampleTexts["brief"] = {
  title: {
    ar: "استبيان موجز الموقع",
    en: "Website brief questionnaire",
    fr: "Questionnaire de brief du site",
    de: "Fragebogen zum Website-Briefing",
    es: "Cuestionario del brief del sitio web",
    it: "Questionario per il brief del sito",
  },
  about: {
    ar: "يساعدنا على فهم جمهوركم وأهدافكم قبل التصميم.",
    en: "Helps us understand your audience and goals before we design.",
    fr: "Nous aide à comprendre votre public et vos objectifs avant le design.",
    de: "Hilft uns, Zielgruppe und Ziele vor dem Design zu verstehen.",
    es: "Nos ayuda a entender a tu público y tus objetivos antes de diseñar.",
    it: "Ci aiuta a capire pubblico e obiettivi prima di progettare.",
  },
  opening: {
    question: {
      ar: "من هو جمهوركم الأساسي؟",
      en: "Who is your main audience?",
      fr: "Quel est votre public principal ?",
      de: "Wer ist Ihre wichtigste Zielgruppe?",
      es: "¿Cuál es tu público principal?",
      it: "Qual è il vostro pubblico principale?",
    },
    answer: {
      ar: "عائلات وشباب في الرياض يبحثون عن عناية تجميلية بالأسنان.",
      en: "Families and young adults in Riyadh looking for cosmetic dental care.",
      fr: "Des familles et de jeunes adultes à Riyad qui cherchent des soins dentaires esthétiques.",
      de: "Familien und junge Erwachsene in Riad, die ästhetische Zahnbehandlungen suchen.",
      es: "Familias y jóvenes de Riad que buscan estética dental.",
      it: "Famiglie e giovani adulti a Riad che cercano cure dentali estetiche.",
    },
  },
  choice: {
    question: {
      ar: "ما أهم أهداف الموقع؟",
      en: "What should the website do first?",
      fr: "Quelle est la priorité du site ?",
      de: "Was soll die Website vor allem leisten?",
      es: "¿Qué debe conseguir primero el sitio web?",
      it: "Qual è la priorità del sito?",
    },
    options: [
      {
        ar: "زيادة الحجوزات",
        en: "More bookings",
        fr: "Plus de rendez-vous",
        de: "Mehr Buchungen",
        es: "Más reservas",
        it: "Più prenotazioni",
      },
      {
        ar: "بناء الثقة بالعلامة",
        en: "Build trust in the brand",
        fr: "Renforcer la confiance dans la marque",
        de: "Vertrauen in die Marke aufbauen",
        es: "Generar confianza en la marca",
        it: "Creare fiducia nel marchio",
      },
      {
        ar: "شرح الخدمات والأسعار",
        en: "Explain services and prices",
        fr: "Présenter les soins et les tarifs",
        de: "Leistungen und Preise erklären",
        es: "Explicar servicios y precios",
        it: "Spiegare servizi e prezzi",
      },
    ],
  },
  closing: {
    question: {
      ar: "مواقع تعجبكم ولماذا؟",
      en: "Websites you like, and why?",
      fr: "Des sites que vous aimez, et pourquoi ?",
      de: "Websites, die Ihnen gefallen, und warum?",
      es: "¿Webs que te gusten y por qué?",
      it: "Siti che vi piacciono, e perché?",
    },
    answer: {
      ar: "نحب المواقع البسيطة التي تعرض الحجز من أول صفحة.",
      en: "We like simple sites that offer booking right on the first page.",
      fr: "Nous aimons les sites simples qui proposent la réservation dès la page d’accueil.",
      de: "Wir mögen schlichte Websites, die die Buchung gleich auf der Startseite anbieten.",
      es: "Nos gustan las webs sencillas que ofrecen la reserva desde la portada.",
      it: "Ci piacciono i siti semplici che offrono la prenotazione già in home.",
    },
  },
};

/** The public form, and the companies that answered it. */
export const inquiry: SampleTexts["inquiry"] = {
  title: {
    ar: "استشارة تسويقية مجانية",
    en: "Free marketing consultation",
    fr: "Consultation marketing gratuite",
    de: "Kostenlose Marketingberatung",
    es: "Consultoría de marketing gratuita",
    it: "Consulenza di marketing gratuita",
  },
  intro: {
    ar: "أخبرنا عن نشاطك وسنتواصل معك خلال يومي عمل.",
    en: "Tell us about your business and we'll be in touch within two working days.",
    fr: "Parlez-nous de votre activité ; nous vous recontactons sous deux jours ouvrés.",
    de: "Erzählen Sie uns von Ihrem Unternehmen; wir melden uns innerhalb von zwei Werktagen.",
    es: "Cuéntanos sobre tu negocio y te contactaremos en dos días laborables.",
    it: "Raccontaci della tua attività e ti contatteremo entro due giorni lavorativi.",
  },
  needs: [
    {
      ar: "وسائل التواصل",
      en: "Social media",
      fr: "Réseaux sociaux",
      de: "Social Media",
      es: "Redes sociales",
      it: "Social media",
    },
    {
      ar: "موقع إلكتروني",
      en: "A website",
      fr: "Un site web",
      de: "Eine Website",
      es: "Un sitio web",
      it: "Un sito web",
    },
    {
      ar: "هوية بصرية",
      en: "A visual identity",
      fr: "Une identité visuelle",
      de: "Ein Corporate Design",
      es: "Una identidad visual",
      it: "Un’identità visiva",
    },
  ],
  leads: [
    {
      company: {
        ar: "مخبز السنابل",
        en: "Sanabel Bakery",
        fr: "Boulangerie Sanabel",
        de: "Bäckerei Sanabel",
        es: "Panadería Sanabel",
        it: "Panetteria Sanabel",
      },
      email: "abdulrahman@sanabel.example",
    },
    {
      company: {
        ar: "مركز جود للياقة",
        en: "Joud Fitness Centre",
        fr: "Centre de fitness Joud",
        de: "Joud Fitnesscenter",
        es: "Centro de fitness Joud",
        it: "Centro fitness Joud",
      },
      email: "joud@joudfitness.example",
    },
    {
      company: {
        ar: "العنزي للسيارات",
        en: "Al-Anazi Motors",
        fr: "Al-Anazi Automobiles",
        de: "Al-Anazi Autohaus",
        es: "Al-Anazi Motor",
        it: "Al-Anazi Auto",
      },
      email: "salman@alanazi.example",
    },
  ],
};
