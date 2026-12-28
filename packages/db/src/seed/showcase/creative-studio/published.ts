import type { SampleTexts } from "../sample-texts";

/** The posts, one at each stage. */
export const posts: SampleTexts["posts"] = {
  live: {
    title: {
      ar: "إعلان السلسلة الجديدة",
      en: "The new series is coming",
      fr: "La nouvelle collection arrive",
      de: "Die neue Reihe kommt",
      es: "Llega la nueva colección",
      it: "Arriva la nuova collana",
    },
    caption: {
      ar: "<p>اثنا عشر كتاباً كلاسيكياً بأغلفة جديدة هذا الخريف.</p>",
      en: "<p>Twelve classics in new covers this autumn.</p>",
      fr: "<p>Douze classiques sous de nouvelles couvertures cet automne.</p>",
      de: "<p>Zwölf Klassiker mit neuen Umschlägen in diesem Herbst.</p>",
      es: "<p>Doce clásicos con cubiertas nuevas este otoño.</p>",
      it: "<p>Dodici classici con nuove copertine quest’autunno.</p>",
    },
    platform: "Instagram",
  },
  awaiting: {
    title: {
      ar: "ملصق الليلة الأولى",
      en: "First night poster",
      fr: "L’affiche de la première soirée",
      de: "Das Plakat zum ersten Abend",
      es: "El cartel de la primera noche",
      it: "Il manifesto della prima serata",
    },
    caption: {
      ar: "<p>أربع ليالٍ وثلاثة مسارح. التذاكر متاحة الآن.</p>",
      en: "<p>Four nights, three stages. Tickets are on sale now.</p>",
      fr: "<p>Quatre soirées, trois scènes. Les billets sont en vente.</p>",
      de: "<p>Vier Abende, drei Bühnen. Tickets gibt es ab sofort.</p>",
      es: "<p>Cuatro noches, tres escenarios. Entradas ya a la venta.</p>",
      it: "<p>Quattro serate, tre palchi. Biglietti già in vendita.</p>",
    },
    platform: "Instagram",
  },
  draft: {
    title: {
      ar: "كيف وُلد شعارنا الجديد",
      en: "How our new logo was made",
      fr: "La naissance de notre nouveau logo",
      de: "So entstand unser neues Logo",
      es: "Cómo nació nuestro nuevo logotipo",
      it: "Com’è nato il nostro nuovo logo",
    },
    caption: {
      ar: "<p>من أول رسم بالقلم إلى كيس القهوة بين يديك.</p>",
      en: "<p>From the first pencil sketch to the bag in your hands.</p>",
      fr: "<p>Du premier croquis au sachet entre vos mains.</p>",
      de: "<p>Von der ersten Skizze bis zur Tüte in Ihren Händen.</p>",
      es: "<p>Del primer boceto a lápiz a la bolsa que tienes en las manos.</p>",
      it: "<p>Dal primo schizzo a matita al sacchetto che hai in mano.</p>",
    },
    platform: "LinkedIn",
  },
  scheduled: {
    title: {
      ar: "افتتاح معرض اللؤلؤ",
      en: "Pearl exhibition opening",
      fr: "Ouverture de l’exposition sur la perle",
      de: "Eröffnung der Perlenausstellung",
      es: "Inauguración de la exposición de la perla",
      it: "Apertura della mostra sulle perle",
    },
    caption: {
      ar: "<p>ستون قطعة تروي رحلة الغواصين. الدخول مجاني يوم الافتتاح.</p>",
      en: "<p>Sixty objects tell the divers' story. Free entry on the opening day.</p>",
      fr: "<p>Soixante objets racontent l’histoire des plongeurs. Entrée libre le jour de l’ouverture.</p>",
      de: "<p>Sechzig Objekte erzählen die Geschichte der Taucher. Freier Eintritt am Eröffnungstag.</p>",
      es: "<p>Sesenta piezas cuentan la historia de los buceadores. Entrada libre el día de la inauguración.</p>",
      it: "<p>Sessanta oggetti raccontano la storia dei pescatori di perle. Ingresso gratuito il giorno dell’apertura.</p>",
    },
    platform: "Snapchat",
  },
};

/** The files shared with a client. */
export const library: SampleTexts["library"] = {
  folder: {
    ar: "ملفات هوية المحمصة",
    en: "Roastery brand files",
    fr: "Fichiers de marque de la torréfaction",
    de: "Markendateien der Rösterei",
    es: "Archivos de marca del tostador",
    it: "File del marchio della torrefazione",
  },
  files: [
    {
      name: {
        ar: "شعار-المحمصة.png",
        en: "roastery-logo.png",
        fr: "logo-torrefaction.png",
        de: "roesterei-logo.png",
        es: "logotipo-tostador.png",
        it: "logo-torrefazione.png",
      },
      art: "marks",
    },
    {
      name: {
        ar: "ألوان-التغليف.png",
        en: "packaging-colours.png",
        fr: "couleurs-emballages.png",
        de: "verpackungsfarben.png",
        es: "colores-envases.png",
        it: "colori-confezioni.png",
      },
      art: "swatches",
    },
    {
      name: {
        ar: "غلاف-العرض.png",
        en: "presentation-cover.png",
        fr: "couverture-presentation.png",
        de: "praesentation-titel.png",
        es: "portada-presentacion.png",
        it: "copertina-presentazione.png",
      },
      art: "cover",
    },
  ],
  reportsFolder: {
    ar: "عروض التصميم",
    en: "Design presentations",
    fr: "Présentations de design",
    de: "Designpräsentationen",
    es: "Presentaciones de diseño",
    it: "Presentazioni di progetto",
  },
  report: {
    name: {
      ar: "عرض-التغليف.pdf",
      en: "packaging-presentation.pdf",
      fr: "presentation-emballages.pdf",
      de: "verpackungspraesentation.pdf",
      es: "presentacion-envases.pdf",
      it: "presentazione-confezioni.pdf",
    },
    art: "pdf",
  },
};
