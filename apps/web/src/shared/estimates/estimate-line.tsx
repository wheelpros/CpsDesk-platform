import type { EstimatedPart } from "@cpsdesk/contracts";
import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatEstimate } from "./estimate-duration";

/** Someone's estimate, or that one is still expected. Nothing when none was asked for or given. */
export function EstimateLine({ requireEstimate, estimateMinutes }: EstimatedPart) {
  const { t, i18n } = useTranslation();
  if (estimateMinutes === null && !requireEstimate) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-ink-muted tabular-nums">
      <Clock aria-hidden className="size-3.5 shrink-0" />
      {estimateMinutes === null ? (
        t("estimates.pending")
      ) : (
        <>
          <span>{t("estimates.label")}</span>
          <bdi className="font-semibold text-ink">
            {formatEstimate(estimateMinutes, i18n.language)}
          </bdi>
        </>
      )}
    </p>
  );
}
