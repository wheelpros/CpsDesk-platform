import { History, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";

/** Nothing recorded yet, or nothing that matches the filters, with a way back. */
export function TrackingEmpty({ onClear }: { onClear?: () => void }) {
  const { t } = useTranslation();
  const key = onClear ? "tracking.noMatch" : "tracking.empty";
  return (
    <EmptyState
      icon={onClear ? SearchX : History}
      title={t(`${key}.title`)}
      body={t(`${key}.body`)}
      action={
        onClear && (
          <Button variant="secondary" onClick={onClear}>
            {t("tracking.filters.clear")}
          </Button>
        )
      }
    />
  );
}
