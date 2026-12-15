import type { Locale } from "@cpsdesk/contracts";

type Copy = {
  title: string;
  appDomain: string;
  explanation: string;
  disclosure: string;
  allow: string;
  deny: string;
  blocked: string;
};
export const consentCopy: Record<Locale, Copy> = {
  en: {
    appDomain: "App domain",
    title: "Connect an app",
    explanation:
      "This app can read your display name, agency name and approved access through whoami. It cannot change anything.",
    disclosure: "Disconnecting cannot recall data already shared.",
    allow: "Allow access",
    deny: "Deny",
    blocked: "Your Director has not allowed this app. Ask them to turn it on in Settings.",
  },
  ar: {
    appDomain: "نطاق التطبيق",
    title: "ربط تطبيق",
    explanation:
      "يمكن لهذا التطبيق قراءة اسمك المعروض واسم الشركة والصلاحيات التي وافقت عليها عبر whoami. لا يمكنه إجراء تغييرات.",
    disclosure: "قطع الاتصال لا يسترجع البيانات التي شاركتها.",
    allow: "السماح بالوصول",
    deny: "رفض",
    blocked: "لم يسمح المدير بهذا التطبيق. اطلب منه تفعيله من الإعدادات.",
  },
  fr: {
    appDomain: "Domaine de l’application",
    title: "Connecter une application",
    explanation:
      "Cette application peut lire votre nom affiché, le nom de votre agence et les accès approuvés via whoami. Elle ne peut rien modifier.",
    disclosure: "La déconnexion ne récupère pas les données déjà partagées.",
    allow: "Autoriser",
    deny: "Refuser",
    blocked:
      "Votre directeur n’a pas autorisé cette application. Demandez-lui de l’activer dans les paramètres.",
  },
  de: {
    appDomain: "App-Domain",
    title: "App verbinden",
    explanation:
      "Die App kann über whoami Ihren Anzeigenamen, den Agenturnamen und die genehmigten Zugriffe lesen. Sie kann nichts ändern.",
    disclosure: "Bereits geteilte Daten bleiben nach dem Trennen bei der App.",
    allow: "Zugriff erlauben",
    deny: "Ablehnen",
    blocked:
      "Die Geschäftsführung hat diese App nicht freigegeben. Bitten Sie dort um die Freigabe in den Einstellungen.",
  },
  es: {
    appDomain: "Dominio de la aplicación",
    title: "Conectar una aplicación",
    explanation:
      "La aplicación puede leer tu nombre visible, el nombre de tu agencia y los permisos aprobados mediante whoami. No puede hacer cambios.",
    disclosure: "Desconectarla no recupera los datos compartidos.",
    allow: "Permitir acceso",
    deny: "Denegar",
    blocked: "Tu director no ha autorizado esta aplicación. Pídele que la active en Ajustes.",
  },
  it: {
    appDomain: "Dominio dell’app",
    title: "Collega un’app",
    explanation:
      "L’app può leggere il tuo nome visualizzato, il nome dell’agenzia e le autorizzazioni approvate tramite whoami. Non può fare modifiche.",
    disclosure: "La disconnessione non recupera i dati già condivisi.",
    allow: "Consenti accesso",
    deny: "Rifiuta",
    blocked:
      "Il tuo direttore non ha autorizzato questa app. Chiedigli di attivarla nelle Impostazioni.",
  },
};
