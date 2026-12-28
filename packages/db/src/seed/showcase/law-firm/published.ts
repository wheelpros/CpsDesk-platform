import type { SampleTexts } from "../sample-texts";

/** The posts, one at each stage. */
export const posts: SampleTexts["posts"] = {
  live: {
    title: {
      ar: "افتتاح الحي الأول",
      en: "Our first neighbourhood opens",
      fr: "Ouverture de notre premier quartier",
      de: "Unser erstes Viertel ist eröffnet",
      es: "Abre nuestro primer barrio",
      it: "Apre il nostro primo quartiere",
    },
    caption: {
      ar: "<p>ثمانون عائلة استلمت مفاتيحها هذا الأسبوع.</p>",
      en: "<p>Eighty families collected their keys this week.</p>",
      fr: "<p>Quatre-vingts familles ont reçu leurs clés cette semaine.</p>",
      de: "<p>Achtzig Familien haben diese Woche ihre Schlüssel bekommen.</p>",
      es: "<p>Ochenta familias han recibido sus llaves esta semana.</p>",
      it: "<p>Ottanta famiglie hanno ritirato le chiavi questa settimana.</p>",
    },
    platform: "LinkedIn",
  },
  awaiting: {
    title: {
      ar: "خبز القمح الكامل الجديد",
      en: "Our new wholemeal loaf",
      fr: "Notre nouveau pain complet",
      de: "Unser neues Vollkornbrot",
      es: "Nuestro nuevo pan integral",
      it: "Il nostro nuovo pane integrale",
    },
    caption: {
      ar: "<p>يخرج من الفرن كل يوم الساعة السابعة صباحاً.</p>",
      en: "<p>Out of the oven every day at seven in the morning.</p>",
      fr: "<p>À la sortie du four chaque jour à sept heures.</p>",
      de: "<p>Jeden Tag um sieben Uhr frisch aus dem Ofen.</p>",
      es: "<p>Recién salido del horno cada día a las siete.</p>",
      it: "<p>Appena sfornato ogni giorno alle sette.</p>",
    },
    platform: "Instagram",
  },
  draft: {
    title: {
      ar: "خمس دقائق تكفي",
      en: "Five minutes is enough",
      fr: "Cinq minutes suffisent",
      de: "Fünf Minuten reichen",
      es: "Cinco minutos bastan",
      it: "Bastano cinque minuti",
    },
    caption: {
      ar: "<p>كيف يتعلم الأطفال كلمة جديدة كل يوم دون ملل.</p>",
      en: "<p>How children learn a new word a day without getting bored.</p>",
      fr: "<p>Comment les enfants apprennent un mot par jour sans s’ennuyer.</p>",
      de: "<p>Wie Kinder jeden Tag ein neues Wort lernen, ohne sich zu langweilen.</p>",
      es: "<p>Cómo aprenden los niños una palabra al día sin aburrirse.</p>",
      it: "<p>Come i bambini imparano una parola al giorno senza annoiarsi.</p>",
    },
    platform: "LinkedIn",
  },
  scheduled: {
    title: {
      ar: "وصلت أفران المطاعم",
      en: "Restaurant ovens are in",
      fr: "Les fours de restaurant sont arrivés",
      de: "Die Gastronomieöfen sind da",
      es: "Ya han llegado los hornos de restaurante",
      it: "Sono arrivati i forni per ristoranti",
    },
    caption: {
      ar: "<p>ثلاثة أحجام مع التركيب وضمان سنتين.</p>",
      en: "<p>Three sizes, with fitting and a two-year guarantee.</p>",
      fr: "<p>Trois tailles, avec installation et garantie de deux ans.</p>",
      de: "<p>Drei Größen, mit Einbau und zwei Jahren Garantie.</p>",
      es: "<p>Tres tamaños, con instalación y dos años de garantía.</p>",
      it: "<p>Tre misure, con installazione e due anni di garanzia.</p>",
    },
    platform: "Snapchat",
  },
};

/** The files shared with a client. */
export const library: SampleTexts["library"] = {
  folder: {
    ar: "ملف العلامة التجارية",
    en: "Trademark file",
    fr: "Dossier de marque",
    de: "Markenakte",
    es: "Expediente de marca",
    it: "Fascicolo del marchio",
  },
  files: [
    {
      name: {
        ar: "شعار-سلم.png",
        en: "sullam-logo.png",
        fr: "logo-de-sullam.png",
        de: "sullam-logodatei.png",
        es: "logotipo-sullam.png",
        it: "logo-sullam.png",
      },
      art: "marks",
    },
    {
      name: {
        ar: "ألوان-العلامة.png",
        en: "mark-colours.png",
        fr: "couleurs-marque.png",
        de: "markenfarben-sullam.png",
        es: "colores-de-marca.png",
        it: "colori-marchio.png",
      },
      art: "swatches",
    },
    {
      name: {
        ar: "غلاف-الطلب.png",
        en: "application-cover.png",
        fr: "couverture-demande.png",
        de: "titelblatt-antrag.png",
        es: "portada-solicitud.png",
        it: "copertina-domanda.png",
      },
      art: "cover",
    },
  ],
  reportsFolder: {
    ar: "تقارير البحث",
    en: "Search reports",
    fr: "Rapports de recherche",
    de: "Rechercheberichte",
    es: "Informes de búsqueda",
    it: "Rapporti di ricerca",
  },
  report: {
    name: {
      ar: "تقرير-الأسماء-المشابهة.pdf",
      en: "similar-names-report.pdf",
      fr: "rapport-noms-similaires.pdf",
      de: "bericht-aehnliche-namen.pdf",
      es: "informe-nombres-similares.pdf",
      it: "rapporto-nomi-simili.pdf",
    },
    art: "pdf",
  },
};
