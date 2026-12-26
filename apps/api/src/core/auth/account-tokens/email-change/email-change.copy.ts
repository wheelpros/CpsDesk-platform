import type { Locale } from "@cpsdesk/contracts";

interface EmailChangeCopy {
  subject: string;
  heading: string;
  body: (name: string, agency: string) => string[];
  action: string;
  footnote: (days: number) => string;
}

export const EMAIL_CHANGE_COPY: Record<Locale, EmailChangeCopy> = {
  en: {
    subject: "Confirm your new email",
    heading: "Confirm your new email",
    body: (name, agency) => [
      `Hello ${name},`,
      `${agency} is changing the email of your account to this address. Confirm it to sign in with it from now on.`,
      "If you don't have an account there, you can ignore this email and nothing changes.",
    ],
    action: "Confirm this email",
    footnote: (days) =>
      `This link works once, for ${days} days. If the button doesn't work, open this address:`,
  },
  ar: {
    subject: "أكّد بريدك الإلكتروني الجديد",
    heading: "أكّد بريدك الإلكتروني الجديد",
    body: (name, agency) => [
      `مرحبًا ${name}،`,
      `تغيّر ${agency} بريد حسابك إلى هذا العنوان. أكّده لتسجّل الدخول به من الآن فصاعدًا.`,
      "إذا لم يكن لديك حساب هناك فتجاهل هذه الرسالة، ولن يتغير شيء.",
    ],
    action: "تأكيد هذا البريد",
    footnote: (days) =>
      `يعمل هذا الرابط مرة واحدة خلال ${days} أيام. إذا لم يعمل الزر فافتح هذا العنوان:`,
  },
  de: {
    subject: "Bestätigen Sie Ihre neue E-Mail-Adresse",
    heading: "Bestätigen Sie Ihre neue E-Mail-Adresse",
    body: (name, agency) => [
      `Hallo ${name},`,
      `${agency} ändert die E-Mail-Adresse Ihres Kontos auf diese Adresse. Bestätigen Sie sie, um sich künftig damit anzumelden.`,
      "Wenn Sie dort kein Konto haben, können Sie diese E-Mail ignorieren. Es ändert sich nichts.",
    ],
    action: "E-Mail-Adresse bestätigen",
    footnote: (days) =>
      `Dieser Link funktioniert einmal, ${days} Tage lang. Falls die Schaltfläche nicht funktioniert, öffnen Sie diese Adresse:`,
  },
  es: {
    subject: "Confirma tu nuevo correo",
    heading: "Confirma tu nuevo correo",
    body: (name, agency) => [
      `Hola, ${name}:`,
      `${agency} va a cambiar el correo de tu cuenta a esta dirección. Confírmala para iniciar sesión con ella a partir de ahora.`,
      "Si no tienes una cuenta allí, puedes ignorar este correo y no cambiará nada.",
    ],
    action: "Confirmar este correo",
    footnote: (days) =>
      `Este enlace funciona una vez, durante ${days} días. Si el botón no funciona, abre esta dirección:`,
  },
  fr: {
    subject: "Confirmez votre nouvelle adresse e-mail",
    heading: "Confirmez votre nouvelle adresse e-mail",
    body: (name, agency) => [
      `Bonjour ${name},`,
      `${agency} remplace l'adresse e-mail de votre compte par celle-ci. Confirmez-la pour vous connecter avec elle désormais.`,
      "Si vous n'avez pas de compte là-bas, ignorez cet e-mail : rien ne changera.",
    ],
    action: "Confirmer cette adresse",
    footnote: (days) =>
      `Ce lien fonctionne une seule fois, pendant ${days} jours. Si le bouton ne fonctionne pas, ouvrez cette adresse :`,
  },
  it: {
    subject: "Conferma la tua nuova email",
    heading: "Conferma la tua nuova email",
    body: (name, agency) => [
      `Ciao ${name},`,
      `${agency} sta cambiando l'email del tuo account con questo indirizzo. Confermalo per accedere con questo d'ora in poi.`,
      "Se non hai un account lì, ignora questa email: non cambierà nulla.",
    ],
    action: "Conferma questa email",
    footnote: (days) =>
      `Questo link funziona una sola volta, per ${days} giorni. Se il pulsante non funziona, apri questo indirizzo:`,
  },
};
