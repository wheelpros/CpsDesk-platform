import type { DemoText } from "../../demo-text-type";

/** The showcase meetings' topics and the client's note on their request. */
export const meetingTexts = {
  appReview: {
    ar: "مراجعة شاشات التطبيق",
    en: "App screens review",
    fr: "Revue des écrans de l’application",
    de: "Review der App-Screens",
    es: "Revisión de las pantallas de la app",
    it: "Revisione delle schermate dell’app",
  },
  menuPhotos: {
    ar: "جلسة تصوير القائمة الجديدة",
    en: "New menu photo session",
    fr: "Séance photo de la nouvelle carte",
    de: "Fotosession für die neue Speisekarte",
    es: "Sesión de fotos de la nueva carta",
    it: "Servizio fotografico del nuovo menù",
  },
  loyaltyPlan: {
    ar: "خطة برنامج الولاء",
    en: "Loyalty programme plan",
    fr: "Plan du programme de fidélité",
    de: "Planung des Treueprogramms",
    es: "Plan del programa de fidelidad",
    it: "Piano del programma fedeltà",
  },
  firstCall: {
    ar: "مكالمة تعارف",
    en: "Introductory call",
    fr: "Appel de présentation",
    de: "Kennenlerngespräch",
    es: "Llamada de presentación",
    it: "Chiamata conoscitiva",
  },
  requestNote: {
    ar: "نريد مراجعة سلة الطلب وصفحة الدفع.",
    en: "We'd like to go over the basket and checkout screens.",
    fr: "Nous aimerions revoir les écrans du panier et du paiement.",
    de: "Wir möchten die Warenkorb- und Bezahlseiten durchgehen.",
    es: "Queremos repasar las pantallas de la cesta y el pago.",
    it: "Vorremmo rivedere le schermate del carrello e del pagamento.",
  },
} satisfies Record<string, DemoText>;
