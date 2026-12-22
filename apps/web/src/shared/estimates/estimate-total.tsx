import { useTranslation } from "react-i18next";
import { formatEstimate } from "./estimate-duration";

interface EstimateTotalProps {
  minutes: number;
  /** How many were asked for an estimate and haven't given one. */
  missing: number;
}

/** Several people's time together, and how many estimates are still to come. */
export function EstimateTotal({ minutes, missing }: EstimateTotalProps) {
  const { t, i18n } = useTranslation();
  return (
    <span className="grid">
      <bdi className="tabular-nums">
        {minutes > 0 ? formatEstimate(minutes, i18n.language) : "—"}
      </bdi>
      {missing > 0 && (
        <span className="text-xs font-normal text-ink-muted">
          {t("estimates.missing", { count: missing })}
        </span>
      )}
    </span>
  );
}
