import type { SampleTexts } from "../sample-texts";

/** A business consultancy's clients. */
export const clients: SampleTexts["clients"] = {
  first: {
    name: {
      ar: "مصانع الراسخ",
      en: "Rasikh Manufacturing",
      fr: "Rasikh Industries",
      de: "Rasikh Fertigung",
      es: "Manufacturas Rasikh",
      it: "Manifatture Rasikh",
    },
    about: {
      ar: "مصنع أنابيب ووصلات بثلاثة خطوط إنتاج وأربعمئة موظف.",
      en: "A maker of pipes and fittings, with three production lines and four hundred staff.",
      fr: "Un fabricant de tuyaux et raccords, avec trois lignes de production et quatre cents salariés.",
      de: "Ein Hersteller von Rohren und Verbindern mit drei Fertigungslinien und vierhundert Beschäftigten.",
      es: "Un fabricante de tubos y conexiones con tres líneas de producción y cuatrocientos empleados.",
      it: "Un produttore di tubi e raccordi con tre linee di produzione e quattrocento dipendenti.",
    },
    website: "https://rasikh-manufacturing.example",
    mailbox: "rasikh",
  },
  second: {
    name: {
      ar: "مجموعة آل وردان العائلية",
      en: "Al Wardan Family Group",
      fr: "Groupe familial Al Wardan",
      de: "Familienunternehmen Al Wardan",
      es: "Grupo familiar Al Wardan",
      it: "Gruppo familiare Al Wardan",
    },
    about: {
      ar: "شركة عائلية من الجيل الثالث في تجارة الأغذية والعقار.",
      en: "A third-generation family business in food trading and property.",
      fr: "Une entreprise familiale de troisième génération, dans le négoce alimentaire et l’immobilier.",
      de: "Ein Familienunternehmen in dritter Generation, tätig im Lebensmittelhandel und bei Immobilien.",
      es: "Una empresa familiar de tercera generación dedicada al comercio de alimentos y los inmuebles.",
      it: "Un’azienda familiare di terza generazione, attiva nel commercio alimentare e negli immobili.",
    },
    website: "https://alwardan-group.example",
    mailbox: "alwardan",
  },
  third: {
    name: {
      ar: "فنادق غيمة",
      en: "Ghaima Hotels",
      fr: "Hôtels Ghaima",
      de: "Ghaima Hotels & Resorts",
      es: "Hoteles Ghaima",
      it: "Alberghi Ghaima",
    },
    about: {
      ar: "سبعة فنادق على الساحل وفي المدن، أغلبها أربع نجوم.",
      en: "Seven hotels on the coast and in the cities, most of them four-star.",
      fr: "Sept hôtels sur la côte et en ville, pour la plupart quatre étoiles.",
      de: "Sieben Hotels an der Küste und in den Städten, die meisten mit vier Sternen.",
      es: "Siete hoteles en la costa y en las ciudades, la mayoría de cuatro estrellas.",
      it: "Sette alberghi sulla costa e in città, quasi tutti a quattro stelle.",
    },
    website: "https://ghaima-hotels.example",
    mailbox: "ghaima",
  },
  fourth: {
    name: {
      ar: "صيدليات بلسم",
      en: "Balsam Pharmacies",
      fr: "Pharmacies Balsam",
      de: "Balsam Apotheken",
      es: "Farmacias Balsam",
      it: "Farmacie Balsam",
    },
    about: {
      ar: "شبكة من اثنتين وعشرين صيدلية مع خدمة توصيل.",
      en: "A network of twenty-two pharmacies with home delivery.",
      fr: "Un réseau de vingt-deux pharmacies avec livraison à domicile.",
      de: "Ein Verbund von zweiundzwanzig Apotheken mit Lieferdienst.",
      es: "Una red de veintidós farmacias con reparto a domicilio.",
      it: "Una rete di ventidue farmacie con consegna a domicilio.",
    },
    website: "https://balsam-pharmacies.example",
    mailbox: "balsam",
  },
  fifth: {
    name: {
      ar: "مرقاة للتدريب",
      en: "Mirqah Training",
      fr: "Mirqah Formation",
      de: "Mirqah Weiterbildung",
      es: "Mirqah Formación",
      it: "Mirqah Formazione",
    },
    mailbox: "mirqah",
  },
  signUp: {
    name: {
      ar: "مزارع الربيع",
      en: "Rabee Farms",
      fr: "Fermes Rabee",
      de: "Rabee Landwirtschaft",
      es: "Granjas Rabee",
      it: "Fattorie Rabee",
    },
    email: "office@rabee-farms.test",
  },
};

/** The Director's private notes on two of them. */
export const notes: SampleTexts["notes"] = {
  first: {
    ar: "يريد فيصل الأرقام أولاً ثم الشرح. صفحة واحدة تكفي.",
    en: "Frank wants the numbers first and the explanation after. One page is enough.",
    fr: "François veut d’abord les chiffres, puis l’explication. Une page suffit.",
    de: "Felix möchte zuerst die Zahlen, dann die Erklärung. Eine Seite genügt.",
    es: "Fernando quiere primero los números y después la explicación. Con una página basta.",
    it: "Fabio vuole prima i numeri e poi la spiegazione. Basta una pagina.",
  },
  third: {
    ar: "لا اجتماعات مع غيمة في مواسم الإجازات، فالإدارة كلها في الفنادق.",
    en: "No meetings with Ghaima in holiday season; the whole management is out at the hotels.",
    fr: "Pas de réunion avec Ghaima pendant les vacances : toute la direction est dans les hôtels.",
    de: "In der Ferienzeit keine Termine mit Ghaima; die ganze Leitung ist in den Hotels.",
    es: "Nada de reuniones con Ghaima en temporada alta: toda la dirección está en los hoteles.",
    it: "Niente riunioni con Ghaima in alta stagione: tutta la direzione è negli alberghi.",
  },
};
