import { Check, CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "./button";
import type { SaveState } from "@/shared/hooks/use-save-as-typed";

/** Whether the last changes are saved, with a way to try again when they aren't. */
export function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <span role="status" className="flex items-center gap-1.5 text-[13px] text-ink-muted">
      {state === "saving" && t("shared.saves.saving")}
      {state === "saved" && (
        <>
          <Check aria-hidden className="size-4 text-success" />
          {t("shared.saves.saved")}
        </>
      )}
      {state === "failed" && (
        <>
          <CircleAlert aria-hidden className="size-4 text-danger" />
          <span className="text-danger">{t("shared.saves.notSaved")}</span>
          <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
            {t("shared.saves.retry")}
          </Button>
        </>
      )}
    </span>
  );
}
