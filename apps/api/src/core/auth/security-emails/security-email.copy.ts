import type { Locale } from "@cpsdesk/contracts";
import { TWO_STEP_COPY, type TwoStepEvent } from "./two-step-email.copy";

export type SecurityEvent = "newDevice" | "passwordChanged" | "emailChanged" | TwoStepEvent;

export interface EventCopy {
  subject: string;
  body: string;
  notYou: string;
}

interface SecurityCopy {
  greeting: (name: string) => string;
  when: string;
  browser: string;
  on: (browser: string, system: string) => string;
  unknownBrowser: string;
  action: string;
  footnote: string;
  events: Record<SecurityEvent, EventCopy>;
}

export const SECURITY_COPY: Record<Locale, SecurityCopy> = {
  en: {
    greeting: (name) => `Hello ${name},`,
    when: "When",
    browser: "Browser",
    on: (browser, system) => `${browser} on ${system}`,
    unknownBrowser: "Unknown browser",
    action: "Reset your password",
    footnote: "If the button doesn't work, open this address:",
    events: {
      newDevice: {
        subject: "New sign-in to your account",
        body: "Your account was signed in to on a browser it hasn't been used on before.",
        notYou:
          "If this was you, there is nothing to do. If not, reset your password now. That signs out every device.",
      },
      passwordChanged: {
        subject: "Your password was changed",
        body: "The password for your account was just changed.",
        notYou:
          "If this was you, there is nothing to do. If not, reset your password now and tell your agency.",
      },
      emailChanged: {
        subject: "Your account has a new email",
        body: "The email of your account was changed. You sign in with the new address from now on, and this one stops working.",
        notYou: "If you didn't expect this, tell your agency now.",
      },
      ...TWO_STEP_COPY.en,
    },
  },
  ar: {
    greeting: (name) => `مرحبًا ${name}،`,
    when: "الوقت",
    browser: "المتصفح",
    on: (browser, system) => `${browser} على ${system}`,
    unknownBrowser: "متصفح غير معروف",
    action: "إعادة تعيين كلمة المرور",
    footnote: "إذا لم يعمل الزر فافتح هذا العنوان:",
    events: {
      newDevice: {
        subject: "تسجيل دخول جديد إلى حسابك",
        body: "تم تسجيل الدخول إلى حسابك من متصفح لم يُستخدم معه من قبل.",
        notYou:
          "إذا كنت أنت فلا داعي لفعل شيء. وإن لم تكن أنت فأعد تعيين كلمة المرور الآن، وسيؤدي ذلك إلى تسجيل الخروج من كل الأجهزة.",
      },
      passwordChanged: {
        subject: "تم تغيير كلمة مرورك",
        body: "تم تغيير كلمة مرور حسابك للتو.",
        notYou:
          "إذا كنت أنت فلا داعي لفعل شيء. وإن لم تكن أنت فأعد تعيين كلمة المرور الآن وأخبر وكالتك.",
      },
      emailChanged: {
        subject: "لحسابك بريد إلكتروني جديد",
        body: "تم تغيير بريد حسابك. ستسجّل الدخول بالعنوان الجديد من الآن فصاعدًا، ولن يعمل هذا العنوان بعد ذلك.",
        notYou: "إذا لم تكن تتوقع ذلك فأخبر وكالتك الآن.",
      },
      ...TWO_STEP_COPY.ar,
    },
  },
  fr: {
    greeting: (name) => `Bonjour ${name},`,
    when: "Date",
    browser: "Navigateur",
    on: (browser, system) => `${browser} sur ${system}`,
    unknownBrowser: "Navigateur inconnu",
    action: "Réinitialiser le mot de passe",
    footnote: "Si le bouton ne fonctionne pas, ouvrez cette adresse :",
    events: {
      newDevice: {
        subject: "Nouvelle connexion à votre compte",
        body: "Une connexion à votre compte a eu lieu depuis un navigateur jamais utilisé auparavant.",
        notYou:
          "Si c'était vous, vous n'avez rien à faire. Sinon, réinitialisez votre mot de passe maintenant : tous les appareils seront déconnectés.",
      },
      passwordChanged: {
        subject: "Votre mot de passe a été modifié",
        body: "Le mot de passe de votre compte vient d'être modifié.",
        notYou:
          "Si c'était vous, vous n'avez rien à faire. Sinon, réinitialisez votre mot de passe maintenant et prévenez votre agence.",
      },
      emailChanged: {
        subject: "Votre compte a une nouvelle adresse e-mail",
        body: "L'adresse e-mail de votre compte a été modifiée. Vous vous connectez désormais avec la nouvelle adresse, et celle-ci ne fonctionne plus.",
        notYou: "Si vous ne vous y attendiez pas, prévenez votre agence maintenant.",
      },
      ...TWO_STEP_COPY.fr,
    },
  },
  de: {
    greeting: (name) => `Hallo ${name},`,
    when: "Zeitpunkt",
    browser: "Browser",
    on: (browser, system) => `${browser} auf ${system}`,
    unknownBrowser: "Unbekannter Browser",
    action: "Passwort zurücksetzen",
    footnote: "Falls der Button nicht funktioniert, öffnen Sie diese Adresse:",
    events: {
      newDevice: {
        subject: "Neue Anmeldung bei Ihrem Konto",
        body: "Bei Ihrem Konto gab es eine Anmeldung in einem Browser, der dafür noch nie verwendet wurde.",
        notYou:
          "Waren Sie das, müssen Sie nichts tun. Falls nicht, setzen Sie Ihr Passwort jetzt zurück. Dadurch werden alle Geräte abgemeldet.",
      },
      passwordChanged: {
        subject: "Ihr Passwort wurde geändert",
        body: "Das Passwort für Ihr Konto wurde soeben geändert.",
        notYou:
          "Waren Sie das, müssen Sie nichts tun. Falls nicht, setzen Sie Ihr Passwort jetzt zurück und informieren Sie Ihre Agentur.",
      },
      emailChanged: {
        subject: "Ihr Konto hat eine neue E-Mail-Adresse",
        body: "Die E-Mail-Adresse Ihres Kontos wurde geändert. Sie melden sich ab jetzt mit der neuen Adresse an, diese hier funktioniert nicht mehr.",
        notYou: "Wenn Sie das nicht erwartet haben, informieren Sie jetzt Ihre Agentur.",
      },
      ...TWO_STEP_COPY.de,
    },
  },
  es: {
    greeting: (name) => `Hola, ${name}:`,
    when: "Fecha",
    browser: "Navegador",
    on: (browser, system) => `${browser} en ${system}`,
    unknownBrowser: "Navegador desconocido",
    action: "Restablecer la contraseña",
    footnote: "Si el botón no funciona, abre esta dirección:",
    events: {
      newDevice: {
        subject: "Nuevo inicio de sesión en tu cuenta",
        body: "Se ha iniciado sesión en tu cuenta desde un navegador que no se había usado antes.",
        notYou:
          "Si has sido tú, no tienes que hacer nada. Si no, restablece tu contraseña ahora. Se cerrará la sesión en todos los dispositivos.",
      },
      passwordChanged: {
        subject: "Se ha cambiado tu contraseña",
        body: "La contraseña de tu cuenta se acaba de cambiar.",
        notYou:
          "Si has sido tú, no tienes que hacer nada. Si no, restablece tu contraseña ahora y avisa a tu agencia.",
      },
      emailChanged: {
        subject: "Tu cuenta tiene un correo nuevo",
        body: "Se ha cambiado el correo de tu cuenta. A partir de ahora inicias sesión con la nueva dirección y esta deja de funcionar.",
        notYou: "Si no lo esperabas, avisa ahora a tu agencia.",
      },
      ...TWO_STEP_COPY.es,
    },
  },
  it: {
    greeting: (name) => `Ciao ${name},`,
    when: "Quando",
    browser: "Browser",
    on: (browser, system) => `${browser} su ${system}`,
    unknownBrowser: "Browser sconosciuto",
    action: "Reimposta la password",
    footnote: "Se il pulsante non funziona, apri questo indirizzo:",
    events: {
      newDevice: {
        subject: "Nuovo accesso al tuo account",
        body: "È stato effettuato un accesso al tuo account da un browser mai usato prima.",
        notYou:
          "Se sei stato tu, non devi fare nulla. In caso contrario, reimposta subito la password: tutti i dispositivi verranno disconnessi.",
      },
      passwordChanged: {
        subject: "La tua password è stata cambiata",
        body: "La password del tuo account è appena stata cambiata.",
        notYou:
          "Se sei stato tu, non devi fare nulla. In caso contrario, reimposta subito la password e avvisa la tua agenzia.",
      },
      emailChanged: {
        subject: "Il tuo account ha una nuova email",
        body: "L'email del tuo account è stata cambiata. D'ora in poi accedi con il nuovo indirizzo e questo non funziona più.",
        notYou: "Se non te lo aspettavi, avvisa subito la tua agenzia.",
      },
      ...TWO_STEP_COPY.it,
    },
  },
};
