import type { SampleTexts } from "../sample-texts";

/** An architecture and engineering firm's clients. */
export const clients: SampleTexts["clients"] = {
  first: {
    name: {
      ar: "مدارس زيزفون",
      en: "Zayzafoun Schools",
      fr: "Écoles Zayzafoun",
      de: "Zayzafoun Schulen",
      es: "Colegios Zayzafoun",
      it: "Scuole Zayzafoun",
    },
    about: {
      ar: "تدير أربع مدارس وتبني الخامسة شمال المدينة.",
      en: "Runs four schools and is building a fifth in the north of the city.",
      fr: "Gère quatre écoles et en construit une cinquième au nord de la ville.",
      de: "Betreibt vier Schulen und baut eine fünfte im Norden der Stadt.",
      es: "Gestiona cuatro colegios y construye el quinto en el norte de la ciudad.",
      it: "Gestisce quattro scuole e ne costruisce una quinta a nord della città.",
    },
    website: "https://zayzafoun-schools.example",
    mailbox: "zayzafoun",
  },
  second: {
    name: {
      ar: "فيلا ريحان",
      en: "Rayhan Family Villa",
      fr: "Villa de la famille Rayhan",
      de: "Villa der Familie Rayhan",
      es: "Villa de la familia Rayhan",
      it: "Villa della famiglia Rayhan",
    },
    about: {
      ar: "عائلة من خمسة أفراد تبني بيتها الأول.",
      en: "A family of five building their first home.",
      fr: "Une famille de cinq personnes qui construit sa première maison.",
      de: "Eine fünfköpfige Familie baut ihr erstes Haus.",
      es: "Una familia de cinco personas que construye su primera casa.",
      it: "Una famiglia di cinque persone che costruisce la sua prima casa.",
    },
    website: "https://rayhan-villa.example",
    mailbox: "rayhan",
  },
  third: {
    name: {
      ar: "فندق الساقية",
      en: "Saqiya Hotel",
      fr: "Hôtel Saqiya",
      de: "Hotel Saqiya",
      es: "Hotel La Saqiya",
      it: "Albergo Saqiya",
    },
    about: {
      ar: "فندق من ثمانين غرفة في مبنى عمره أربعون عاماً.",
      en: "An eighty-room hotel in a forty-year-old building.",
      fr: "Un hôtel de quatre-vingts chambres dans un bâtiment de quarante ans.",
      de: "Ein Hotel mit achtzig Zimmern in einem vierzig Jahre alten Gebäude.",
      es: "Un hotel de ochenta habitaciones en un edificio de cuarenta años.",
      it: "Un hotel di ottanta camere in un edificio di quarant’anni.",
    },
    website: "https://saqiya-hotel.example",
    mailbox: "saqiya",
  },
  fourth: {
    name: {
      ar: "مقاهي الدكّة",
      en: "Dikka Cafés",
      fr: "Cafés Dikka",
      de: "Dikka Kaffeehäuser",
      es: "Cafeterías Dikka",
      it: "Caffetterie Dikka",
    },
    about: {
      ar: "سبعة مقاهٍ صغيرة تفتح فرعاً كل ثلاثة أشهر.",
      en: "Seven small cafés, with a new one every three months.",
      fr: "Sept petits cafés, et un nouveau tous les trois mois.",
      de: "Sieben kleine Cafés und alle drei Monate ein neues.",
      es: "Siete cafeterías pequeñas y una nueva cada tres meses.",
      it: "Sette piccoli caffè e uno nuovo ogni tre mesi.",
    },
    website: "https://dikka-cafes.example",
    mailbox: "dikka",
  },
  fifth: {
    name: {
      ar: "مركز فلك العلمي",
      en: "Falak Science Centre",
      fr: "Centre scientifique Falak",
      de: "Wissenschaftszentrum Falak",
      es: "Centro de ciencias Falak",
      it: "Centro scientifico Falak",
    },
    mailbox: "falak",
  },
  signUp: {
    name: {
      ar: "منتجع كثيب الصحراوي",
      en: "Katheeb Desert Resort",
      fr: "Complexe hôtelier Katheeb",
      de: "Wüstenresort Katheeb",
      es: "Complejo turístico Katheeb",
      it: "Resort nel deserto Katheeb",
    },
    email: "office@katheeb-resort.test",
  },
};

/** The Director's private notes on two of them. */
export const notes: SampleTexts["notes"] = {
  first: {
    ar: "كل تغيير في المخططات يحتاج إلى موافقة فيصل كتابةً قبل أن يصل إلى المقاول.",
    en: "Every change to the drawings needs Frank's written approval before it reaches the contractor.",
    fr: "Toute modification des plans exige l’accord écrit de François avant d’arriver au constructeur.",
    de: "Jede Planänderung braucht Felix’ schriftliche Freigabe, bevor sie an die Baufirma geht.",
    es: "Todo cambio en los planos necesita la aprobación escrita de Fernando antes de llegar al contratista.",
    it: "Ogni modifica ai disegni richiede l’approvazione scritta di Fabio prima di arrivare all’impresa.",
  },
  third: {
    ar: "الأعمال المزعجة بعد الحادية عشرة صباحاً فقط، فالضيوف نائمون.",
    en: "Noisy work only after eleven in the morning, because guests are asleep.",
    fr: "Travaux bruyants seulement après onze heures : les clients dorment.",
    de: "Laute Arbeiten erst nach elf Uhr, weil die Gäste schlafen.",
    es: "Trabajos ruidosos solo después de las once, porque los huéspedes duermen.",
    it: "Lavori rumorosi solo dopo le undici, perché gli ospiti dormono.",
  },
};
