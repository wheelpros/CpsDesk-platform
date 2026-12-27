import type { SampleTexts } from "../sample-texts";

/** The posts, one at each stage. */
export const posts: SampleTexts["posts"] = {
  live: {
    title: {
      ar: "ثلاثون سنة من التصنيع",
      en: "Thirty years of making",
      fr: "Trente ans de fabrication",
      de: "Dreißig Jahre Fertigung",
      es: "Treinta años fabricando",
      it: "Trent’anni di produzione",
    },
    caption: {
      ar: "<p>شكراً لكل من عمل على خطوطنا منذ اليوم الأول.</p>",
      en: "<p>Thank you to everyone who has worked on our lines since day one.</p>",
      fr: "<p>Merci à toutes celles et ceux qui travaillent sur nos lignes depuis le premier jour.</p>",
      de: "<p>Danke an alle, die seit dem ersten Tag an unseren Linien arbeiten.</p>",
      es: "<p>Gracias a todas las personas que han trabajado en nuestras líneas desde el primer día.</p>",
      it: "<p>Grazie a tutte le persone che hanno lavorato sulle nostre linee dal primo giorno.</p>",
    },
    platform: "LinkedIn",
  },
  awaiting: {
    title: {
      ar: "توصيل الدواء خلال ساعتين",
      en: "Medicines delivered in two hours",
      fr: "Vos médicaments livrés en deux heures",
      de: "Medikamente in zwei Stunden geliefert",
      es: "Medicamentos en casa en dos horas",
      it: "Farmaci a casa in due ore",
    },
    caption: {
      ar: "<p>اطلب من أقرب صيدلية بلسم ونحن نتكفل بالباقي.</p>",
      en: "<p>Order from your nearest Balsam pharmacy and we'll do the rest.</p>",
      fr: "<p>Commandez dans la pharmacie Balsam la plus proche, nous faisons le reste.</p>",
      de: "<p>Bestellen Sie bei Ihrer nächsten Balsam Apotheke, wir erledigen den Rest.</p>",
      es: "<p>Pide en tu farmacia Balsam más cercana y nosotros hacemos el resto.</p>",
      it: "<p>Ordina dalla farmacia Balsam più vicina, al resto pensiamo noi.</p>",
    },
    platform: "Instagram",
  },
  draft: {
    title: {
      ar: "ما الذي يبقي الشركة العائلية؟",
      en: "What keeps a family business going?",
      fr: "Qu’est-ce qui fait durer une entreprise familiale ?",
      de: "Was hält ein Familienunternehmen zusammen?",
      es: "¿Qué mantiene viva a una empresa familiar?",
      it: "Che cosa fa durare un’azienda di famiglia?",
    },
    caption: {
      ar: "<p>خمسة دروس من ثلاثة أجيال في عمل واحد.</p>",
      en: "<p>Five lessons from three generations in one business.</p>",
      fr: "<p>Cinq leçons de trois générations dans une même entreprise.</p>",
      de: "<p>Fünf Lehren aus drei Generationen in einem Betrieb.</p>",
      es: "<p>Cinco lecciones de tres generaciones en un mismo negocio.</p>",
      it: "<p>Cinque lezioni da tre generazioni nella stessa azienda.</p>",
    },
    platform: "LinkedIn",
  },
  scheduled: {
    title: {
      ar: "عرض نهاية الأسبوع في غيمة",
      en: "A Ghaima weekend",
      fr: "Un week-end chez Ghaima",
      de: "Ein Wochenende bei Ghaima",
      es: "Un fin de semana en Ghaima",
      it: "Un fine settimana da Ghaima",
    },
    caption: {
      ar: "<p>ليلتان بسعر ليلة في فنادقنا الساحلية هذا الشهر.</p>",
      en: "<p>Two nights for the price of one at our coastal hotels this month.</p>",
      fr: "<p>Deux nuits pour le prix d’une dans nos hôtels de la côte ce mois-ci.</p>",
      de: "<p>Zwei Nächte zum Preis von einer in unseren Küstenhotels, nur diesen Monat.</p>",
      es: "<p>Dos noches al precio de una en nuestros hoteles de la costa este mes.</p>",
      it: "<p>Due notti al prezzo di una nei nostri alberghi sulla costa, questo mese.</p>",
    },
    platform: "Snapchat",
  },
};

/** The files shared with a client. */
export const library: SampleTexts["library"] = {
  folder: {
    ar: "وثائق الحوكمة",
    en: "Governance documents",
    fr: "Documents de gouvernance",
    de: "Governance-Unterlagen",
    es: "Documentos de gobierno",
    it: "Documenti di governance",
  },
  files: [
    {
      name: {
        ar: "هيكل-المجموعة.png",
        en: "group-structure.png",
        fr: "structure-du-groupe.png",
        de: "gruppenstruktur.png",
        es: "estructura-del-grupo.png",
        it: "struttura-del-gruppo.png",
      },
      art: "marks",
    },
    {
      name: {
        ar: "مصفوفة-الصلاحيات.png",
        en: "authority-matrix.png",
        fr: "matrice-des-pouvoirs.png",
        de: "vollmachtenmatrix.png",
        es: "matriz-de-poderes.png",
        it: "matrice-dei-poteri.png",
      },
      art: "swatches",
    },
    {
      name: {
        ar: "غلاف-الميثاق.png",
        en: "charter-cover.png",
        fr: "couverture-de-la-charte.png",
        de: "titelblatt-verfassung.png",
        es: "portada-del-protocolo.png",
        it: "copertina-del-patto.png",
      },
      art: "cover",
    },
  ],
  reportsFolder: {
    ar: "تقارير التقدم",
    en: "Progress reports",
    fr: "Rapports d’avancement",
    de: "Fortschrittsberichte",
    es: "Informes de avance",
    it: "Rapporti di avanzamento",
  },
  report: {
    name: {
      ar: "مسودة-الميثاق.pdf",
      en: "charter-draft.pdf",
      fr: "projet-de-charte.pdf",
      de: "verfassungsentwurf.pdf",
      es: "borrador-del-protocolo.pdf",
      it: "bozza-del-patto.pdf",
    },
    art: "pdf",
  },
};
