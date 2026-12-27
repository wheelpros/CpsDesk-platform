import type { SampleTexts } from "../sample-texts";

/** The posts, one at each stage. */
export const posts: SampleTexts["posts"] = {
  live: {
    title: {
      ar: "عرض الإفطار العائلي",
      en: "Family iftar offer",
      fr: "Offre iftar en famille",
      de: "Familien-Iftar-Angebot",
      es: "Oferta de iftar familiar",
      it: "Offerta iftar per famiglie",
    },
    caption: {
      ar: "<p>إفطار لأربعة أشخاص مع حلى مجاني طوال الشهر.</p>",
      en: "<p>Iftar for four with a free dessert, all month long.</p>",
      fr: "<p>Iftar pour quatre avec un dessert offert, tout le mois.</p>",
      de: "<p>Iftar für vier Personen mit gratis Dessert, den ganzen Monat.</p>",
      es: "<p>Iftar para cuatro con postre gratis, durante todo el mes.</p>",
      it: "<p>Iftar per quattro con dolce omaggio, per tutto il mese.</p>",
    },
    platform: "Instagram",
  },
  awaiting: {
    title: {
      ar: "إطلالات الصيف",
      en: "Summer looks",
      fr: "Looks de l’été",
      de: "Sommer-Looks",
      es: "Looks de verano",
      it: "Look dell’estate",
    },
    caption: {
      ar: "<p>خمس إطلالات خفيفة من مجموعتنا الجديدة.</p>",
      en: "<p>Five light looks from our new collection.</p>",
      fr: "<p>Cinq looks légers de notre nouvelle collection.</p>",
      de: "<p>Fünf leichte Looks aus unserer neuen Kollektion.</p>",
      es: "<p>Cinco looks ligeros de nuestra nueva colección.</p>",
      it: "<p>Cinque look leggeri dalla nostra nuova collezione.</p>",
    },
    platform: "Instagram",
  },
  draft: {
    title: {
      ar: "نصائح لابتسامة صحية",
      en: "Tips for a healthy smile",
      fr: "Conseils pour un sourire en bonne santé",
      de: "Tipps für ein gesundes Lächeln",
      es: "Consejos para una sonrisa sana",
      it: "Consigli per un sorriso sano",
    },
    caption: {
      ar: "<p>ست عادات يومية يوصي بها أطباؤنا.</p>",
      en: "<p>Six daily habits our dentists recommend.</p>",
      fr: "<p>Six habitudes quotidiennes recommandées par nos dentistes.</p>",
      de: "<p>Sechs tägliche Gewohnheiten, die unsere Zahnärzte empfehlen.</p>",
      es: "<p>Seis hábitos diarios que recomiendan nuestros dentistas.</p>",
      it: "<p>Sei abitudini quotidiane consigliate dai nostri dentisti.</p>",
    },
    platform: "LinkedIn",
  },
  scheduled: {
    title: {
      ar: "افتتاح الفيلا النموذجية",
      en: "Show villa opening",
      fr: "Ouverture de la villa témoin",
      de: "Eröffnung der Mustervilla",
      es: "Inauguración de la villa piloto",
      it: "Apertura della villa campione",
    },
    caption: {
      ar: "<p>زورونا في سيدار هيلز نهاية هذا الأسبوع.</p>",
      en: "<p>Visit us at Cedar Hills this weekend.</p>",
      fr: "<p>Rendez-nous visite à Cedar Hills ce week-end.</p>",
      de: "<p>Besuchen Sie uns an diesem Wochenende in Cedar Hills.</p>",
      es: "<p>Visítanos en Cedar Hills este fin de semana.</p>",
      it: "<p>Vieni a trovarci a Cedar Hills questo fine settimana.</p>",
    },
    platform: "Snapchat",
  },
};

/** The files shared with a client. */
export const library: SampleTexts["library"] = {
  folder: {
    ar: "ملفات الهوية",
    en: "Brand files",
    fr: "Fichiers de marque",
    de: "Markendateien",
    es: "Archivos de marca",
    it: "File del marchio",
  },
  files: [
    {
      name: {
        ar: "لوحة-الشعار.png",
        en: "logo-sheet.png",
        fr: "planche-logo.png",
        de: "logo-uebersicht.png",
        es: "hoja-de-logotipo.png",
        it: "tavola-logo.png",
      },
      art: "marks",
    },
    {
      name: {
        ar: "لوحة-الألوان.png",
        en: "colour-palette.png",
        fr: "palette-couleurs.png",
        de: "farbpalette.png",
        es: "paleta-de-colores.png",
        it: "palette-colori.png",
      },
      art: "swatches",
    },
    {
      name: {
        ar: "لوحة-الإلهام.png",
        en: "moodboard.png",
        fr: "planche-tendance.png",
        de: "moodboard.png",
        es: "panel-de-inspiracion.png",
        it: "moodboard.png",
      },
      art: "cover",
    },
  ],
  reportsFolder: {
    ar: "التقارير الشهرية",
    en: "Monthly reports",
    fr: "Rapports mensuels",
    de: "Monatsberichte",
    es: "Informes mensuales",
    it: "Report mensili",
  },
  report: {
    name: {
      ar: "تقرير-الأداء.pdf",
      en: "performance-report.pdf",
      fr: "rapport-performance.pdf",
      de: "leistungsbericht.pdf",
      es: "informe-de-rendimiento.pdf",
      it: "report-prestazioni.pdf",
    },
    art: "pdf",
  },
};
