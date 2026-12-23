import type { Locale } from "@cpsdesk/contracts";
import type { EventCopy } from "./security-email.copy";

export type TwoStepEvent =
  "twoStepSetUp" | "twoStepReset" | "recoveryCodeUsed" | "recoveryCodesRenewed";

export const TWO_STEP_COPY: Record<Locale, Record<TwoStepEvent, EventCopy>> = {
  en: {
    twoStepSetUp: {
      subject: "Two-step sign-in was set up",
      body: "Your account now asks for a code when you sign in on a new browser.",
      notYou:
        "If this was you, there is nothing to do. If not, reset your password now and tell your agency.",
    },
    twoStepReset: {
      subject: "Two-step sign-in was reset",
      body: "Two-step sign-in on your account was reset, and every device was signed out. You set it up again the next time you sign in.",
      notYou: "If you didn't ask for this, tell your agency now.",
    },
    recoveryCodeUsed: {
      subject: "A recovery code was used",
      body: "Someone signed in to your account, or changed its two-step sign-in, with one of your recovery codes. That code no longer works.",
      notYou:
        "If this was you, there is nothing to do. If not, reset your password now and tell your agency.",
    },
    recoveryCodesRenewed: {
      subject: "New recovery codes were made",
      body: "Your account has new recovery codes. The old ones no longer work.",
      notYou:
        "If this was you, there is nothing to do. If not, reset your password now and tell your agency.",
    },
  },
  ar: {
    twoStepSetUp: {
      subject: "تم إعداد التحقق بخطوتين",
      body: "سيطلب حسابك من الآن رمزًا عند تسجيل الدخول من متصفح جديد.",
      notYou:
        "إذا كنت أنت فلا داعي لفعل شيء. وإن لم تكن أنت فأعد تعيين كلمة المرور الآن وأخبر وكالتك.",
    },
    twoStepReset: {
      subject: "تمت إعادة ضبط التحقق بخطوتين",
      body: "أُعيد ضبط التحقق بخطوتين في حسابك وسُجّل الخروج من كل الأجهزة. ستُعدّه من جديد في المرة القادمة التي تسجّل فيها الدخول.",
      notYou: "إذا لم تطلب ذلك فأبلغ وكالتك الآن.",
    },
    recoveryCodeUsed: {
      subject: "تم استخدام رمز استرداد",
      body: "استُخدم أحد رموز الاسترداد لتسجيل الدخول إلى حسابك أو لتغيير إعدادات التحقق بخطوتين. لم يعد هذا الرمز يعمل.",
      notYou:
        "إذا كنت أنت فلا داعي لفعل شيء. وإن لم تكن أنت فأعد تعيين كلمة المرور الآن وأخبر وكالتك.",
    },
    recoveryCodesRenewed: {
      subject: "تم إنشاء رموز استرداد جديدة",
      body: "لحسابك رموز استرداد جديدة، ولم تعد الرموز القديمة تعمل.",
      notYou:
        "إذا كنت أنت فلا داعي لفعل شيء. وإن لم تكن أنت فأعد تعيين كلمة المرور الآن وأخبر وكالتك.",
    },
  },
  fr: {
    twoStepSetUp: {
      subject: "La connexion en deux étapes est activée",
      body: "Votre compte demande désormais un code lorsque vous vous connectez depuis un nouveau navigateur.",
      notYou:
        "Si c'était vous, vous n'avez rien à faire. Sinon, réinitialisez votre mot de passe maintenant et prévenez votre agence.",
    },
    twoStepReset: {
      subject: "La connexion en deux étapes a été réinitialisée",
      body: "La connexion en deux étapes de votre compte a été réinitialisée et tous les appareils ont été déconnectés. Vous la configurerez à nouveau à votre prochaine connexion.",
      notYou: "Si vous ne l'avez pas demandé, prévenez votre agence dès maintenant.",
    },
    recoveryCodeUsed: {
      subject: "Un code de récupération a été utilisé",
      body: "L'un de vos codes de récupération a servi à se connecter à votre compte ou à modifier sa connexion en deux étapes. Ce code ne fonctionne plus.",
      notYou:
        "Si c'était vous, vous n'avez rien à faire. Sinon, réinitialisez votre mot de passe maintenant et prévenez votre agence.",
    },
    recoveryCodesRenewed: {
      subject: "De nouveaux codes de récupération ont été créés",
      body: "Votre compte a de nouveaux codes de récupération. Les anciens ne fonctionnent plus.",
      notYou:
        "Si c'était vous, vous n'avez rien à faire. Sinon, réinitialisez votre mot de passe maintenant et prévenez votre agence.",
    },
  },
  de: {
    twoStepSetUp: {
      subject: "Die Anmeldung in zwei Schritten wurde eingerichtet",
      body: "Ihr Konto fragt ab jetzt nach einem Code, wenn Sie sich in einem neuen Browser anmelden.",
      notYou:
        "Waren Sie das, müssen Sie nichts tun. Falls nicht, setzen Sie Ihr Passwort jetzt zurück und informieren Sie Ihre Agentur.",
    },
    twoStepReset: {
      subject: "Die Anmeldung in zwei Schritten wurde zurückgesetzt",
      body: "Die Anmeldung in zwei Schritten wurde für Ihr Konto zurückgesetzt, und alle Geräte wurden abgemeldet. Sie richten sie bei der nächsten Anmeldung neu ein.",
      notYou: "Wenn Sie nicht darum gebeten haben, informieren Sie jetzt Ihre Agentur.",
    },
    recoveryCodeUsed: {
      subject: "Ein Wiederherstellungscode wurde verwendet",
      body: "Mit einem Ihrer Wiederherstellungscodes wurde Ihr Konto angemeldet oder die Anmeldung in zwei Schritten geändert. Dieser Code funktioniert nicht mehr.",
      notYou:
        "Waren Sie das, müssen Sie nichts tun. Falls nicht, setzen Sie Ihr Passwort jetzt zurück und informieren Sie Ihre Agentur.",
    },
    recoveryCodesRenewed: {
      subject: "Neue Wiederherstellungscodes wurden erstellt",
      body: "Ihr Konto hat neue Wiederherstellungscodes. Die alten funktionieren nicht mehr.",
      notYou:
        "Waren Sie das, müssen Sie nichts tun. Falls nicht, setzen Sie Ihr Passwort jetzt zurück und informieren Sie Ihre Agentur.",
    },
  },
  es: {
    twoStepSetUp: {
      subject: "Se ha configurado la verificación en dos pasos",
      body: "A partir de ahora, tu cuenta pedirá un código cuando inicies sesión en un navegador nuevo.",
      notYou:
        "Si has sido tú, no tienes que hacer nada. Si no, restablece tu contraseña ahora y avisa a tu agencia.",
    },
    twoStepReset: {
      subject: "Se ha restablecido la verificación en dos pasos",
      body: "Se ha restablecido la verificación en dos pasos de tu cuenta y se ha cerrado la sesión en todos los dispositivos. La configurarás de nuevo la próxima vez que inicies sesión.",
      notYou: "Si no lo has pedido, avisa a tu agencia ahora.",
    },
    recoveryCodeUsed: {
      subject: "Se ha usado un código de recuperación",
      body: "Se ha usado uno de tus códigos de recuperación para iniciar sesión en tu cuenta o cambiar la verificación en dos pasos. Ese código ya no funciona.",
      notYou:
        "Si has sido tú, no tienes que hacer nada. Si no, restablece tu contraseña ahora y avisa a tu agencia.",
    },
    recoveryCodesRenewed: {
      subject: "Se han creado nuevos códigos de recuperación",
      body: "Tu cuenta tiene nuevos códigos de recuperación. Los anteriores ya no funcionan.",
      notYou:
        "Si has sido tú, no tienes que hacer nada. Si no, restablece tu contraseña ahora y avisa a tu agencia.",
    },
  },
  it: {
    twoStepSetUp: {
      subject: "La verifica in due passaggi è stata configurata",
      body: "Da ora il tuo account chiede un codice quando accedi da un nuovo browser.",
      notYou:
        "Se sei stato tu, non devi fare nulla. In caso contrario, reimposta subito la password e avvisa la tua agenzia.",
    },
    twoStepReset: {
      subject: "La verifica in due passaggi è stata reimpostata",
      body: "La verifica in due passaggi del tuo account è stata reimpostata e tutti i dispositivi sono stati disconnessi. La configurerai di nuovo al prossimo accesso.",
      notYou: "Se non l'hai chiesto, avvisa subito la tua agenzia.",
    },
    recoveryCodeUsed: {
      subject: "È stato usato un codice di recupero",
      body: "Uno dei tuoi codici di recupero è stato usato per accedere al tuo account o per modificare la verifica in due passaggi. Quel codice non funziona più.",
      notYou:
        "Se sei stato tu, non devi fare nulla. In caso contrario, reimposta subito la password e avvisa la tua agenzia.",
    },
    recoveryCodesRenewed: {
      subject: "Sono stati creati nuovi codici di recupero",
      body: "Il tuo account ha nuovi codici di recupero. Quelli precedenti non funzionano più.",
      notYou:
        "Se sei stato tu, non devi fare nulla. In caso contrario, reimposta subito la password e avvisa la tua agenzia.",
    },
  },
};
