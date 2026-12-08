import { useTranslation } from "react-i18next";
import { fullDate, weekdayName } from "../date-names";
import { cn } from "@/shared/lib/cn";
import { dateLocaleOf } from "@/shared/lib/time/dates";

interface DayHeadingProps {
  date: string;
  count: number;
  isToday: boolean;
  isSelected: boolean;
  onSelect: (day: string) => void;
}

export function DayHeading({ date, count, isToday, isSelected, onSelect }: DayHeadingProps) {
  const { t, i18n } = useTranslation();
  const locale = dateLocaleOf(i18n.language);
  const summary = count ? t("meetings.calendar.on", { count }) : t("meetings.calendar.none");
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(date)}
      className={cn(
        "grid min-w-0 justify-items-center gap-0.5 border-s border-line px-1 py-1.5 text-xs font-bold outline-none focus-visible:ring-3 focus-visible:ring-brand/30 focus-visible:ring-inset",
        // The muted grey is too faint on the chosen day's tint.
        isSelected ? "bg-brand-soft text-ink" : "text-ink-muted",
      )}
    >
      <span className="sr-only">{`${fullDate(date, locale)}. ${summary}`}</span>
      <span aria-hidden className="max-w-full truncate">
        {weekdayName(locale, new Date(`${date}T00:00:00Z`).getUTCDay(), false)}
      </span>
      <span
        aria-hidden
        className={cn(
          "grid size-6 place-items-center rounded-full tabular-nums",
          isToday ? "bg-brand text-brand-ink" : "text-ink",
        )}
      >
        {Number(date.slice(8))}
      </span>
    </button>
  );
}
