import type { SampleTexts } from "../sample-texts";

/** The posts, one at each stage. */
export const posts: SampleTexts["posts"] = {
  live: {
    title: {
      ar: "تسليم المدرسة السابعة",
      en: "Our seventh school handed over",
      fr: "Livraison de notre septième école",
      de: "Übergabe unserer siebten Schule",
      es: "Entregamos nuestro séptimo colegio",
      it: "Consegnata la nostra settima scuola",
    },
    caption: {
      ar: "<p>أربعة عشر شهراً من العمل، وأول يوم دراسي يوم الأحد.</p>",
      en: "<p>Fourteen months of work, and the first day of school is Sunday.</p>",
      fr: "<p>Quatorze mois de travaux, et la rentrée est dimanche.</p>",
      de: "<p>Vierzehn Monate Arbeit, und am Sonntag ist der erste Schultag.</p>",
      es: "<p>Catorce meses de obra, y el domingo es el primer día de clase.</p>",
      it: "<p>Quattordici mesi di lavori, e domenica è il primo giorno di scuola.</p>",
    },
    platform: "LinkedIn",
  },
  awaiting: {
    title: {
      ar: "فتح باب التسجيل",
      en: "Enrolment is open",
      fr: "Les inscriptions sont ouvertes",
      de: "Anmeldung geöffnet",
      es: "Matrícula abierta",
      it: "Iscrizioni aperte",
    },
    caption: {
      ar: "<p>سجّلوا قبل نهاية الشهر واستفيدوا من خصم الإخوة.</p>",
      en: "<p>Enrol before the end of the month for the family discount.</p>",
      fr: "<p>Inscrivez vos enfants avant la fin du mois et profitez de la remise famille.</p>",
      de: "<p>Bis Monatsende anmelden und den Geschwisterrabatt sichern.</p>",
      es: "<p>Matricula a tus hijos antes de fin de mes y consigue el descuento familiar.</p>",
      it: "<p>Iscrivi i tuoi figli entro la fine del mese e ottieni lo sconto famiglia.</p>",
    },
    platform: "Instagram",
  },
  draft: {
    title: {
      ar: "متى تحتاج إلى فحص سنوي؟",
      en: "When do you need a yearly check-up?",
      fr: "Quand faire un bilan annuel ?",
      de: "Wann ist ein jährlicher Check-up sinnvoll?",
      es: "¿Cuándo necesitas un chequeo anual?",
      it: "Quando serve un controllo annuale?",
    },
    caption: {
      ar: "<p>أطباء العيادة يجيبون عن أكثر خمسة أسئلة شيوعاً.</p>",
      en: "<p>The clinic's doctors answer the five most common questions.</p>",
      fr: "<p>Les médecins de la clinique répondent aux cinq questions les plus fréquentes.</p>",
      de: "<p>Die Ärzte der Praxis beantworten die fünf häufigsten Fragen.</p>",
      es: "<p>Los médicos de la clínica responden a las cinco preguntas más frecuentes.</p>",
      it: "<p>I medici della clinica rispondono alle cinque domande più comuni.</p>",
    },
    platform: "LinkedIn",
  },
  scheduled: {
    title: {
      ar: "تخفيضات نهاية الموسم",
      en: "End-of-season sale",
      fr: "Soldes de fin de saison",
      de: "Schlussverkauf",
      es: "Rebajas de fin de temporada",
      it: "Saldi di fine stagione",
    },
    caption: {
      ar: "<p>خصم يصل إلى أربعين بالمئة على أدوات المطبخ.</p>",
      en: "<p>Up to forty per cent off kitchenware.</p>",
      fr: "<p>Jusqu’à quarante pour cent de remise sur les ustensiles de cuisine.</p>",
      de: "<p>Bis zu vierzig Prozent auf Küchenutensilien.</p>",
      es: "<p>Hasta un cuarenta por ciento de descuento en utensilios de cocina.</p>",
      it: "<p>Fino al quaranta per cento di sconto sugli utensili da cucina.</p>",
    },
    platform: "Snapchat",
  },
};

/** The files shared with a client. */
export const library: SampleTexts["library"] = {
  folder: {
    ar: "المستندات الضريبية",
    en: "Tax documents",
    fr: "Documents fiscaux",
    de: "Steuerunterlagen",
    es: "Documentos fiscales",
    it: "Documenti fiscali",
  },
  files: [
    {
      name: {
        ar: "ختم-العيادة.png",
        en: "clinic-stamp.png",
        fr: "tampon-clinique.png",
        de: "praxisstempel.png",
        es: "sello-clinica.png",
        it: "timbro-clinica.png",
      },
      art: "marks",
    },
    {
      name: {
        ar: "مخطط-الإيرادات.png",
        en: "income-chart.png",
        fr: "graphique-recettes.png",
        de: "einnahmendiagramm.png",
        es: "grafico-ingresos.png",
        it: "grafico-entrate.png",
      },
      art: "swatches",
    },
    {
      name: {
        ar: "غلاف-الإقرار.png",
        en: "return-cover.png",
        fr: "couverture-declaration.png",
        de: "titelblatt-erklaerung.png",
        es: "portada-declaracion.png",
        it: "copertina-dichiarazione.png",
      },
      art: "cover",
    },
  ],
  reportsFolder: {
    ar: "الإقرارات المقدمة",
    en: "Filed returns",
    fr: "Déclarations déposées",
    de: "Eingereichte Erklärungen",
    es: "Declaraciones presentadas",
    it: "Dichiarazioni presentate",
  },
  report: {
    name: {
      ar: "إقرار-الربع.pdf",
      en: "quarterly-return.pdf",
      fr: "declaration-trimestrielle.pdf",
      de: "quartalserklaerung.pdf",
      es: "declaracion-trimestral.pdf",
      it: "dichiarazione-trimestrale.pdf",
    },
    art: "pdf",
  },
};
