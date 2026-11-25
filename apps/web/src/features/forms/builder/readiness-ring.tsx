import { useTranslation } from "react-i18next";

const RADIUS = 9;
const AROUND = 2 * Math.PI * RADIUS;

/** How much of the form is ready to send. */
export function ReadinessRing({ percent }: { percent: number }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface py-1 ps-1.5 pe-3 text-[13px] font-bold whitespace-nowrap tablet:ps-2 tablet:pe-4 tablet:text-sm">
      <svg viewBox="0 0 24 24" className="size-6 -rotate-90 tablet:size-7.5" aria-hidden>
        <circle cx="12" cy="12" r={RADIUS} fill="none" strokeWidth="4" className="stroke-line" />
        <circle
          cx="12"
          cy="12"
          r={RADIUS}
          fill="none"
          strokeWidth="4"
          strokeDasharray={`${(AROUND * percent) / 100} ${AROUND}`}
          className="stroke-success transition-[stroke-dasharray]"
        />
      </svg>
      {percent === 100 ? t("forms.builder.ready") : t("forms.builder.percentReady", { percent })}
    </span>
  );
}
