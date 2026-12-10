import { Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";

/** What a reviewer asked to change. */
export function Feedback({ text }: { text: string | null }) {
  const { t } = useTranslation();
  if (!text) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-control bg-danger-soft px-3.5 py-3 text-[13px]">
      <Undo2 aria-hidden className="mt-0.5 size-4 shrink-0 text-danger rtl:-scale-x-100" />
      <p className="whitespace-pre-line">
        <span className="sr-only">{t("reports.fill.feedback")}: </span>
        <bdi>{text}</bdi>
      </p>
    </div>
  );
}
