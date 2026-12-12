import type { Locale } from "@cpsdesk/contracts";

interface PasswordResetCopy {
  subject: string;
  heading: string;
  body: (name: string) => string[];
  action: string;
  footnote: (minutes: number) => string;
}

export const PASSWORD_RESET_COPY: Record<Locale, PasswordResetCopy> = {
  en: {
    subject: "Reset your password",
    heading: "Reset your password",
    body: (name) => [
      `Hello ${name},`,
      "We received a request to reset the password for your account. Use the button below to choose a new one.",
      "If you didn't ask for this, you can ignore this email. Your password stays the same.",
    ],
    action: "Choose a new password",
    footnote: (minutes) =>
      `This link works once, for ${minutes} minutes. If the button doesn't work, open this address:`,
  },
  ar: {
    subject: "إعادة تعيين كلمة المرور",
    heading: "إعادة تعيين كلمة المرور",
    body: (name) => [
      `مرحبًا ${name}،`,
      "وصلنا طلب لإعادة تعيين كلمة مرور حسابك. استخدم الزر أدناه لاختيار كلمة مرور جديدة.",
      "إذا لم تطلب ذلك فتجاهل هذه الرسالة، ولن تتغير كلمة مرورك.",
    ],
    action: "اختيار كلمة مرور جديدة",
    footnote: (minutes) =>
      `يعمل هذا الرابط مرة واحدة خلال ${minutes} دقيقة. إذا لم يعمل الزر فافتح هذا العنوان:`,
  },
  fr: {
    subject: "Réinitialisez votre mot de passe",
    heading: "Réinitialisez votre mot de passe",
    body: (name) => [
      `Bonjour ${name},`,
      "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte. Utilisez le bouton ci-dessous pour en choisir un nouveau.",
      "Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail. Votre mot de passe reste inchangé.",
    ],
    action: "Choisir un nouveau mot de passe",
    footnote: (minutes) =>
      `Ce lien n'est valable qu'une fois, pendant ${minutes} minutes. Si le bouton ne fonctionne pas, ouvrez cette adresse :`,
  },
  de: {
    subject: "Passwort zurücksetzen",
    heading: "Passwort zurücksetzen",
    body: (name) => [
      `Hallo ${name},`,
      "Wir haben eine Anfrage erhalten, das Passwort für Ihr Konto zurückzusetzen. Über den Button unten können Sie ein neues wählen.",
      "Falls Sie das nicht angefordert haben, können Sie diese E-Mail ignorieren. Ihr Passwort bleibt unverändert.",
    ],
    action: "Neues Passwort wählen",
    footnote: (minutes) =>
      `Dieser Link gilt einmalig für ${minutes} Minuten. Falls der Button nicht funktioniert, öffnen Sie diese Adresse:`,
  },
  es: {
    subject: "Restablece tu contraseña",
    heading: "Restablece tu contraseña",
    body: (name) => [
      `Hola, ${name}:`,
      "Hemos recibido una solicitud para restablecer la contraseña de tu cuenta. Usa el botón de abajo para elegir una nueva.",
      "Si no lo has solicitado, puedes ignorar este correo. Tu contraseña no cambiará.",
    ],
    action: "Elegir una nueva contraseña",
    footnote: (minutes) =>
      `Este enlace solo se puede usar una vez, durante ${minutes} minutos. Si el botón no funciona, abre esta dirección:`,
  },
  it: {
    subject: "Reimposta la password",
    heading: "Reimposta la password",
    body: (name) => [
      `Ciao ${name},`,
      "Abbiamo ricevuto una richiesta di reimpostare la password del tuo account. Usa il pulsante qui sotto per sceglierne una nuova.",
      "Se non l'hai richiesto tu, puoi ignorare questa email. La tua password resterà invariata.",
    ],
    action: "Scegli una nuova password",
    footnote: (minutes) =>
      `Questo link funziona una sola volta, per ${minutes} minuti. Se il pulsante non funziona, apri questo indirizzo:`,
  },
};
