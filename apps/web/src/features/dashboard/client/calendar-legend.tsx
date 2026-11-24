import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

const SWATCH = {
  updates: "bg-brand",
  meetings: "bg-success",
  pending: "bg-warn",
  closed: "border border-field-line bg-field",
} as const;

const LABEL = {
  updates: "meetings.calendar.legendUpdates",
  meetings: "meetings.calendar.legend",
  pending: "meetings.calendar.legendPending",
  closed: "meetings.calendar.legendClosed",
} as const;

/** What each colour on the calendar stands for. */
export function CalendarLegend({ show }: { show: readonly (keyof typeof SWATCH)[] }) {
  const { t } = useTranslation();
  return show.map((key) => (
    <span key={key} className="flex items-center gap-2">
      <span aria-hidden className={cn("size-2.5 rounded-full", SWATCH[key])} />
      {t(LABEL[key])}
    </span>
  ));
}
