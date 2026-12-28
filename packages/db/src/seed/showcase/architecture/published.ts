import type { SampleTexts } from "../sample-texts";

/** The posts, one at each stage. */
export const posts: SampleTexts["posts"] = {
  live: {
    title: {
      ar: "مختبراتنا الجديدة جاهزة",
      en: "Our new labs are ready",
      fr: "Nos nouveaux laboratoires sont prêts",
      de: "Unsere neuen Labore sind fertig",
      es: "Nuestros nuevos laboratorios están listos",
      it: "I nostri nuovi laboratori sono pronti",
    },
    caption: {
      ar: "<p>ست قاعات للتجارب تستقبل الطلاب هذا الأسبوع.</p>",
      en: "<p>Six rooms for experiments welcome pupils this week.</p>",
      fr: "<p>Six salles d’expériences accueillent les élèves cette semaine.</p>",
      de: "<p>Sechs Räume für Experimente öffnen diese Woche für die Kinder.</p>",
      es: "<p>Seis salas de experimentos reciben a los alumnos esta semana.</p>",
      it: "<p>Sei sale per gli esperimenti accolgono gli alunni questa settimana.</p>",
    },
    platform: "Instagram",
  },
  awaiting: {
    title: {
      ar: "فرعنا الثامن قريباً",
      en: "Our eighth café, coming soon",
      fr: "Notre huitième café, bientôt",
      de: "Unser achtes Café, bald",
      es: "Nuestra octava cafetería, muy pronto",
      it: "Il nostro ottavo caffè, in arrivo",
    },
    caption: {
      ar: "<p>خمّنوا الحي، والقهوة علينا لأول عشرة.</p>",
      en: "<p>Guess the neighbourhood: coffee is on us for the first ten.</p>",
      fr: "<p>Devinez le quartier : le café est offert aux dix premiers.</p>",
      de: "<p>Ratet das Viertel: Kaffee aufs Haus für die ersten zehn.</p>",
      es: "<p>Adivina el barrio: invitamos a café a los diez primeros.</p>",
      it: "<p>Indovina il quartiere: caffè offerto ai primi dieci.</p>",
    },
    platform: "Instagram",
  },
  draft: {
    title: {
      ar: "يوميات بناء بيتنا",
      en: "Building our home, a diary",
      fr: "Journal de notre maison",
      de: "Unser Haus, ein Bautagebuch",
      es: "Diario de nuestra casa",
      it: "Diario della nostra casa",
    },
    caption: {
      ar: "<p>اليوم الأول: اخترنا مكان شجرة الليمون قبل مكان الباب.</p>",
      en: "<p>Day one: we chose where the lemon tree goes before the front door.</p>",
      fr: "<p>Premier jour : nous avons placé le citronnier avant la porte d’entrée.</p>",
      de: "<p>Tag eins: Der Platz für den Zitronenbaum stand vor der Haustür fest.</p>",
      es: "<p>Primer día: elegimos el sitio del limonero antes que el de la puerta.</p>",
      it: "<p>Primo giorno: abbiamo scelto il posto del limone prima di quello della porta.</p>",
    },
    platform: "Snapchat",
  },
  scheduled: {
    title: {
      ar: "البهو يتغيّر",
      en: "Our lobby is changing",
      fr: "Notre hall se transforme",
      de: "Unsere Lobby verändert sich",
      es: "Nuestro vestíbulo cambia",
      it: "La nostra hall cambia",
    },
    caption: {
      ar: "<p>نعمل نهاراً فقط، وليلكم هادئ كما اعتدتم.</p>",
      en: "<p>We only work in the daytime, so your nights stay quiet.</p>",
      fr: "<p>Nous travaillons seulement en journée : vos nuits restent calmes.</p>",
      de: "<p>Wir arbeiten nur tagsüber, Ihre Nächte bleiben ruhig.</p>",
      es: "<p>Solo trabajamos de día, así que tus noches siguen tranquilas.</p>",
      it: "<p>Lavoriamo solo di giorno: le tue notti restano tranquille.</p>",
    },
    platform: "LinkedIn",
  },
};

/** The files shared with a client. */
export const library: SampleTexts["library"] = {
  folder: {
    ar: "مخططات الفيلا",
    en: "Villa drawings",
    fr: "Plans de la villa",
    de: "Pläne der Villa",
    es: "Planos de la villa",
    it: "Disegni della villa",
  },
  files: [
    {
      name: {
        ar: "رموز-المخطط.png",
        en: "drawing-symbols.png",
        fr: "symboles-du-plan.png",
        de: "plansymbole.png",
        es: "simbolos-del-plano.png",
        it: "simboli-pianta.png",
      },
      art: "marks",
    },
    {
      name: {
        ar: "ألوان-الواجهة.png",
        en: "facade-colours.png",
        fr: "couleurs-facade.png",
        de: "fassadenfarben.png",
        es: "colores-fachada.png",
        it: "colori-facciata.png",
      },
      art: "swatches",
    },
    {
      name: {
        ar: "غلاف-المخططات.png",
        en: "drawings-cover.png",
        fr: "couverture-plans.png",
        de: "titelblatt-plaene.png",
        es: "portada-planos.png",
        it: "copertina-disegni.png",
      },
      art: "cover",
    },
  ],
  reportsFolder: {
    ar: "تقارير الموقع",
    en: "Site reports",
    fr: "Rapports de chantier",
    de: "Baustellenberichte",
    es: "Informes de obra",
    it: "Rapporti di cantiere",
  },
  report: {
    name: {
      ar: "تقرير-اختبار-التربة.pdf",
      en: "soil-test-report.pdf",
      fr: "rapport-analyse-sol.pdf",
      de: "bodengutachten.pdf",
      es: "informe-del-suelo.pdf",
      it: "rapporto-suolo.pdf",
    },
    art: "pdf",
  },
};
