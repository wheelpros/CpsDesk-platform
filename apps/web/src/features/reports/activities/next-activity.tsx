import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

/** Closes this activity and opens the one after it. */
export function NextActivity({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation();
  return (
    <Button type="button" variant="secondary" onClick={onNext} className="justify-self-end">
      {t("reports.details.next")}
      <ArrowRight aria-hidden className="rtl:-scale-x-100" />
    </Button>
  );
}
