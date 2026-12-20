import type { Locale } from "@cpsdesk/contracts";

interface DigestCopy {
  from: (name: string) => string;
  subject: (count: number) => string;
  more: (chats: number) => string;
  body: string;
  open: string;
  footnote: string;
}

/** Arabic counts: one message, two, a few, many. */
function arabicMessages(count: number): string {
  if (count === 1) return "رسالة غير مقروءة";
  if (count === 2) return "رسالتان غير مقروءتين";
  return count <= 10 ? `${count} رسائل غير مقروءة` : `${count} رسالة غير مقروءة`;
}

function arabicChats(count: number): string {
  if (count === 1) return "محادثة أخرى";
  if (count === 2) return "محادثتان أخريان";
  return count <= 10 ? `${count} محادثات أخرى` : `${count} محادثة أخرى`;
}

export const DIGEST_COPY: Record<Locale, DigestCopy> = {
  en: {
    from: (name) => "New message from \u2068" + name + "\u2069",
    subject: (n) => `You have ${n === 1 ? "an unread message" : `${n} unread messages`}`,
    more: (n) => `And ${n === 1 ? "1 more chat" : `${n} more chats`}.`,
    body: "Sign in to read and reply.",
    open: "Open Messages",
    footnote: "You can turn these emails off from Notifications on the Messages page.",
  },
  ar: {
    from: (name) => "رسالة جديدة من \u2068" + name + "\u2069",
    subject: (n) => `لديك ${arabicMessages(n)}`,
    more: (n) => `و${arabicChats(n)}.`,
    body: "سجّل الدخول لقراءتها والرد عليها.",
    open: "فتح الرسائل",
    footnote: "يمكنك إيقاف هذه الرسائل من «الإشعارات» في صفحة الرسائل.",
  },
  fr: {
    from: (name) => "Nouveau message de \u2068" + name + "\u2069",
    subject: (n) => `Vous avez ${n === 1 ? "un message non lu" : `${n} messages non lus`}`,
    more: (n) => `Et ${n === 1 ? "1 autre conversation" : `${n} autres conversations`}.`,
    body: "Connectez-vous pour lire et répondre.",
    open: "Ouvrir les messages",
    footnote: "Vous pouvez désactiver ces e-mails depuis Notifications, sur la page Messages.",
  },
  de: {
    from: (name) => "Neue Nachricht von \u2068" + name + "\u2069",
    subject: (n) =>
      `Sie haben ${n === 1 ? "eine ungelesene Nachricht" : `${n} ungelesene Nachrichten`}`,
    more: (n) => `Und ${n === 1 ? "1 weiterer Chat" : `${n} weitere Chats`}.`,
    body: "Melden Sie sich an, um zu lesen und zu antworten.",
    open: "Nachrichten öffnen",
    footnote:
      "Sie können diese E-Mails unter Benachrichtigungen auf der Seite Nachrichten abschalten.",
  },
  es: {
    from: (name) => "Nuevo mensaje de \u2068" + name + "\u2069",
    subject: (n) => `Tienes ${n === 1 ? "un mensaje sin leer" : `${n} mensajes sin leer`}`,
    more: (n) => `Y ${n === 1 ? "1 conversación más" : `${n} conversaciones más`}.`,
    body: "Inicia sesión para leer y responder.",
    open: "Abrir mensajes",
    footnote: "Puedes desactivar estos correos en Notificaciones, en la página Mensajes.",
  },
  it: {
    from: (name) => "Nuovo messaggio da \u2068" + name + "\u2069",
    subject: (n) => `Hai ${n === 1 ? "un messaggio non letto" : `${n} messaggi non letti`}`,
    more: (n) => `E ${n === 1 ? "un'altra chat" : `altre ${n} chat`}.`,
    body: "Accedi per leggere e rispondere.",
    open: "Apri i messaggi",
    footnote: "Puoi disattivare queste email da Notifiche, nella pagina Messaggi.",
  },
};
