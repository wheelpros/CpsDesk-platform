import type { ContractCopy } from "./contract-message";

export const ar: ContractCopy = {
  to_sign: {
    subject: ({ title }) => `عقد بانتظار توقيعك: ${title}`,
    body: ({ title }) => `العقد «${title}» جاهز لتوقيعك. اقرأه، ثم وقّعه أو اطلب تعديلات عليه.`,
    open: "قراءة العقد وتوقيعه",
  },
  signed: {
    subject: ({ title }) => `تم توقيع العقد: ${title}`,
    body: ({ title, by }) => `وقّع ${by} العقد «${title}»، ويبقى توقيع الطرف الآخر.`,
    open: "فتح العقد",
  },
  complete: {
    subject: ({ title }) => `وقّع الطرفان العقد: ${title}`,
    body: ({ title }) => `اكتمل توقيع العقد «${title}» من الطرفين، ويمكنك فتحه وتنزيله في أي وقت.`,
    open: "فتح العقد",
  },
  changes_requested: {
    subject: ({ title }) => `طلب تعديلات على العقد: ${title}`,
    body: ({ title, by }) => `طلب ${by} تعديلات على العقد «${title}». افتحه لقراءة ما كتبه.`,
    open: "قراءة الطلب",
  },
  ending: {
    subject: ({ title }) => `عقد يوشك على الانتهاء: ${title}`,
    body: ({ title, day }) =>
      `ينتهي العقد «${title}» في ${day}. إن كان العمل مستمرًا فيمكنك تجديده من صفحته.`,
    open: "فتح العقد",
  },
};
