import type { SampleTexts } from "../sample-texts";

/** An accounting practice's clients. */
export const clients: SampleTexts["clients"] = {
  first: {
    name: {
      ar: "سواعد البناء للمقاولات",
      en: "Sawaed Contracting",
      fr: "Sawaed Construction",
      de: "Sawaed Bau",
      es: "Construcciones Sawaed",
      it: "Costruzioni Sawaed",
    },
    about: {
      ar: "شركة مقاولات تنفّذ المدارس والمستودعات بستة مواقع مفتوحة.",
      en: "A contractor building schools and warehouses, with six sites open.",
      fr: "Une entreprise de construction d’écoles et d’entrepôts, avec six chantiers en cours.",
      de: "Ein Bauunternehmen für Schulen und Lagerhallen mit sechs offenen Baustellen.",
      es: "Una constructora de escuelas y almacenes con seis obras abiertas.",
      it: "Un’impresa che costruisce scuole e magazzini, con sei cantieri aperti.",
    },
    website: "https://sawaed-contracting.example",
    mailbox: "sawaed",
  },
  second: {
    name: {
      ar: "عيادة وتين الطبية",
      en: "Wateen Medical Clinic",
      fr: "Clinique médicale Wateen",
      de: "Arztpraxis Wateen",
      es: "Clínica médica Wateen",
      it: "Clinica medica Wateen",
    },
    about: {
      ar: "عيادة عائلية بتسعة أطباء ومختبر صغير.",
      en: "A family clinic with nine doctors and a small laboratory.",
      fr: "Une clinique familiale avec neuf médecins et un petit laboratoire.",
      de: "Eine Familienpraxis mit neun Ärzten und einem kleinen Labor.",
      es: "Una clínica familiar con nueve médicos y un pequeño laboratorio.",
      it: "Una clinica per famiglie con nove medici e un piccolo laboratorio.",
    },
    website: "https://wateen-clinic.example",
    mailbox: "wateen",
  },
  third: {
    name: {
      ar: "متجر رفوف",
      en: "Rfoof Online Shop",
      fr: "Boutique en ligne Rfoof",
      de: "Onlineshop Rfoof",
      es: "Tienda en línea Rfoof",
      it: "Negozio online Rfoof",
    },
    about: {
      ar: "متجر إلكتروني للأدوات المنزلية يشحن ألف طلب في الأسبوع.",
      en: "An online shop for homeware that ships a thousand orders a week.",
      fr: "Une boutique en ligne d’articles pour la maison qui expédie mille commandes par semaine.",
      de: "Ein Onlineshop für Haushaltswaren mit tausend Bestellungen pro Woche.",
      es: "Una tienda en línea de menaje que envía mil pedidos a la semana.",
      it: "Un negozio online di articoli per la casa che spedisce mille ordini a settimana.",
    },
    website: "https://rfoof-shop.example",
    mailbox: "rfoof",
  },
  fourth: {
    name: {
      ar: "مدارس بيان الأهلية",
      en: "Bayan Private Schools",
      fr: "Écoles privées Bayan",
      de: "Privatschulen Bayan",
      es: "Colegios privados Bayan",
      it: "Scuole private Bayan",
    },
    about: {
      ar: "ثلاث مدارس أهلية بألف وثمانمئة طالب.",
      en: "Three private schools with eighteen hundred pupils.",
      fr: "Trois écoles privées et mille huit cents élèves.",
      de: "Drei Privatschulen mit achtzehnhundert Schülern.",
      es: "Tres colegios privados con mil ochocientos alumnos.",
      it: "Tre scuole private con milleottocento alunni.",
    },
    website: "https://bayan-schools.example",
    mailbox: "bayan",
  },
  fifth: {
    name: {
      ar: "شاحنات الدرب",
      en: "Darb Trucking",
      fr: "Transports Darb",
      de: "Spedition Darb",
      es: "Transportes Darb",
      it: "Autotrasporti Darb",
    },
    mailbox: "darb",
  },
  signUp: {
    name: {
      ar: "مغاسل نقاء",
      en: "Naqaa Laundries",
      fr: "Blanchisseries Naqaa",
      de: "Wäschereien Naqaa",
      es: "Lavanderías Naqaa",
      it: "Lavanderie Naqaa",
    },
    email: "office@naqaa-laundries.test",
  },
};

/** The Director's private notes on two of them. */
export const notes: SampleTexts["notes"] = {
  first: {
    ar: "فواتير المواقع تصل متأخرة دائماً، ذكّروا ريم قبل نهاية الشهر بأسبوع.",
    en: "Site invoices always arrive late. Remind Rachel a week before the month ends.",
    fr: "Les factures de chantier arrivent toujours en retard. Relancer Romane une semaine avant la fin du mois.",
    de: "Baustellenrechnungen kommen immer spät. Rebecca eine Woche vor Monatsende erinnern.",
    es: "Las facturas de obra siempre llegan tarde. Avisar a Rocío una semana antes de fin de mes.",
    it: "Le fatture di cantiere arrivano sempre in ritardo. Avvisare Rita una settimana prima della fine del mese.",
  },
  third: {
    ar: "يعمل ماجد من هاتفه، أرسلوا الأرقام في الرسالة لا في ملف.",
    en: "Matthew works from a phone. Put the figures in the message, not in a file.",
    fr: "Mathieu travaille depuis son téléphone. Mettre les chiffres dans le message, pas dans un fichier.",
    de: "Matthias arbeitet am Handy. Zahlen in die Nachricht schreiben, nicht in eine Datei.",
    es: "Manuel trabaja desde el móvil. Poned las cifras en el mensaje, no en un archivo.",
    it: "Marco lavora dal telefono. Scrivete i numeri nel messaggio, non in un file.",
  },
};
