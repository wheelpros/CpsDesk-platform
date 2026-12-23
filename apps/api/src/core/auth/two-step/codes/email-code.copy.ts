import type { Locale } from "@cpsdesk/contracts";

interface EmailCodeCopy {
  subject: string;
  body: (name: string) => string[];
  notYou: string;
  footnote: (minutes: number) => string;
}

export const EMAIL_CODE_COPY: Record<Locale, EmailCodeCopy> = {
  en: {
    subject: "Your sign-in code",
    body: (name) => [`Hello ${name},`, "Enter this code to finish signing in:"],
    notYou:
      "Never share this code. If you weren't signing in, someone knows your password: change it now.",
    footnote: (minutes) => `The code works once, for ${minutes} minutes.`,
  },
  ar: {
    subject: "رمز تسجيل الدخول",
    body: (name) => [`مرحبًا ${name}،`, "أدخل هذا الرمز لإكمال تسجيل الدخول:"],
    notYou:
      "لا تشارك هذا الرمز مع أحد. وإذا لم تكن تحاول تسجيل الدخول فهناك من يعرف كلمة مرورك، لذا غيّرها الآن.",
    footnote: (minutes) => `يعمل الرمز مرة واحدة خلال ${minutes} دقائق.`,
  },
  fr: {
    subject: "Votre code de connexion",
    body: (name) => [`Bonjour ${name},`, "Saisissez ce code pour terminer la connexion :"],
    notYou:
      "Ne communiquez jamais ce code. Si vous n'étiez pas en train de vous connecter, quelqu'un connaît votre mot de passe : changez-le maintenant.",
    footnote: (minutes) => `Le code fonctionne une seule fois, pendant ${minutes} minutes.`,
  },
  de: {
    subject: "Ihr Anmeldecode",
    body: (name) => [
      `Hallo ${name},`,
      "Geben Sie diesen Code ein, um die Anmeldung abzuschließen:",
    ],
    notYou:
      "Geben Sie diesen Code niemals weiter. Wenn Sie sich nicht gerade anmelden, kennt jemand Ihr Passwort: Ändern Sie es jetzt.",
    footnote: (minutes) => `Der Code funktioniert einmal, ${minutes} Minuten lang.`,
  },
  es: {
    subject: "Tu código de inicio de sesión",
    body: (name) => [`Hola, ${name}:`, "Introduce este código para terminar de iniciar sesión:"],
    notYou:
      "No compartas nunca este código. Si no estabas iniciando sesión, alguien conoce tu contraseña: cámbiala ahora.",
    footnote: (minutes) => `El código funciona una sola vez, durante ${minutes} minutos.`,
  },
  it: {
    subject: "Il tuo codice di accesso",
    body: (name) => [`Ciao ${name},`, "Inserisci questo codice per completare l'accesso:"],
    notYou:
      "Non condividere mai questo codice. Se non stavi effettuando l'accesso, qualcuno conosce la tua password: cambiala subito.",
    footnote: (minutes) => `Il codice funziona una sola volta, per ${minutes} minuti.`,
  },
};
