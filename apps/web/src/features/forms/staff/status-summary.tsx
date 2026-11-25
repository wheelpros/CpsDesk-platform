import type { FormPage, FormStatus } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";
import { statusHeading } from "../form-status";
import { sinceText } from "../since";
import { RING_STATUSES, ringArcs, ringShares, ringTotal, type RingStatus } from "./status-ring";

const RADIUS = 78;
const AROUND = 2 * Math.PI * RADIUS;

interface StatusSummaryProps {
  page: FormPage;
  reviews: boolean;
  status: FormStatus | null;
  onStatus: (status: FormStatus | null) => void;
  onOpen: (id: string) => void;
}

/** How many forms are in each status, as a ring that filters, beside the one waiting longest. */
export function StatusSummary({ page, reviews, status, onStatus, onOpen }: StatusSummaryProps) {
  const { t } = useTranslation();
  const [pointed, setPointed] = useState<RingStatus | null>(null);
  if (!ringTotal(page.counts)) return null;
  const shown = pointed ?? status;
  const toggle = (next: RingStatus) => onStatus(status === next ? null : next);
  return (
    <section
      aria-label={t("forms.summary.title")}
      className="mb-5 grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3.5 rounded-card bg-surface p-4 shadow-card tablet:grid-cols-[13rem_minmax(0,1fr)] tablet:gap-8.5 tablet:p-6.5 xl:grid-cols-[13rem_minmax(0,1.3fr)_minmax(0,0.8fr)] dark:border dark:border-line dark:shadow-none"
    >
      <Ring page={page} reviews={reviews} shown={shown} onPoint={setPointed} onPick={toggle} />
      <div className="min-w-0">
        <h2 className="text-base font-bold tablet:text-lg">{t("forms.summary.title")}</h2>
        <Legend
          page={page}
          reviews={reviews}
          status={status}
          onPoint={setPointed}
          onPick={toggle}
        />
      </div>
      <LongestInReview page={page} reviews={reviews} onOpen={onOpen} />
    </section>
  );
}

interface RingProps {
  page: FormPage;
  reviews: boolean;
  shown: FormStatus | null;
  onPoint: (status: RingStatus | null) => void;
  onPick: (status: RingStatus) => void;
}

/** The same numbers as the legend, which is what keyboards and screen readers use. */
function Ring({ page, reviews, shown, onPoint, onPick }: RingProps) {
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

interface LegendProps {
  page: FormPage;
  reviews: boolean;
  status: FormStatus | null;
  onPoint: (status: RingStatus | null) => void;
  onPick: (status: RingStatus) => void;
}

function Legend({ page, reviews, status, onPoint, onPick }: LegendProps) {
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

interface LongestInReviewProps {
  page: FormPage;
  reviews: boolean;
  onOpen: (id: string) => void;
}

function LongestInReview({ page, reviews, onOpen }: LongestInReviewProps) {
  const { t } = useTranslation();
  const form = page.longestInReview;
  return (
    <div className="col-span-full flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl bg-field p-3.5 tablet:p-4.5 xl:col-span-1 xl:grid xl:content-center xl:justify-items-start">
      <div className="grid min-w-0 flex-1 gap-1">
        <p className="text-[13px] text-ink/80">{t("forms.summary.longest")}</p>
        <p className="text-lg font-bold xl:text-2xl">
          {form ? sinceText(form.since, t) : t("forms.summary.clear")}
        </p>
        {form ? (
          <>
            <p className="line-clamp-2 text-sm">
              <bdi>{form.title}</bdi>
            </p>
            <p className="truncate text-[13px] text-ink/80">
              <bdi>{form.clientName}</bdi>
            </p>
          </>
        ) : (
          <p className="text-sm">{t("forms.summary.nothing")}</p>
        )}
      </div>
      {form && (
        <Button
          variant={reviews ? "primary" : "secondary"}
          className="h-11 xl:mt-2"
          onClick={() => onOpen(form.id)}
        >
          {t(reviews ? "forms.summary.review" : "forms.summary.view")}
        </Button>
      )}
    </div>
  );
}
