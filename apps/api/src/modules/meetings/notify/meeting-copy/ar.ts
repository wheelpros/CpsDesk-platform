import type { MeetingCopy } from "./meeting-copy";

export const ar: MeetingCopy = {
  events: {
    booked: { subject: (t) => `تم حجز اجتماع: ${t}`, heading: (a) => `حجز ${a} اجتماعًا معك` },
    proposed: {
      subject: (t) => `هل يناسبك الاجتماع؟ ${t}`,
      heading: (a) => `يطلب ${a} اجتماعًا. أكّده أو اعتذر عنه من البوابة`,
    },
    moved: { subject: (t) => `تغيّر موعد الاجتماع: ${t}`, heading: (a) => `غيّر ${a} موعد اجتماعك` },
    handed_over: {
      subject: (t) => `انتقل الاجتماع إلى زميل لك: ${t}`,
      heading: (a) => `حوّل ${a} الاجتماع إلى شخص آخر من فريقك`,
    },
    host_assigned: {
      subject: (t) => `أصبحت تدير اجتماعًا: ${t}`,
      heading: (a) => `طلب ${a} منك إدارة هذا الاجتماع`,
    },
    new_host: {
      subject: (t) => `شخص جديد سيتولى اجتماعك: ${t}`,
      heading: (a) => `سيتولى ${a} اجتماعك من الآن`,
    },
    confirmed: { subject: (t) => `تم تأكيد الاجتماع: ${t}`, heading: (a) => `أكّد ${a} الاجتماع` },
    declined: {
      subject: (t) => `تم الاعتذار عن الاجتماع: ${t}`,
      heading: (a) => `اعتذر ${a} عن الاجتماع`,
    },
    cancelled: { subject: (t) => `أُلغي الاجتماع: ${t}`, heading: (a) => `ألغى ${a} الاجتماع` },
    requested: { subject: (t) => `طلب اجتماع: ${t}`, heading: (a) => `طلب ${a} اجتماعًا` },
    request_changed: {
      subject: (t) => `تعديل طلب اجتماع: ${t}`,
      heading: (a) => `عدّل ${a} طلب الاجتماع`,
    },
    withdrawn: { subject: (t) => `سحب طلب اجتماع: ${t}`, heading: (a) => `سحب ${a} طلب الاجتماع` },
    picked: { subject: (t) => `تم اختيار موعد: ${t}`, heading: (a) => `اختار ${a} موعدًا للاجتماع` },
  },
  lines: {
    when: "الموعد",
    topic: "الموضوع",
    message: "الرسالة",
    reason: "السبب",
    open: "فتح الاجتماع",
  },
  link: {
    subject: (topic) => `اختر موعدًا للاجتماع: ${topic}`,
    heading: (host) => `يطلب منك ${host} اختيار موعد للاجتماع`,
    action: "اختيار موعد",
    footnote: (until) => `المواعيد متاحة حتى ${until}. إذا لم يعمل الزر فافتح هذا العنوان:`,
  },
  minutes: (count) => `${count} دقيقة`,
};
