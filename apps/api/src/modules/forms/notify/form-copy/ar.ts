import type { FormCopy } from "./form-event";

export const ar: FormCopy = {
  needs_review: {
    subject: (title) => `نموذج للمراجعة: ${title}`,
    body: (title) => `ينتظر «${title}» مراجعتك قبل أن يراه العميل.`,
    open: "مراجعة النموذج",
  },
  released: {
    subject: (title) => `نموذج لك: ${title}`,
    body: (title) => `«${title}» جاهز لتعبئته.`,
    open: "فتح النموذج",
  },
  changed: {
    subject: (title) => `حُدّث نموذج: ${title}`,
    body: (title) => `تغيّر «${title}». بقيت إجاباتك التي بدأتها حيث تناسب.`,
    open: "فتح النموذج",
  },
  approved: {
    subject: (title) => `قُبل نموذجك: ${title}`,
    body: (title) => `قُبل «${title}» وأُرسل إلى العميل.`,
    open: "فتح النموذج",
  },
  returned: {
    subject: (title) => `أُعيد نموذجك: ${title}`,
    body: (title) => `أُعيد «${title}» مع ملاحظة. افتحه لمعرفة المطلوب تعديله.`,
    open: "فتح النموذج",
  },
  answered: {
    subject: (title) => `أُجيب عن نموذج: ${title}`,
    body: (title) => `أرسل العميل إجاباته عن «${title}».`,
    open: "قراءة الإجابات",
  },
};
