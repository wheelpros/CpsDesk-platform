import { CalendarDays, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { textDirectionOf, type Locale } from "@cpsdesk/contracts";
import { ar, de, enGB, es, fr, it, type Locale as DayPickerLocale } from "react-day-picker/locale";
import { weekStartFor } from "@/shared/calendar/calendar-grid";
import { localeOf } from "@/shared/i18n/current-locale";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/time/dates";
import { Button } from "./button";
import { Calendar } from "./calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

interface DatePickerProps {
  id?: string;
  /** YYYY-MM-DD, or "" for none. */
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Earliest and latest days that can be picked, YYYY-MM-DD. */
  min?: string;
  max?: string;
  /** Offers a button that empties the date, for dates the form doesn't require. */
  clearLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/** A calendar day as a local Date at noon, so no time zone moves it to the day before. */
const DAY_PICKER_LOCALES: Record<Locale, DayPickerLocale> = { en: enGB, ar, fr, de, es, it };

export const dayToDate = (day: string) => new Date(`${day}T12:00:00`);

export function dateToDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * shadcn/ui's date picker (Popover + Calendar), in the reader's language:
 * Arabic months and a Saturday-first week in Arabic, Monday first in the
 * European languages, Western digits in all. Values are YYYY-MM-DD strings.
 */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder,
  min,
  max,
  clearLabel,
  disabled,
  invalid,
  describedBy,
}: DatePickerProps) {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const locale = localeOf(i18n.language);
  const selected = value ? dayToDate(value) : undefined;
  const limits = [
    ...(min ? [{ before: dayToDate(min) }] : []),
    ...(max ? [{ after: dayToDate(max) }] : []),
  ];

  return (
    <div className="flex gap-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="secondary"
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={cn(
              "h-11 flex-1 justify-between border-field-line bg-field px-3.5 font-normal tablet:h-10 aria-invalid:border-danger",
              // The muted grey is a shade too faint on the field colour.
              !value && "text-tab-ink",
            )}
          >
            <span className="truncate tabular-nums">
              {value ? formatDate(value, i18n.language) : placeholder}
            </span>
            <CalendarDays className="opacity-60" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            locale={DAY_PICKER_LOCALES[locale]}
            dir={textDirectionOf(locale)}
            weekStartsOn={weekStartFor(locale)}
            selected={selected}
            defaultMonth={selected ?? (min ? dayToDate(min) : undefined)}
            disabled={limits}
            onSelect={(date) => {
              if (!date) return;
              onChange(dateToDay(date));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {clearLabel && value && !disabled && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 tablet:size-10"
          onClick={() => onChange("")}
          aria-label={clearLabel}
          title={clearLabel}
        >
          <X aria-hidden />
        </Button>
      )}
    </div>
  );
}
