import type { FormPage, FormStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { statusHeading } from "../common/form-status";
import { RING_STATUSES, ringShares, type RingStatus } from "./status-ring";

interface LegendProps {
  page: FormPage;
  reviews: boolean;
  status: FormStatus | null;
  onPoint: (status: RingStatus | null) => void;
  onPick: (status: RingStatus) => void;
}

export function Legend({ page, reviews, status, onPoint, onPick }: LegendProps) {
  const { t } = useTranslation();
  const shares = ringShares(page.counts);
  return (
    <ul className="mt-1 tablet:mt-2">
      {RING_STATUSES.map((part, i) => (
        <li key={part.status}>
          <button
            type="button"
            aria-pressed={status === part.status}
            disabled={!page.counts[part.status] && status !== part.status}
            onClick={() => onPick(part.status)}
            onPointerEnter={() => onPoint(part.status)}
            onPointerLeave={() => onPoint(null)}
            className="-mx-2 grid min-h-11 w-[calc(100%+1rem)] grid-cols-[0.75rem_minmax(0,1fr)_auto] items-center gap-2 rounded-control px-2 text-start text-sm not-disabled:hover:bg-nav-hover disabled:text-ink/80 aria-pressed:bg-brand-soft tablet:grid-cols-[0.75rem_minmax(0,1fr)_auto_2.875rem] tablet:gap-3 tablet:px-3"
          >
            <span className="size-3 rounded-sm" style={{ background: part.colour }} aria-hidden />
            <span>{statusHeading(part.status, reviews, t)}</span>
            <span className="text-[17px] font-bold tabular-nums">{page.counts[part.status]}</span>
            <span className="hidden text-end text-[13px] text-ink/80 tabular-nums tablet:inline">
              <span dir="ltr">{shares[i]}%</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
