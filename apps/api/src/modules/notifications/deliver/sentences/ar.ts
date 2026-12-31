import { iso, type Sentences } from "./sentence";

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

export const ar: Sentences = {
  "forms.needs_review": (p) => `أرسل ${iso(p.actor)} النموذج ${iso(p.title)} للمراجعة`,
  "forms.team": (p) => `نموذج جديد بانتظارك: ${iso(p.title)}`,
  "forms.released": (p) => `نموذج جديد بانتظارك: ${iso(p.title)}`,
  "forms.changed": (p) => `تم تحديث النموذج ${iso(p.title)}`,
  "forms.approved": (p) => `وافق ${iso(p.actor)} على النموذج ${iso(p.title)}`,
  "forms.returned": (p) => `أعاد ${iso(p.actor)} النموذج ${iso(p.title)} مع تعديلات`,
  "forms.answered": (p) => `أجاب ${iso(p.actor)} عن النموذج ${iso(p.title)}`,
  "meetings.booked": (p, w) => `حجز ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.proposed": (p, w) => `اقترح ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.moved": (p, w) => `نقل ${iso(p.actor)} اجتماع ${iso(p.topic)} إلى ${w}`,
  "meetings.handed_over": (p, w) =>
    `حوّل ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w} إلى شخص آخر من فريقك`,
  "meetings.new_host": (p, w) => `سيتولى ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.host_assigned": (p, w) =>
    `طلب ${iso(p.actor)} منك إدارة اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.confirmed": (p, w) => `أكّد ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.declined": (p, w) =>
    `اعتذر ${iso(p.actor)} عن اجتماع ${iso(p.topic)}${w && ` في ${w}`}`,
  "meetings.cancelled": (p, w) => `ألغى ${iso(p.actor)} اجتماع ${iso(p.topic)} في ${w}`,
  "meetings.requested": (p, w) => `طلب ${iso(p.actor)} اجتماعًا: ${iso(p.topic)}${w && `، ${w}`}`,
  "meetings.request_changed": (p) => `عدّل ${iso(p.actor)} طلب الاجتماع: ${iso(p.topic)}`,
  "meetings.withdrawn": (p) => `سحب ${iso(p.actor)} طلب الاجتماع: ${iso(p.topic)}`,
  "meetings.picked": (p, w) => `حجز ${iso(p.actor)} موعدًا: ${w}`,
  "content.awaiting_approval": (p) => `${iso(p.title)} بانتظار موافقتك`,
  "content.published": (p) => `${iso(p.title)} جاهز للعرض`,
  "content.approved": (p) => `وافق ${iso(p.actor)} على ${iso(p.title)}`,
  "content.changes_requested": (p) => `طلب ${iso(p.actor)} تعديلات على ${iso(p.title)}`,
  "content.assigned": (p) => `أضافك ${iso(p.actor)} إلى المنشور ${iso(p.title)}`,
  "projects.phase_published": (p) => `مرحلة ${iso(p.phase)} من ${iso(p.project)} جاهزة للعرض`,
  "projects.phase_awaiting_approval": (p) =>
    `مرحلة ${iso(p.phase)} من ${iso(p.project)} بانتظار موافقتك`,
  "projects.phase_approved": (p) =>
    `وافق ${iso(p.actor)} على مرحلة ${iso(p.phase)} من ${iso(p.project)}`,
  "projects.phase_changes_requested": (p) =>
    `طلب ${iso(p.actor)} تعديلات على مرحلة ${iso(p.phase)} من ${iso(p.project)}`,
  "projects.added_to_team": (p) => `تمت إضافتك إلى فريق ${iso(p.project)}`,
  "projects.phase_assigned": (p) =>
    `أضافك ${iso(p.actor)} إلى مرحلة ${iso(p.phase)} من ${iso(p.project)}`,
  "projects.manager_assigned": (p) => `عيّنك ${iso(p.actor)} مديرًا للمشروع ${iso(p.project)}`,
  "files.shared": (p) => arabicFiles(Number(p.count)),
  "contracts.to_sign": (p) => `العقد ${iso(p.title)} بانتظار توقيعك`,
  "contracts.signed": (p) => `وقّع ${iso(p.actor)} العقد ${iso(p.title)}`,
  "contracts.changes_requested": (p) => `طلب ${iso(p.actor)} تعديلات على العقد ${iso(p.title)}`,
  "contracts.ending": (p, w) => `ينتهي العقد ${iso(p.title)} في ${w}`,
  "leads.new": (p) => `عميل محتمل جديد من ${iso(p.inquiry)}: ${iso(p.name)}`,
  "clients.manager_assigned": (p) => `أصبحت مدير الحساب للعميل ${iso(p.client)}`,
  "clients.team_added": (p) => `أضافك ${iso(p.actor)} إلى فريق العميل ${iso(p.client)}`,
  "clients.sign_up_waiting": (p) => `طلب ${iso(p.name)} من ${iso(p.company)} الانضمام`,
  "announcements.sent": (p) => `إعلان: ${iso(p.title)}`,
  "reports.requested": (p) => `طلب ${iso(p.actor)} منك تقريرًا: ${iso(p.title)}`,
  "reports.plan_changed": (p) => `غيّر ${iso(p.actor)} خطة تقريرك ${iso(p.title)}`,
  "reports.withdrawn": (p) => `سحب ${iso(p.actor)} التقرير ${iso(p.title)}`,
  "reports.due_today": (p) => `موعد ${iso(p.title)} اليوم ولم يُرسل بعد`,
  "reports.sent": (p) => `أرسل ${iso(p.actor)} التقرير ${iso(p.title)} لمراجعتك`,
  "reports.returned": (p) => `أعاد ${iso(p.actor)} تقريرك ${iso(p.title)} للتعديل`,
  "reports.reviewed": (p) => `راجع ${iso(p.actor)} تقريرك ${iso(p.title)}`,
};
