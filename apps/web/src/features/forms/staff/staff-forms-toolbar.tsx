import { FORM_SORTS, FORM_STATUSES, type FormPage, type FormStatus } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { cn } from "@/shared/lib/cn";
import { Combobox } from "@/shared/ui/combobox";
import { FilterSelect } from "@/shared/ui/filter-select";
import { FilterChips } from "@/shared/ui/filters/filter-chips";
import { FiltersDialog } from "@/shared/ui/filters/filters-dialog";
import { ViewSwitch, type CollectionView } from "@/shared/ui/view-switch";
import { statusHeading } from "../common/form-status";
import { FormsSearch } from "../list/forms-search";
import type { FormFilters } from "../list/use-form-filters";

interface StaffFormsToolbarProps {
  filters: FormFilters<FormStatus>;
  /** Undefined until the first page arrives. */
  page: FormPage | undefined;
  reviews: boolean;
  view: CollectionView;
  onView: (view: CollectionView) => void;
}

/** A row of drop-downs on a desktop; on a phone they wait behind the filter icon, as on Content. */
export function StaffFormsToolbar(props: StaffFormsToolbarProps) {
  return useIsPhone() ? <PhoneToolbar {...props} /> : <DesktopToolbar {...props} />;
}

function useOptions(reviews: boolean) {
  const { t } = useTranslation();
  return {
    statuses: FORM_STATUSES.map((value) => ({ value, label: statusHeading(value, reviews, t) })),
    sorts: FORM_SORTS.map((value) => ({ value, label: t(`forms.sort.${value}`) })),
  };
}

function DesktopToolbar({ filters, page, reviews, view, onView }: StaffFormsToolbarProps) {
  const { t } = useTranslation();
  const { statuses, sorts } = useOptions(reviews);
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2.5">
      <div className="min-w-0 flex-[1_1_15rem]">
        <FormsSearch typed={filters.typed} onSearch={filters.search} />
      </div>
      <ClientFilter filters={filters} clients={page?.clients ?? []} className="h-11 w-44" />
      <FilterSelect
        label={t("forms.filters.status")}
        allLabel={t("forms.filters.allStatuses")}
        options={statuses}
        value={filters.status}
        onChange={filters.setStatus}
        className="h-11 w-44"
      />
      <FilterSelect
        label={t("forms.filters.sort")}
        options={sorts}
        value={filters.sort}
        onChange={(sort) => filters.setSort(sort ?? filters.sort)}
        className="h-11 w-44"
      />
      <div className="ms-auto">
        <ViewSwitch value={view} onChange={onView} />
      </div>
    </div>
  );
}

function PhoneToolbar({ filters, page, reviews, view, onView }: StaffFormsToolbarProps) {
  const { t } = useTranslation();
  const { statuses, sorts } = useOptions(reviews);
  return (
    <div className="mb-5 flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <FormsSearch typed={filters.typed} onSearch={filters.search} />
      </div>
      <FiltersDialog
        active={filters.active}
        total={page?.total}
        onClear={filters.clear}
        showLabel={t("forms.filters.show", { count: page?.total ?? 0 })}
      >
        <FilterChips
          legend={t("forms.filters.status")}
          allLabel={t("forms.filters.allStatuses")}
          options={statuses}
          value={filters.status}
          onChange={filters.setStatus}
        />
        <div className="grid gap-2">
          <span className="text-[13px] font-bold text-ink-muted">{t("forms.filters.client")}</span>
          <ClientFilter filters={filters} clients={page?.clients ?? []} className="h-11.5 w-full" />
        </div>
        <FilterChips
          legend={t("forms.filters.sort")}
          options={sorts}
          value={filters.sort}
          onChange={(sort) => filters.setSort(sort ?? filters.sort)}
        />
      </FiltersDialog>
      <ViewSwitch value={view} onChange={onView} />
    </div>
  );
}

interface ClientFilterProps {
  filters: FormFilters<FormStatus>;
  clients: FormPage["clients"];
  className: string;
}

function ClientFilter({ filters, clients, className }: ClientFilterProps) {
  const { t } = useTranslation();
  const chosen = clients.find(({ id }) => id === filters.client)?.name;
  return (
    <Combobox
      label={t("forms.filters.client")}
      placeholder={chosen ?? t("forms.filters.client")}
      searchPlaceholder={t("forms.builder.searchClients")}
      emptyText={t("forms.builder.noClients")}
      options={[
        { value: "", label: t("forms.filters.allClients") },
        ...clients.map(({ id, name }) => ({ value: id, label: name })),
      ]}
      onSelect={(option) => filters.setClient(option.value || null)}
      className={cn(
        "font-bold text-ink",
        filters.client && "border-brand bg-brand-soft",
        className,
      )}
    />
  );
}
