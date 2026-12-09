import type { Locale, NotificationType } from "@cpsdesk/contracts";

type Params = Record<string, string | number>;
type Sentence = (p: Params, when: string) => string;

/** Keeps names and titles in their own direction inside the other language's sentence. */
const iso = (value: string | number | undefined) => `⁨${value ?? ""}⁩`;

/** Arabic counts its nouns in six forms. */
function arabicFiles(count: number): string {
  switch (new Intl.PluralRules("ar").select(count)) {
    case "one":
      return "ملف جديد بانتظارك";
    case "two":
      return "ملفان جديدان بانتظارك";
    case "few":
      return `${count} ملفات جديدة بانتظارك`;
    default:
      return `${count} ملفًا جديدًا بانتظارك`;
  }
}

const EN: Record<NotificationType, Sentence> = {
  "forms.needs_review": (p) => `${iso(p.actor)} sent ${iso(p.title)} for review`,
  "forms.released": (p) => `A new form is waiting for you: ${iso(p.title)}`,
  "forms.changed": (p) => `${iso(p.title)} was updated`,
  "forms.approved": (p) => `${iso(p.actor)} approved ${iso(p.title)}`,
  "forms.returned": (p) => `${iso(p.actor)} sent ${iso(p.title)} back with changes`,
  "forms.answered": (p) => `${iso(p.actor)} answered ${iso(p.title)}`,
  "meetings.booked": (p, w) => `${iso(p.actor)} booked ${iso(p.topic)} for ${w}`,
  "meetings.proposed": (p, w) => `${iso(p.actor)} proposed ${iso(p.topic)} for ${w}`,
  "meetings.moved": (p, w) => `${iso(p.actor)} moved ${iso(p.topic)} to ${w}`,
  "meetings.confirmed": (p, w) => `${iso(p.actor)} confirmed ${iso(p.topic)} on ${w}`,
  "meetings.declined": (p, w) => `${iso(p.actor)} declined ${iso(p.topic)} on ${w}`,
  "meetings.cancelled": (p, w) => `${iso(p.actor)} cancelled ${iso(p.topic)} on ${w}`,
  "meetings.requested": (p, w) => `${iso(p.actor)} asked for a meeting: ${iso(p.topic)}, ${w}`,
  "meetings.request_changed": (p) => `${iso(p.actor)} changed their request: ${iso(p.topic)}`,
  "meetings.withdrawn": (p) => `${iso(p.actor)} withdrew their request: ${iso(p.topic)}`,
  "meetings.picked": (p, w) => `${iso(p.actor)} booked a time: ${w}`,
  "content.awaiting_approval": (p) => `${iso(p.title)} is waiting for your approval`,
  "content.approved": (p) => `${iso(p.actor)} approved ${iso(p.title)}`,
  "content.changes_requested": (p) => `${iso(p.actor)} asked for changes to ${iso(p.title)}`,
  "projects.phase_published": (p) => `${iso(p.phase)} of ${iso(p.project)} is ready to view`,
  "projects.added_to_team": (p) => `You were added to the team of ${iso(p.project)}`,
  "files.shared": (p) =>
    p.count === 1 ? "A new file is waiting for you" : `${p.count} new files are waiting for you`,
  "leads.new": (p) => `New lead from ${iso(p.inquiry)}: ${iso(p.name)}`,
  "clients.manager_assigned": (p) => `You are now the account manager for ${iso(p.client)}`,
  "clients.sign_up_waiting": (p) => `${iso(p.name)} of ${iso(p.company)} asked to join`,
  "announcements.sent": (p) => `Announcement: ${iso(p.title)}`,
};

const AR: Record<NotificationType, Sentence> = {
  "forms.needs_review": (p) => `أرسل ${iso(p.actor)} النموذج ${iso(p.title)} للمراجعة`,
  "forms.released": (p) => `نموذج جديد بانتظارك: ${iso(p.title)}`,
  "forms.changed": (p) => `تم تحديث النموذج ${iso(p.title)}`,
  "forms.approved": (p) => `وافق ${iso(p.actor)} على النموذج ${iso(p.title)}`,
  "forms.returned": (p) => `أعاد ${iso(p.actor)} النموذج ${iso(p.title)} مع تعديلات`,
  "forms.answered": (p) => `أجاب ${iso(p.actor)} عن النموذج ${iso(p.title)}`,
  "meetings.booked": (p, w) => `حجز ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.proposed": (p, w) => `اقترح ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.moved": (p, w) => `نقل ${iso(p.actor)} اجتماع ${iso(p.topic)} إلى ${w}`,
  "meetings.confirmed": (p, w) => `أكّد ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.declined": (p, w) => `اعتذر ${iso(p.actor)} عن اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.cancelled": (p, w) => `ألغى ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.requested": (p, w) => `طلب ${iso(p.actor)} اجتماعًا: ${iso(p.topic)}، ${w}`,
  "meetings.request_changed": (p) => `عدّل ${iso(p.actor)} طلب الاجتماع: ${iso(p.topic)}`,
  "meetings.withdrawn": (p) => `سحب ${iso(p.actor)} طلب الاجتماع: ${iso(p.topic)}`,
  "meetings.picked": (p, w) => `حجز ${iso(p.actor)} موعدًا: ${w}`,
  "content.awaiting_approval": (p) => `${iso(p.title)} بانتظار موافقتك`,
  "content.approved": (p) => `وافق ${iso(p.actor)} على ${iso(p.title)}`,
  "content.changes_requested": (p) => `طلب ${iso(p.actor)} تعديلات على ${iso(p.title)}`,
  "projects.phase_published": (p) => `مرحلة ${iso(p.phase)} من ${iso(p.project)} جاهزة للعرض`,
  "projects.added_to_team": (p) => `تمت إضافتك إلى فريق ${iso(p.project)}`,
  "files.shared": (p) => arabicFiles(Number(p.count)),
  "leads.new": (p) => `عميل محتمل جديد من ${iso(p.inquiry)}: ${iso(p.name)}`,
  "clients.manager_assigned": (p) => `أصبحت مدير الحساب للعميل ${iso(p.client)}`,
  "clients.sign_up_waiting": (p) => `طلب ${iso(p.name)} من ${iso(p.company)} الانضمام`,
  "announcements.sent": (p) => `إعلان: ${iso(p.title)}`,
};

/** A meeting's time in the reader's language and the meeting's own time zone. */
function whenOf(params: Params, locale: Locale): string {
  if (typeof params.startsAt !== "string") return "";
  const format = new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: String(params.timeZone || "UTC"),
  });
  return iso(format.format(new Date(params.startsAt)));
}

/** The one line a push shows for a notice. */
export function notificationSentence(type: NotificationType, params: Params, locale: Locale) {
  const sentences = locale === "ar" ? AR : EN;
  // The type comes from a stored row: only the catalogue's own sentences are called.
  const sentence = Object.hasOwn(sentences, type) ? sentences[type] : undefined;
  return typeof sentence === "function" ? sentence(params, whenOf(params, locale)) : "";
}
