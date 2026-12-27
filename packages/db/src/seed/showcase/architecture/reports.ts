import type { SampleTexts } from "../sample-texts";

/** What the team reports to the Director. */
export const reports: SampleTexts["reports"] = {
  daily: {
    title: {
      ar: "التقرير اليومي: زيزفون وريحان",
      en: "Daily report: Zayzafoun and Rayhan",
      fr: "Rapport quotidien : Zayzafoun et Rayhan",
      de: "Tagesbericht: Zayzafoun und Rayhan",
      es: "Informe diario: Zayzafoun y Rayhan",
      it: "Rapporto giornaliero: Zayzafoun e Rayhan",
    },
    tasks: [
      {
        task: {
          ar: "إرسال مخطط الفصلين إلى مدارس زيزفون",
          en: "Send Zayzafoun the plan for the two classrooms",
          fr: "Envoyer à Zayzafoun le plan des deux classes",
          de: "Zayzafoun den Plan für die zwei Klassenzimmer senden",
          es: "Enviar a Zayzafoun el plano de las dos aulas",
          it: "Inviare a Zayzafoun la pianta delle due aule",
        },
        outcome: {
          ar: "أُرسل، وفيصل يعرضه على مجلس الإدارة.",
          en: "Sent; Frank is showing it to the board.",
          fr: "Envoyé ; François le présente au conseil.",
          de: "Gesendet; Felix zeigt ihn dem Vorstand.",
          es: "Enviado; Fernando lo presenta al consejo.",
          it: "Inviata; Fabio la presenta al consiglio.",
        },
      },
      {
        task: {
          ar: "عرض عينات الحجر على عائلة ريحان",
          en: "Show the Rayhan family the stone samples",
          fr: "Montrer les échantillons de pierre à la famille Rayhan",
          de: "Der Familie Rayhan die Steinmuster zeigen",
          es: "Enseñar las muestras de piedra a la familia Rayhan",
          it: "Mostrare i campioni di pietra alla famiglia Rayhan",
        },
        outcome: {
          ar: "اختاروا الحجر الفاتح من بين ثلاث عينات.",
          en: "They picked the light one out of three.",
          fr: "Ils ont choisi la plus claire des trois.",
          de: "Sie haben von drei Mustern das helle gewählt.",
          es: "Eligieron la más clara de las tres.",
          it: "Hanno scelto la più chiara delle tre.",
        },
      },
    ],
    outstanding: {
      ar: "قياسات فرع الدكّة الجديد من المالك.",
      en: "The new Dikka café's measurements from the landlord.",
      fr: "Les mesures du nouveau café Dikka, attendues du propriétaire.",
      de: "Die Maße des neuen Dikka Cafés vom Vermieter.",
      es: "Las medidas del nuevo local de Dikka, que debe enviar el propietario.",
      it: "Le misure del nuovo caffè Dikka dal proprietario.",
    },
    priorities: {
      ar: "حجز موعد المهندس الإنشائي لموقع المدرسة.",
      en: "Book the structural engineer for the school site.",
      fr: "Réserver l’ingénieur structure pour le terrain de l’école.",
      de: "Die Tragwerksplanung für das Schulgrundstück buchen.",
      es: "Reservar al ingeniero estructural para el terreno del colegio.",
      it: "Prenotare l’ingegnere strutturista per il sito della scuola.",
    },
  },
  checks: {
    title: {
      ar: "فحص رسومات بهو الساقية",
      en: "Saqiya lobby drawing checks",
      fr: "Contrôle des plans du hall Saqiya",
      de: "Planprüfung für die Saqiya Lobby",
      es: "Comprobación de planos del vestíbulo Saqiya",
      it: "Controlli sui disegni della hall Saqiya",
    },
    tasks: [
      {
        task: {
          ar: "مطابقة مخطط الإضاءة مع التكييف",
          en: "Check the lighting against the air conditioning",
          fr: "Comparer l’éclairage et la climatisation",
          de: "Beleuchtung mit der Klimaanlage abgleichen",
          es: "Cotejar la iluminación con la climatización",
          it: "Confrontare le luci con la climatizzazione",
        },
        outcome: {
          ar: "نقلنا وحدتين كانتا فوق فتحة تهوية.",
          en: "Two lights sat over a vent; we've moved them.",
          fr: "Deux luminaires étaient devant une bouche d’air ; ils sont déplacés.",
          de: "Zwei Leuchten lagen über einem Luftauslass und wurden versetzt.",
          es: "Dos luces estaban sobre una rejilla; las hemos movido.",
          it: "Due luci erano sopra una bocchetta; le abbiamo spostate.",
        },
      },
      {
        task: {
          ar: "مراجعة مخارج الطوارئ أثناء العمل",
          en: "Review the emergency exits during the works",
          fr: "Vérifier les issues de secours pendant les travaux",
          de: "Notausgänge während der Bauarbeiten prüfen",
          es: "Revisar las salidas de emergencia durante la obra",
          it: "Verificare le uscite di emergenza durante i lavori",
        },
        outcome: {
          ar: "المخرج الجانبي يبقى مفتوحاً طوال الوقت.",
          en: "The side exit stays open at all times.",
          fr: "L’issue latérale reste ouverte en permanence.",
          de: "Der Seitenausgang bleibt immer offen.",
          es: "La salida lateral permanece siempre abierta.",
          it: "L’uscita laterale resta sempre aperta.",
        },
      },
    ],
    challenge: {
      ar: "لا توجد مخططات أصلية للمبنى القديم.",
      en: "There are no original drawings of the old building.",
      fr: "Il n’existe aucun plan d’origine du vieux bâtiment.",
      de: "Vom alten Gebäude gibt es keine Originalpläne.",
      es: "No existen planos originales del edificio antiguo.",
      it: "Non esistono disegni originali del vecchio edificio.",
    },
    feedback: {
      ar: "أضيفوا مساراً مؤقتاً للكراسي المتحركة.",
      en: "Add a temporary route for wheelchairs.",
      fr: "Ajoutez un passage provisoire pour les fauteuils roulants.",
      de: "Bitte einen vorübergehenden Weg für Rollstühle ergänzen.",
      es: "Añadid un recorrido provisional para sillas de ruedas.",
      it: "Aggiungete un percorso provvisorio per le sedie a rotelle.",
    },
  },
  budgetsOutcome: {
    ar: "اعتُمدت أربع ميزانيات من خمس، وفلك يرد الأحد.",
    en: "Four of five agreed; Falak replies on Sunday.",
    fr: "Quatre sur cinq validés ; Falak répond dimanche.",
    de: "Vier von fünf bestätigt; Falak antwortet am Sonntag.",
    es: "Cuatro de cinco acordados; Falak responde el domingo.",
    it: "Quattro su cinque approvati; Falak risponde domenica.",
  },
  hiring: {
    task: {
      ar: "مقابلة مرشحين لوظيفة مهندس معماري",
      en: "Interview candidates for the architect role",
      fr: "Rencontrer des candidats au poste d’architecte",
      de: "Bewerbungsgespräche für die Architekturstelle führen",
      es: "Entrevistar candidatos para el puesto de arquitecto",
      it: "Colloqui per il ruolo di architetto",
    },
    outcome: {
      ar: "قابلنا خمسة، وطلبنا أعمال اثنين منهم.",
      en: "Met five, and asked two for their portfolios.",
      fr: "Cinq rencontrés, et deux portfolios demandés.",
      de: "Fünf getroffen und von zwei Arbeitsproben angefordert.",
      es: "Hemos visto a cinco y pedido el portafolio a dos.",
      it: "Incontrati cinque, e chiesto il portfolio a due.",
    },
  },
};
