import type { Locale } from "@cpsdesk/contracts";

type Copy = [
  title: string,
  explanation: string,
  allow: string,
  deny: string,
  signIn: string,
  returnHere: string,
];
export const consentCopy: Record<Locale, Copy> = {
  en: [
    "Connect an app",
    "This app can read your display name, agency name and approved access through whoami. It cannot change anything. Disconnecting cannot recall data already shared.",
    "Allow access",
    "Deny",
    "Sign in to CpsDesk",
    "Sign in as a staff member in the new tab, then return here and refresh.",
  ],
  ar: [
    "ربط تطبيق",
    "يمكن لهذا التطبيق قراءة اسمك المعروض واسم الوكالة والصلاحيات التي وافقت عليها عبر whoami. لا يمكنه إجراء تغييرات. قطع الاتصال لا يسترجع البيانات التي شاركتها.",
    "السماح بالوصول",
    "رفض",
    "تسجيل الدخول إلى CpsDesk",
    "سجّل الدخول بحساب موظف في علامة التبويب الجديدة، ثم عُد إلى هنا وحدّث الصفحة.",
  ],
  fr: [
    "Connecter une application",
    "Cette application peut lire votre nom affiché, le nom de votre agence et les accès approuvés via whoami. Elle ne peut rien modifier. La déconnexion ne récupère pas les données déjà partagées.",
    "Autoriser",
    "Refuser",
    "Se connecter à CpsDesk",
    "Connectez-vous avec un compte du personnel dans le nouvel onglet, puis revenez ici et actualisez la page.",
  ],
  de: [
    "App verbinden",
    "Die App kann über whoami Ihren Anzeigenamen, den Agenturnamen und die genehmigten Zugriffe lesen. Sie kann nichts ändern. Bereits geteilte Daten bleiben nach dem Trennen bei der App.",
    "Zugriff erlauben",
    "Ablehnen",
    "Bei CpsDesk anmelden",
    "Melden Sie sich im neuen Tab mit einem Mitarbeiterkonto an. Kehren Sie dann hierher zurück und laden Sie die Seite neu.",
  ],
  es: [
    "Conectar una aplicación",
    "La aplicación puede leer tu nombre visible, el nombre de tu agencia y los permisos aprobados mediante whoami. No puede hacer cambios. Desconectarla no recupera los datos compartidos.",
    "Permitir acceso",
    "Denegar",
    "Iniciar sesión en CpsDesk",
    "Entra con una cuenta del equipo en la nueva pestaña. Vuelve aquí y actualiza la página.",
  ],
  it: [
    "Collega un’app",
    "L’app può leggere il tuo nome visualizzato, il nome dell’agenzia e le autorizzazioni approvate tramite whoami. Non può fare modifiche. La disconnessione non recupera i dati già condivisi.",
    "Consenti accesso",
    "Rifiuta",
    "Accedi a CpsDesk",
    "Accedi con un account dello staff nella nuova scheda, poi torna qui e aggiorna la pagina.",
  ],
};
