import type { SampleTexts } from "../sample-texts";

/** A law firm's clients. */
export const clients: SampleTexts["clients"] = {
  first: {
    name: {
      ar: "غصن للتطوير العقاري",
      en: "Ghusn Property Development",
      fr: "Promotion immobilière Ghusn",
      de: "Ghusn Immobilienentwicklung",
      es: "Promotora inmobiliaria Ghusn",
      it: "Sviluppo immobiliare Ghusn",
    },
    about: {
      ar: "مطوّر عقاري يبني أحياء سكنية متوسطة الحجم.",
      en: "A developer that builds mid-sized residential neighbourhoods.",
      fr: "Un promoteur qui construit des quartiers résidentiels de taille moyenne.",
      de: "Ein Bauträger für mittelgroße Wohnviertel.",
      es: "Una promotora que construye barrios residenciales de tamaño medio.",
      it: "Un’impresa che realizza quartieri residenziali di medie dimensioni.",
    },
    website: "https://ghusn-property.example",
    mailbox: "ghusn",
  },
  second: {
    name: {
      ar: "تطبيق سُلّم التعليمي",
      en: "Sullam Learning App",
      fr: "Application éducative Sullam",
      de: "Lern-App Sullam",
      es: "Aplicación educativa Sullam",
      it: "App didattica Sullam",
    },
    about: {
      ar: "شركة ناشئة لتطبيق دروس مدته خمس دقائق في اليوم.",
      en: "A startup whose app teaches children in five minutes a day.",
      fr: "Une jeune entreprise dont l’application propose cinq minutes de cours par jour.",
      de: "Ein Start-up mit einer App für fünf Minuten Lernen am Tag.",
      es: "Una empresa emergente con una aplicación de cinco minutos de clase al día.",
      it: "Una startup con un’app per imparare in cinque minuti al giorno.",
    },
    website: "https://sullam-app.example",
    mailbox: "sullam",
  },
  third: {
    name: {
      ar: "نهر للاستيراد",
      en: "Nahr Imports",
      fr: "Importations Nahr",
      de: "Nahr Importhandel",
      es: "Importaciones Nahr",
      it: "Importazioni Nahr",
    },
    about: {
      ar: "مستورد لمعدات المطابخ من أربع دول.",
      en: "An importer of kitchen equipment from four countries.",
      fr: "Un importateur d’équipements de cuisine venus de quatre pays.",
      de: "Ein Importeur von Küchengeräten aus vier Ländern.",
      es: "Una importadora de equipos de cocina de cuatro países.",
      it: "Un importatore di attrezzature da cucina da quattro paesi.",
    },
    website: "https://nahr-imports.example",
    mailbox: "nahr",
  },
  fourth: {
    name: {
      ar: "مخابز سنبل",
      en: "Sunbul Bakeries",
      fr: "Boulangeries Sunbul",
      de: "Bäckereien Sunbul",
      es: "Panaderías Sunbul",
      it: "Panifici Sunbul",
    },
    about: {
      ar: "سلسلة من تسعة مخابز تستعد لمنح الامتياز.",
      en: "A chain of nine bakeries getting ready to franchise.",
      fr: "Une chaîne de neuf boulangeries qui se prépare à la franchise.",
      de: "Eine Kette mit neun Bäckereien auf dem Weg zum Franchise.",
      es: "Una cadena de nueve panaderías que se prepara para franquiciar.",
      it: "Una catena di nove panifici che si prepara al franchising.",
    },
    website: "https://sunbul-bakeries.example",
    mailbox: "sunbul",
  },
  fifth: {
    name: {
      ar: "قوارب الشراع",
      en: "Shiraa Boats",
      fr: "Bateaux Shiraa",
      de: "Shiraa Bootsbau",
      es: "Barcos Shiraa",
      it: "Barche Shiraa",
    },
    mailbox: "shiraa",
  },
  signUp: {
    name: {
      ar: "صالات وثّاب الرياضية",
      en: "Waththab Gyms",
      fr: "Salles de sport Waththab",
      de: "Fitnessstudios Waththab",
      es: "Gimnasios Waththab",
      it: "Palestre Waththab",
    },
    email: "office@waththab-gyms.test",
  },
};

/** The Director's private notes on two of them. */
export const notes: SampleTexts["notes"] = {
  first: {
    ar: "فيصل يوقّع الأوراق صباح الإثنين فقط، جهّزوا النسخ قبلها بيوم.",
    en: "Frank only signs papers on Monday mornings. Have the copies ready the day before.",
    fr: "François ne signe que le lundi matin. Préparer les exemplaires la veille.",
    de: "Felix unterschreibt nur montagmorgens. Die Exemplare am Vortag bereitlegen.",
    es: "Fernando solo firma los lunes por la mañana. Tener las copias listas el día antes.",
    it: "Fabio firma solo il lunedì mattina. Preparare le copie il giorno prima.",
  },
  third: {
    ar: "العقود مع الموردين بلغتين، والنسخة العربية هي المعتمدة.",
    en: "Supplier contracts are in two languages, and the Arabic one prevails.",
    fr: "Les contrats fournisseurs sont en deux langues ; la version arabe fait foi.",
    de: "Lieferantenverträge sind zweisprachig, maßgeblich ist die arabische Fassung.",
    es: "Los contratos con proveedores van en dos idiomas y prevalece la versión árabe.",
    it: "I contratti con i fornitori sono in due lingue e prevale la versione araba.",
  },
};
