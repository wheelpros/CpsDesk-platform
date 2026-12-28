import type { SampleTexts } from "../sample-texts";

/** A creative studio's clients. */
export const clients: SampleTexts["clients"] = {
  first: {
    name: {
      ar: "دار المداد للنشر",
      en: "Midad Publishing House",
      fr: "Éditions Midad",
      de: "Midad Verlag",
      es: "Editorial Midad",
      it: "Casa editrice Midad",
    },
    about: {
      ar: "دار نشر مستقلة تصدر أربعين عنواناً في السنة للكبار والأطفال.",
      en: "An independent publisher bringing out forty titles a year for adults and children.",
      fr: "Un éditeur indépendant qui publie quarante titres par an, pour adultes et enfants.",
      de: "Ein unabhängiger Verlag mit vierzig Titeln im Jahr für Erwachsene und Kinder.",
      es: "Una editorial independiente que publica cuarenta títulos al año para adultos y niños.",
      it: "Un editore indipendente che pubblica quaranta titoli all’anno per adulti e bambini.",
    },
    website: "https://midad-publishing.example",
    mailbox: "midad",
  },
  second: {
    name: {
      ar: "محمصة سُمرة",
      en: "Sumra Coffee Roasters",
      fr: "Torréfaction Sumra",
      de: "Kaffeerösterei Sumra",
      es: "Tostadores Sumra",
      it: "Torrefazione Sumra",
    },
    about: {
      ar: "محمصة قهوة مختصة بخمسة مقاهٍ ومتجر إلكتروني.",
      en: "A speciality coffee roaster with five cafés and an online shop.",
      fr: "Un torréfacteur de cafés de spécialité avec cinq cafés et une boutique en ligne.",
      de: "Eine Rösterei für Spezialitätenkaffee mit fünf Cafés und einem Onlineshop.",
      es: "Un tostador de café de especialidad con cinco cafeterías y tienda en línea.",
      it: "Una torrefazione di caffè speciali con cinque caffetterie e un negozio online.",
    },
    website: "https://sumra-coffee.example",
    mailbox: "sumra",
  },
  third: {
    name: {
      ar: "متحف الساحل",
      en: "Sahel Museum",
      fr: "Musée Sahel",
      de: "Sahel-Museum",
      es: "Museo Sahel",
      it: "Museo Sahel",
    },
    about: {
      ar: "متحف لتاريخ البحر والتجارة يستقبل تسعين ألف زائر في السنة.",
      en: "A museum of the sea and its trade, with ninety thousand visitors a year.",
      fr: "Un musée de la mer et du commerce qui accueille quatre-vingt-dix mille visiteurs par an.",
      de: "Ein Museum für Seefahrt und Handel mit neunzigtausend Besuchern im Jahr.",
      es: "Un museo del mar y su comercio con noventa mil visitantes al año.",
      it: "Un museo del mare e dei suoi commerci con novantamila visitatori all’anno.",
    },
    website: "https://sahel-museum.example",
    mailbox: "sahel",
  },
  fourth: {
    name: {
      ar: "مهرجان ليالي النغم",
      en: "Naghm Music Festival",
      fr: "Festival de musique Naghm",
      de: "Naghm Musikfestival",
      es: "Festival de música Naghm",
      it: "Festival musicale Naghm",
    },
    about: {
      ar: "مهرجان موسيقي سنوي من أربع ليالٍ على ثلاثة مسارح.",
      en: "A yearly music festival: four nights on three stages.",
      fr: "Un festival de musique annuel : quatre soirées sur trois scènes.",
      de: "Ein jährliches Musikfestival: vier Abende auf drei Bühnen.",
      es: "Un festival de música anual: cuatro noches en tres escenarios.",
      it: "Un festival musicale annuale: quattro serate su tre palchi.",
    },
    website: "https://naghm-festival.example",
    mailbox: "naghm",
  },
  fifth: {
    name: {
      ar: "أثاث سنديان",
      en: "Sindyan Furniture",
      fr: "Meubles Sindyan",
      de: "Sindyan Möbel",
      es: "Muebles Sindyan",
      it: "Mobili Sindyan",
    },
    mailbox: "sindyan",
  },
  signUp: {
    name: {
      ar: "مكتبة الرصيف",
      en: "Raseef Bookshop",
      fr: "Librairie Raseef",
      de: "Buchhandlung Raseef",
      es: "Librería Raseef",
      it: "Libreria Raseef",
    },
    email: "hello@raseef-books.test",
  },
};

/** The Director's private notes on two of them. */
export const notes: SampleTexts["notes"] = {
  first: {
    ar: "يحب فيصل رؤية الأغلفة مطبوعة لا على الشاشة، أحضروا نماذج ورقية.",
    en: "Frank likes to judge covers on paper, not on screen. Bring printed proofs.",
    fr: "François préfère juger les couvertures sur papier. Apportez des épreuves imprimées.",
    de: "Felix beurteilt Umschläge lieber auf Papier als am Bildschirm. Probedrucke mitbringen.",
    es: "Fernando prefiere ver las cubiertas en papel y no en pantalla. Llevad pruebas impresas.",
    it: "Fabio preferisce valutare le copertine su carta. Portate le prove di stampa.",
  },
  third: {
    ar: "موافقات المتحف تمر على لجنة تجتمع أول ثلاثاء من كل شهر.",
    en: "The museum's approvals go through a committee that meets on the first Tuesday of the month.",
    fr: "Les validations du musée passent par un comité qui se réunit le premier mardi du mois.",
    de: "Freigaben des Museums laufen über ein Gremium, das am ersten Dienstag im Monat tagt.",
    es: "Las aprobaciones del museo pasan por un comité que se reúne el primer martes de cada mes.",
    it: "Le approvazioni del museo passano da un comitato che si riunisce il primo martedì del mese.",
  },
};
