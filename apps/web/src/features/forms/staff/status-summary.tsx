import type { FormPage, FormStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ringTotal, type RingPart } from "@/shared/ui/status-ring/ring-geometry";
import { StatusRing } from "@/shared/ui/status-ring/status-ring";
import { statusHeading } from "../common/form-status";
import { LongestInReview } from "./longest-in-review";

/** The statuses a form moves through, each with its part of the ring. */
const RING_STATUSES: readonly { status: FormStatus; colour: string }[] = [
  { status: "review", colour: "var(--chart-progress)" },
  { status: "with_client", colour: "var(--chart-new)" },
  { status: "returned", colour: "var(--chart-overdue)" },
  { status: "completed", colour: "var(--chart-done)" },
];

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
  const parts = RING_STATUSES.map((part): RingPart<FormStatus> => ({
    ...part,
    label: statusHeading(part.status, reviews, t),
    count: page.counts[part.status],
  }));
  const total = ringTotal(parts);
  if (!total) return null;
  return (
    <section
      aria-label={t("forms.summary.title")}
      className="mb-5 grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3.5 rounded-card bg-surface p-4 shadow-card tablet:grid-cols-[13rem_minmax(0,1fr)] tablet:gap-8.5 tablet:p-6.5 xl:grid-cols-[13rem_minmax(0,1.3fr)_minmax(0,0.8fr)] dark:border dark:border-line dark:shadow-none"
    >
      <StatusRing
        title={t("forms.summary.title")}
        parts={parts}
        unit={t("forms.summary.forms", { count: total })}
        status={status}
        onStatus={onStatus}
      />
      <LongestInReview page={page} reviews={reviews} onOpen={onOpen} />
    </section>
  );
}
