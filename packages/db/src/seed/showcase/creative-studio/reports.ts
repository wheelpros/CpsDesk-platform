import type { SampleTexts } from "../sample-texts";

/** What the team reports to the Director. */
export const reports: SampleTexts["reports"] = {
  daily: {
    title: {
      ar: "التقرير اليومي: المداد وسُمرة",
      en: "Daily report: Midad and Sumra",
      fr: "Rapport quotidien : Midad et Sumra",
      de: "Tagesbericht: Midad und Sumra",
      es: "Informe diario: Midad y Sumra",
      it: "Rapporto giornaliero: Midad e Sumra",
    },
    tasks: [
      {
        task: {
          ar: "إرسال الأغلفة الأربعة الأولى إلى دار المداد",
          en: "Send the first four covers to Midad Publishing House",
          fr: "Envoyer les quatre premières couvertures aux Éditions Midad",
          de: "Die ersten vier Umschläge an den Midad Verlag senden",
          es: "Enviar las cuatro primeras cubiertas a Editorial Midad",
          it: "Inviare le prime quattro copertine a Casa editrice Midad",
        },
        outcome: {
          ar: "أُرسلت، ووافقت ريم على ثلاثة منها.",
          en: "Sent; Rachel approved three of them.",
          fr: "Envoyées ; Romane en a validé trois.",
          de: "Gesendet; Rebecca hat drei davon freigegeben.",
          es: "Enviadas; Rocío ha aprobado tres.",
          it: "Inviate; Rita ne ha approvate tre.",
        },
      },
      {
        task: {
          ar: "تجهيز عرض التغليف لمحمصة سُمرة",
          en: "Prepare the packaging presentation for Sumra Coffee Roasters",
          fr: "Préparer la présentation des emballages pour la Torréfaction Sumra",
          de: "Die Verpackungspräsentation für die Kaffeerösterei Sumra vorbereiten",
          es: "Preparar la presentación de envases para Tostadores Sumra",
          it: "Preparare la presentazione delle confezioni per Torrefazione Sumra",
        },
        outcome: {
          ar: "جاهز، وتجدونه في مجلد عروض التصميم.",
          en: "Ready, in the design presentations folder.",
          fr: "Prête, dans le dossier des présentations de design.",
          de: "Fertig, im Ordner Designpräsentationen.",
          es: "Lista, en la carpeta de presentaciones de diseño.",
          it: "Pronta, nella cartella delle presentazioni di progetto.",
        },
      },
    ],
    outstanding: {
      ar: "موعد تجربة طباعة ملصقات مهرجان ليالي النغم.",
      en: "A date for the Naghm Music Festival test print.",
      fr: "La date du tirage d’essai pour le Festival de musique Naghm.",
      de: "Ein Termin für den Probedruck des Naghm Musikfestivals.",
      es: "La fecha de la prueba de impresión del Festival de música Naghm.",
      it: "La data della stampa di prova per il Festival musicale Naghm.",
    },
    priorities: {
      ar: "حجز المطبعة ليوم الخميس صباح الغد.",
      en: "Book the printer for Thursday, first thing tomorrow.",
      fr: "Réserver l’imprimeur pour jeudi, demain à la première heure.",
      de: "Gleich morgen früh die Druckerei für Donnerstag buchen.",
      es: "Reservar la imprenta para el jueves, mañana a primera hora.",
      it: "Prenotare la tipografia per giovedì, domani mattina presto.",
    },
  },
  checks: {
    title: {
      ar: "مراجعة لوحات معرض اللؤلؤ",
      en: "Pearl exhibition panel checks",
      fr: "Contrôle des panneaux de l’exposition sur la perle",
      de: "Prüfung der Tafeln für die Perlenausstellung",
      es: "Revisión de los paneles de la exposición de la perla",
      it: "Controllo dei pannelli della mostra sulle perle",
    },
    tasks: [
      {
        task: {
          ar: "اختبار قراءة اللوحات من مترين",
          en: "Test reading the panels from two metres",
          fr: "Tester la lecture des panneaux à deux mètres",
          de: "Lesbarkeit der Tafeln aus zwei Metern testen",
          es: "Probar la lectura de los paneles a dos metros",
          it: "Provare la lettura dei pannelli da due metri",
        },
        outcome: {
          ar: "كلها مقروءة بعد تكبير خط التواريخ.",
          en: "All readable once the dates were made larger.",
          fr: "Tous lisibles une fois les dates agrandies.",
          de: "Alle lesbar, nachdem die Jahreszahlen vergrößert wurden.",
          es: "Todos legibles tras ampliar las fechas.",
          it: "Tutti leggibili dopo aver ingrandito le date.",
        },
      },
      {
        task: {
          ar: "مطابقة أرقام القطع مع قائمة المتحف",
          en: "Match the object numbers with the museum's list",
          fr: "Vérifier les numéros des objets avec la liste du musée",
          de: "Objektnummern mit der Liste des Museums abgleichen",
          es: "Cotejar los números de las piezas con la lista del museo",
          it: "Confrontare i numeri degli oggetti con l’elenco del museo",
        },
        outcome: {
          ar: "تطابقت أرقام القاعات الثلاث الأولى.",
          en: "The first three rooms match.",
          fr: "Les trois premières salles correspondent.",
          de: "Die ersten drei Räume stimmen überein.",
          es: "Las tres primeras salas coinciden.",
          it: "Le prime tre sale corrispondono.",
        },
      },
    ],
    challenge: {
      ar: "قائمة المتحف تتغير كل أسبوع.",
      en: "The museum's list changes every week.",
      fr: "La liste du musée change chaque semaine.",
      de: "Die Liste des Museums ändert sich jede Woche.",
      es: "La lista del museo cambia cada semana.",
      it: "L’elenco del museo cambia ogni settimana.",
    },
    feedback: {
      ar: "أكمل القاعة الرابعة أيضاً، ففيها أكثر القطع.",
      en: "Finish the fourth room too; it holds the most objects.",
      fr: "Terminez aussi la quatrième salle : c’est elle qui compte le plus d’objets.",
      de: "Bitte auch den vierten Raum abschließen; dort stehen die meisten Objekte.",
      es: "Termina también la cuarta sala; es la que más piezas tiene.",
      it: "Completa anche la quarta sala: è quella con più oggetti.",
    },
  },
  budgetsOutcome: {
    ar: "اعتُمدت أربع ميزانيات من خمس، وسنديان ترد الأحد.",
    en: "Four of five agreed; Sindyan replies on Sunday.",
    fr: "Quatre sur cinq validés ; Sindyan répond dimanche.",
    de: "Vier von fünf bestätigt; Sindyan antwortet am Sonntag.",
    es: "Cuatro de cinco acordados; Sindyan responde el domingo.",
    it: "Quattro su cinque approvati; Sindyan risponde domenica.",
  },
  hiring: {
    task: {
      ar: "مقابلة مرشحين لوظيفة رسّام",
      en: "Interview candidates for the illustrator role",
      fr: "Rencontrer des candidats au poste d’illustrateur",
      de: "Bewerbungsgespräche für die Illustrationsstelle führen",
      es: "Entrevistar candidatos para el puesto de ilustrador",
      it: "Colloqui per il ruolo di illustratore",
    },
    outcome: {
      ar: "قابلنا أربعة، وسنطلب تجربة رسم من اثنين.",
      en: "Met four; two will do a trial drawing.",
      fr: "Quatre rencontrés ; deux feront un dessin d’essai.",
      de: "Vier getroffen; zwei zeichnen eine Probearbeit.",
      es: "Hemos visto a cuatro; dos harán un dibujo de prueba.",
      it: "Incontrati quattro; due faranno un disegno di prova.",
    },
  },
};
