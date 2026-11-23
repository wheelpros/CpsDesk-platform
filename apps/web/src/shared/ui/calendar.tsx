import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/shared/lib/cn";
import { buttonVariants } from "./button";

/*
 * shadcn/ui Calendar on react-day-picker, restyled with the app's tokens.
 * The caller passes the locale, direction and first weekday. With dir="rtl"
 * react-day-picker already swaps the chevron orientation, so the icons are
 * not rotated again here.
 */
export function Calendar({ className, classNames, ...props }: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      numerals="latn"
      showOutsideDays
      className={cn("p-3", className)}
      classNames={{
        months: "relative grid",
        month: "grid gap-3",
        month_caption: "flex h-9 items-center justify-center",
        caption_label: "text-sm font-bold",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous: buttonVariants({ variant: "ghost", size: "icon-sm" }),
        button_next: buttonVariants({ variant: "ghost", size: "icon-sm" }),
        month_grid: "border-collapse",
        weekdays: "flex",
        weekday: "w-10 text-center text-[11px] font-bold text-ink-muted",
        week: "mt-1 flex",
        day: "size-10 p-0 text-center text-sm",
        day_button:
          "grid size-10 place-items-center rounded-lg outline-none hover:bg-nav-hover focus-visible:ring-3 focus-visible:ring-brand/40 disabled:pointer-events-none",
        selected: "[&>button]:bg-brand [&>button]:font-bold [&>button]:text-brand-ink",
        today: "[&>button]:ring-1 [&>button]:ring-brand",
        outside: "text-ink-muted",
        disabled: "text-ink-muted opacity-60",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="size-4" aria-hidden />
          ) : (
            <ChevronRight className="size-4" aria-hidden />
          ),
      }}
      {...props}
    />
  );
}
