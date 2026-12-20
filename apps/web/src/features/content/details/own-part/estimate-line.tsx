import type { StaffPost } from "@cpsdesk/contracts";
import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatEstimate } from "./estimate-duration";

type Estimate = Pick<StaffPost["teammates"][number], "requireEstimate" | "estimateMinutes">;

/** Someone's estimate, or that one is still expected. Nothing when none was asked for or given. */
export function EstimateLine({ requireEstimate, estimateMinutes }: Estimate) {
  const { t, i18n } = useTranslation();
  if (estimateMinutes === null && !requireEstimate) return null;
  return (
    <p className="flex items-center gap-1.5 text-xs text-ink-muted tabular-nums">
      <Clock aria-hidden className="size-3.5 shrink-0" />
      {estimateMinutes === null ? (
        t("content.form.estimatePending")
      ) : (
        <>
          <span>{t("content.form.estimateLabel")}</span>
          <bdi className="font-semibold text-ink">
            {formatEstimate(estimateMinutes, i18n.language)}
          </bdi>
        </>
      )}
    </p>
  );
}
