import { History, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

/** Nothing recorded yet, or nothing that matches the filters, with a way back. */
export function TrackingEmpty({ onClear }: { onClear?: () => void }) {
  const { t } = useTranslation();
  const Icon = onClear ? SearchX : History;
  const key = onClear ? "tracking.noMatch" : "tracking.empty";
  return (
    <div className="grid justify-items-center gap-2 px-6 py-14 text-center">
      <span className="mb-1 grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
        <Icon className="size-5.5" aria-hidden />
      </span>
      <h2 className="text-base font-bold">{t(`${key}.title`)}</h2>
      <p className="max-w-sm text-ink-muted">{t(`${key}.body`)}</p>
      {onClear && (
        <Button variant="secondary" className="mt-2" onClick={onClear}>
          {t("tracking.filters.clear")}
        </Button>
      )}
    </div>
  );
}
