import type { FormPage, FormStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { statusHeading } from "../common/form-status";
import { RING_STATUSES, ringArcs, ringTotal, type RingStatus } from "./status-ring";

const RADIUS = 78;
const AROUND = 2 * Math.PI * RADIUS;

interface RingProps {
  page: FormPage;
  reviews: boolean;
  shown: FormStatus | null;
  onPoint: (status: RingStatus | null) => void;
  onPick: (status: RingStatus) => void;
}

/** The same numbers as the legend, which is what keyboards and screen readers use. */
export function Ring({ page, reviews, shown, onPoint, onPick }: RingProps) {
  const { t } = useTranslation();
  const inRing = RING_STATUSES.find((part) => part.status === shown)?.status;
  const total = ringTotal(page.counts);
  return (
    <div className="relative grid place-items-center" aria-hidden>
      <svg viewBox="0 0 200 200" className="w-full overflow-visible">
        {ringArcs(page.counts, AROUND, 5).map((arc) => (
          <circle
            key={arc.status}
            cx="100"
            cy="100"
            r={RADIUS}
            fill="none"
            stroke={arc.colour}
            strokeWidth={inRing === arc.status ? 28 : 22}
            strokeDasharray={`${arc.length} ${AROUND}`}
            strokeDashoffset={-arc.offset}
            transform="rotate(-90 100 100)"
            className={cn(
              "cursor-pointer transition-[opacity,stroke-width]",
              inRing && inRing !== arc.status && "opacity-30",
            )}
            onPointerEnter={() => onPoint(arc.status)}
            onPointerLeave={() => onPoint(null)}
            onClick={() => onPick(arc.status)}
          />
        ))}
      </svg>
      <span className="pointer-events-none absolute grid max-w-17.5 justify-items-center text-center tablet:max-w-29">
        <span className="text-[25px] leading-none font-bold tabular-nums tablet:text-[44px]">
          {inRing ? page.counts[inRing] : total}
        </span>
        <span className="mt-0.5 text-xs text-ink/80 tablet:mt-1.5 tablet:text-[13px]">
          {inRing ? statusHeading(inRing, reviews, t) : t("forms.summary.forms", { count: total })}
        </span>
      </span>
    </div>
  );
}
