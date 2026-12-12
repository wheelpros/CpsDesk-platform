import type { Locale } from "@cpsdesk/contracts";

interface InvitationCopy {
  subject: (agency: string) => string;
  heading: (agency: string) => string;
  body: (name: string, agency: string, inviter: string | null) => string[];
  action: string;
  footnote: (days: number) => string;
}

export const INVITATION_COPY: Record<Locale, InvitationCopy> = {
  en: {
    subject: (agency) => `You're invited to ${agency}`,
    heading: (agency) => `Join ${agency}`,
    body: (name, agency, inviter) => [
      `Hello ${name},`,
      inviter
        ? `${inviter} invited you to ${agency}'s portal. Choose a password to set up your account.`
        : `You've been invited to ${agency}'s portal. Choose a password to set up your account.`,
    ],
    action: "Set up my account",
    footnote: (days) =>
      `This invitation works once, for ${days} days. If the button doesn't work, open this address:`,
  },
  ar: {
    subject: (agency) => `دعوة للانضمام إلى ${agency}`,
    heading: (agency) => `انضم إلى ${agency}`,
    body: (name, agency, inviter) => [
      `مرحبًا ${name}،`,
      inviter
        ? `دعاك ${inviter} إلى بوابة ${agency}. اختر كلمة مرور لإعداد حسابك.`
        : `وصلتك دعوة إلى بوابة ${agency}. اختر كلمة مرور لإعداد حسابك.`,
    ],
    action: "إعداد حسابي",
    footnote: (days) =>
      `تعمل هذه الدعوة مرة واحدة خلال ${days} أيام. إذا لم يعمل الزر فافتح هذا العنوان:`,
  },
  fr: {
    subject: (agency) => `Vous êtes invité à rejoindre ${agency}`,
    heading: (agency) => `Rejoignez ${agency}`,
    body: (name, agency, inviter) => [
      `Bonjour ${name},`,
      inviter
        ? `${inviter} vous a invité sur le portail de ${agency}. Choisissez un mot de passe pour créer votre compte.`
        : `Vous avez été invité sur le portail de ${agency}. Choisissez un mot de passe pour créer votre compte.`,
    ],
    action: "Créer mon compte",
    footnote: (days) =>
      `Cette invitation n'est valable qu'une fois, pendant ${days} jours. Si le bouton ne fonctionne pas, ouvrez cette adresse :`,
  },
  de: {
    subject: (agency) => `Einladung zu ${agency}`,
    heading: (agency) => `Willkommen bei ${agency}`,
    body: (name, agency, inviter) => [
      `Hallo ${name},`,
      inviter
        ? `${inviter} hat Sie zum Portal von ${agency} eingeladen. Wählen Sie ein Passwort, um Ihr Konto einzurichten.`
        : `Sie wurden zum Portal von ${agency} eingeladen. Wählen Sie ein Passwort, um Ihr Konto einzurichten.`,
    ],
    action: "Konto einrichten",
    footnote: (days) =>
      `Diese Einladung gilt einmalig für ${days} Tage. Falls der Button nicht funktioniert, öffnen Sie diese Adresse:`,
  },
  es: {
    subject: (agency) => `Te han invitado a ${agency}`,
    heading: (agency) => `Únete a ${agency}`,
    body: (name, agency, inviter) => [
      `Hola, ${name}:`,
      inviter
        ? `${inviter} te ha invitado al portal de ${agency}. Elige una contraseña para configurar tu cuenta.`
        : `Te han invitado al portal de ${agency}. Elige una contraseña para configurar tu cuenta.`,
    ],
    action: "Configurar mi cuenta",
    footnote: (days) =>
      `Esta invitación solo se puede usar una vez, durante ${days} días. Si el botón no funciona, abre esta dirección:`,
  },
  it: {
    subject: (agency) => `Sei stato invitato su ${agency}`,
    heading: (agency) => `Unisciti a ${agency}`,
    body: (name, agency, inviter) => [
      `Ciao ${name},`,
      inviter
        ? `${inviter} ti ha invitato al portale di ${agency}. Scegli una password per configurare il tuo account.`
        : `Sei stato invitato al portale di ${agency}. Scegli una password per configurare il tuo account.`,
    ],
    action: "Configura il mio account",
    footnote: (days) =>
      `Questo invito funziona una sola volta, per ${days} giorni. Se il pulsante non funziona, apri questo indirizzo:`,
  },
};
