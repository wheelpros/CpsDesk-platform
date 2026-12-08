import { LEAD_STATUSES, type LeadPage, type LeadStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

interface LeadStatusChipsProps {
  value: LeadStatus | null;
  onChange: (status: LeadStatus | null) => void;
  counts: LeadPage["counts"];
}

/** All, New, Contacted, Client, Archived: toggle buttons, each with how many it holds. */
export function LeadStatusChips({ value, onChange, counts }: LeadStatusChipsProps) {
  const { t } = useTranslation();
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const chips = [
    { status: null, label: t("inquiries.leadStatus.all"), count: total },
    ...LEAD_STATUSES.map((status) => ({
      status,
      label: t(`inquiries.leadStatus.${status}`),
      count: counts[status],
    })),
  ];
  return (
    <div
      role="group"
      aria-label={t("inquiries.filters.leadStatus")}
      className="flex flex-wrap gap-1.5"
    >
      {chips.map((chip) => {
        const pressed = chip.status === value;
        return (
          <button
            key={chip.status ?? "all"}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(chip.status)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-focus/30",
              pressed
                ? "border-brand bg-brand text-brand-ink"
                : "border-line bg-surface text-ink hover:bg-nav-hover",
            )}
          >
            {chip.label}
            <span className="tabular-nums">{chip.count}</span>
          </button>
        );
      })}
    </div>
  );
}
