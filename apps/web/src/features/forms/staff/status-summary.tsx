import type { FormPage, FormStatus } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ringTotal, type RingStatus } from "./status-ring";
import { Ring } from "./status-ring-chart";
import { Legend } from "./status-legend";
import { LongestInReview } from "./longest-in-review";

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
