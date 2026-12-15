import type { ConnectionPolicy } from "@cpsdesk/contracts";
import { LayoutGrid, Users, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { FilterSelect } from "@/shared/ui/filter-select";

export interface Filters {
  userId?: string;
  applicationId?: string;
}

interface ConnectionFiltersProps {
  policy: ConnectionPolicy;
  filters: Filters;
  onChange: (filters: Filters) => void;
}

const ANYONE = "anyone";
const TRIGGER =
  "h-11 w-full min-w-0 px-3 text-[13px] font-semibold text-ink tablet:h-10 tablet:ps-9";
const ICON =
  "pointer-events-none absolute start-3 top-1/2 hidden size-4 -translate-y-1/2 text-ink-muted tablet:block";

export function ConnectionFilters({ policy, filters, onChange }: ConnectionFiltersProps) {
  const { t } = useTranslation();
  const person = policy.people.find((entry) => entry.id === filters.userId);
  const filtered = Boolean(filters.userId || filters.applicationId);
  const options = [
    { value: ANYONE, label: t("connectedApps.director.anyone") },
    ...policy.people.map((entry) => ({ value: entry.id, label: entry.name })),
  ];
  return (
    <div className="order-last grid w-full gap-2 min-[24rem]:grid-cols-2 tablet:order-none tablet:flex tablet:w-auto tablet:min-w-72 tablet:max-w-100 tablet:flex-1">
      <div className="relative min-w-0 tablet:flex-1">
        <Users aria-hidden className={ICON} />
        <Combobox
          className={cn(TRIGGER, person && "border-brand bg-brand-soft")}
          options={options}
          placeholder={person ? isolate(person.name) : t("connectedApps.director.anyone")}
          label={t("connectedApps.director.person")}
          searchPlaceholder={t("connectedApps.director.searchPeople")}
          emptyText={t("connectedApps.director.noPeople")}
          onSelect={({ value }) =>
            onChange({ ...filters, userId: value === ANYONE ? undefined : value })
          }
        />
      </div>
      <div className="relative min-w-0 tablet:flex-1">
        <LayoutGrid aria-hidden className={ICON} />
        <FilterSelect
          className={TRIGGER}
          placeholder={t("connectedApps.director.allApps")}
          label={t("connectedApps.director.app")}
          allLabel={t("connectedApps.director.allApps")}
          options={policy.applications.map((app) => ({ value: app.id, label: isolate(app.name) }))}
          value={filters.applicationId ?? null}
          onChange={(applicationId) =>
            onChange({ ...filters, applicationId: applicationId ?? undefined })
          }
        />
      </div>
      {filtered && (
        <Button
          variant="ghost"
          aria-label={t("connectedApps.director.clearFilters")}
          title={t("connectedApps.director.clearFilters")}
          className="col-span-full h-11 tablet:size-10 tablet:shrink-0 tablet:p-0"
          onClick={() => onChange({})}
        >
          <X aria-hidden />
          <span className="tablet:hidden">{t("connectedApps.director.clearFilters")}</span>
        </Button>
      )}
    </div>
  );
}
