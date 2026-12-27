import type { SampleTexts } from "../sample-texts";

/** A digital and marketing agency's clients. */
export const clients: SampleTexts["clients"] = {
  first: {
    name: {
      ar: "مطاعم الواحة",
      en: "Oasis Restaurants",
      fr: "Restaurants Oasis",
      de: "Oasis Restaurants",
      es: "Restaurantes Oasis",
      it: "Ristoranti Oasis",
    },
    about: {
      ar: "سلسلة مطاعم عائلية بثمانية فروع في الرياض وجدة.",
      en: "A family restaurant chain with eight branches in Riyadh and Jeddah.",
      fr: "Une chaîne de restaurants familiale avec huit adresses à Riyad et Djeddah.",
      de: "Eine familiengeführte Restaurantkette mit acht Filialen in Riad und Dschidda.",
      es: "Una cadena de restaurantes familiar con ocho locales en Riad y Yeda.",
      it: "Una catena di ristoranti di famiglia con otto sedi a Riad e Gedda.",
    },
    website: "https://oasis-restaurants.example",
    mailbox: "oasis",
  },
  second: {
    name: {
      ar: "عيادات لومن لطب الأسنان",
      en: "Lumen Dental Clinics",
      fr: "Cliniques dentaires Lumen",
      de: "Lumen Zahnkliniken",
      es: "Clínicas Dentales Lumen",
      it: "Cliniche Dentali Lumen",
    },
    about: {
      ar: "ثلاث عيادات أسنان تركّز على التجميل وتقويم الأسنان.",
      en: "Three dental clinics focused on cosmetic dentistry and orthodontics.",
      fr: "Trois cliniques dentaires spécialisées en esthétique et en orthodontie.",
      de: "Drei Zahnkliniken mit Schwerpunkt auf ästhetischer Zahnmedizin und Kieferorthopädie.",
      es: "Tres clínicas dentales centradas en estética dental y ortodoncia.",
      it: "Tre cliniche dentali specializzate in estetica dentale e ortodonzia.",
    },
    website: "https://lumen-dental.example",
    mailbox: "lumen",
  },
  third: {
    name: {
      ar: "سيدار العقارية",
      en: "Cedar Real Estate",
      fr: "Cedar Immobilier",
      de: "Cedar Immobilien",
      es: "Cedar Inmobiliaria",
      it: "Cedar Immobiliare",
    },
    about: {
      ar: "مطوّر عقاري لمجمعات سكنية حديثة شمال الرياض.",
      en: "A developer of modern residential compounds in north Riyadh.",
      fr: "Un promoteur de résidences modernes au nord de Riyad.",
      de: "Ein Bauträger moderner Wohnanlagen im Norden Riads.",
      es: "Una promotora de urbanizaciones residenciales modernas al norte de Riad.",
      it: "Un costruttore di complessi residenziali moderni nel nord di Riad.",
    },
    website: "https://cedar-realestate.example",
    mailbox: "cedar",
  },
  fourth: {
    name: {
      ar: "دار النيل للأزياء",
      en: "Nile Fashion House",
      fr: "Maison de mode Nile",
      de: "Modehaus Nile",
      es: "Casa de Moda Nile",
      it: "Casa di Moda Nile",
    },
    about: {
      ar: "علامة أزياء نسائية تبيع عبر متجرها الإلكتروني وثلاثة معارض.",
      en: "A womenswear label selling through its online shop and three boutiques.",
      fr: "Une marque de prêt-à-porter féminin vendue en ligne et dans trois boutiques.",
      de: "Ein Damenmodelabel mit Onlineshop und drei Boutiquen.",
      es: "Una marca de moda femenina que vende en su tienda online y en tres boutiques.",
      it: "Un marchio di moda donna che vende online e in tre boutique.",
    },
    website: "https://nile-fashion.example",
    mailbox: "nile",
  },
  fifth: {
    name: {
      ar: "فالكون للخدمات اللوجستية",
      en: "Falcon Logistics",
      fr: "Falcon Logistique",
      de: "Falcon Logistik",
      es: "Falcon Logística",
      it: "Falcon Logistica",
    },
    mailbox: "falcon",
  },
  signUp: {
    name: {
      ar: "حلويات الواحة",
      en: "Oasis Sweets",
      fr: "Douceurs Oasis",
      de: "Oasis Süßwaren",
      es: "Dulces Oasis",
      it: "Dolci Oasis",
    },
    email: "sweets@oasis-sweets.test",
  },
};

/** The Director's private notes on two of them. */
export const notes: SampleTexts["notes"] = {
  first: {
    ar: "يفضّل فيصل الاجتماعات صباح الأحد، والقرار النهائي عنده.",
    en: "Frank prefers Sunday morning meetings and has the final say.",
    fr: "François préfère les réunions le dimanche matin et a le dernier mot.",
    de: "Felix bevorzugt Termine am Sonntagvormittag und entscheidet letztlich.",
    es: "Fernando prefiere las reuniones los domingos por la mañana y tiene la última palabra.",
    it: "Fabio preferisce le riunioni la domenica mattina e ha l’ultima parola.",
  },
  third: {
    ar: "الميزانية الإعلانية تُعتمد شهرياً، أرسلوا التقرير قبل يوم ٢٥.",
    en: "The ad budget is approved monthly; send the report before the 25th.",
    fr: "Le budget publicitaire est validé chaque mois ; envoyez le rapport avant le 25.",
    de: "Das Werbebudget wird monatlich freigegeben; den Bericht vor dem 25. schicken.",
    es: "El presupuesto publicitario se aprueba cada mes; enviad el informe antes del día 25.",
    it: "Il budget pubblicitario si approva ogni mese; inviate il report prima del 25.",
  },
};
