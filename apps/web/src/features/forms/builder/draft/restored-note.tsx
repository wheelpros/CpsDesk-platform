import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

/** Says that unsent work was brought back, and offers a clean start. */
export function RestoredNote({ onStartOver }: { onStartOver: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2 rounded-control bg-brand-soft py-2 ps-3.5 pe-2 text-[13px]">
      <p role="status">{t("forms.builder.restored")}</p>
      <Button variant="ghost" size="sm" className="h-11 tablet:h-8" onClick={onStartOver}>
        {t("forms.builder.startOver")}
      </Button>
    </div>
  );
}
