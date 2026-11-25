import { FileText, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface FormsEmptyProps {
  filtered: boolean;
  onClear: () => void;
  /** What an empty page means for this reader. */
  hint: string;
}

/** Nothing yet, or nothing matching: each says what to do next. */
export function FormsEmpty({ filtered, onClear, hint }: FormsEmptyProps) {
  const { t } = useTranslation();
  const Icon = filtered ? SearchX : FileText;
  return (
    <div className="grid justify-items-center gap-2 rounded-panel border border-line bg-surface px-6 py-12 text-center">
      <Icon className="size-8 text-ink-faint" aria-hidden />
      <p className="font-bold">{t(filtered ? "forms.empty.noMatch" : "forms.empty.none")}</p>
      <p className="text-[13px] text-ink-muted">{filtered ? t("forms.empty.noMatchHint") : hint}</p>
      {filtered && (
        <Button variant="secondary" className="mt-2" onClick={onClear}>
          {t("forms.empty.clear")}
        </Button>
      )}
    </div>
  );
}
