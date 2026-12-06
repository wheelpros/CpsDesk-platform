import {
  FORM_STATUSES,
  type FormPage,
  type FormStatus,
  type FormSummary,
} from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { cn } from "@/shared/lib/cn";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { useCollectionView, type CollectionView } from "@/shared/ui/view-switch";
import { STATUS_PILL, statusHeading } from "../common/form-status";
import { clientTint } from "../common/form-tint";
import { formsPageQuery } from "../forms-queries";
import { FormCollection, type ListedForm } from "../list/form-collection";
import { FormGroups } from "../list/form-groups";
import { FormsEmpty } from "../list/forms-empty";
import { FormsSkeleton } from "../list/forms-skeleton";
import { FILTER_CLASS, FormsToolbar } from "../list/forms-toolbar";
import { useFormFilters } from "../list/use-form-filters";
import { FormReader } from "../reader/form-reader";
import { sinceText } from "../common/since";
import { StatusSummary } from "./status-summary";

/** Every form the viewer may see: what needs them first, then the rest by status. */
export function StaffFormsPage() {
  const { t } = useTranslation();
  const can = useCan();
  const navigate = useNavigate();
  const { open } = useSearch({ from: "/app/forms" });
  const filters = useFormFilters<FormStatus>();
  const [view, setView] = useCollectionView("cpsdesk.forms-view");
  const forms = useQuery(formsPageQuery({ ...filters.query, client: filters.client ?? undefined }));
  const reviews = can("forms.review");
  const openForm = (id: string | undefined) =>
    void navigate({ to: "/forms", search: { open: id }, replace: true });

  return (
    <section>
      <FormsHeader reviews={reviews} />
      {forms.data && (
        <StatusSummary
          page={forms.data}
          reviews={reviews}
          status={filters.status}
          onStatus={filters.setStatus}
          onOpen={openForm}
        />
      )}
      <FormsToolbar
        typed={filters.typed}
        onSearch={filters.search}
        status={filters.status}
        statuses={FORM_STATUSES.map((status) => ({
          value: status,
          label: statusHeading(status, reviews, t),
        }))}
        onStatus={filters.setStatus}
        view={view}
        onView={setView}
        clientFilter={
          <ClientFilter
            clients={forms.data?.clients ?? []}
            value={filters.client}
            onChange={filters.setClient}
          />
        }
      />
      <div aria-busy={forms.isFetching} aria-live="polite">
        {forms.isPending && <FormsSkeleton />}
        {forms.isError && !forms.data && <LoadFailure error={forms.error} />}
        {forms.data?.items.length === 0 && (
          <FormsEmpty
            filtered={filters.isFiltered}
            onClear={filters.clear}
            hint={t("forms.empty.staffHint")}
          />
        )}
        {forms.data && (
          <FormSections page={forms.data} view={view} reviews={reviews} onOpen={openForm} />
        )}
      </div>
      {forms.data && (
        <ListPager
          page={forms.data.page}
          pageSize={forms.data.pageSize}
          total={forms.data.total}
          onPage={filters.setPage}
          label={t("forms.pager")}
        />
      )}
      {open && <FormReader id={open} onClose={() => openForm(undefined)} />}
    </section>
  );
}

function FormsHeader({ reviews }: { reviews: boolean }) {
  const { t } = useTranslation();
  return (
    <header className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 tablet:mb-6">
      <h1 className="text-[22px] font-extrabold tablet:text-[28px]">{t("forms.title")}</h1>
      <Button asChild className="h-11 tablet:row-span-2">
        <Link to="/forms/new">
          <Plus aria-hidden />
          {t("forms.new")}
        </Link>
      </Button>
      <p className="col-span-2 text-ink-muted tablet:col-span-1">
        {t(reviews ? "forms.subtitle.reviewer" : "forms.subtitle.author")}
      </p>
    </header>
  );
}

interface ClientFilterProps {
  clients: FormPage["clients"];
  value: string | null;
  onChange: (id: string | null) => void;
}

function ClientFilter({ clients, value, onChange }: ClientFilterProps) {
  const { t } = useTranslation();
  const chosen = clients.find(({ id }) => id === value)?.name ?? t("forms.filters.client");
  return (
    <Combobox
      label={t("forms.filters.client")}
      placeholder={chosen}
      searchPlaceholder={t("forms.builder.searchClients")}
      emptyText={t("forms.builder.noClients")}
      options={[
        { value: "", label: t("forms.filters.allClients") },
        ...clients.map(({ id, name }) => ({ value: id, label: name })),
      ]}
      onSelect={(option) => onChange(option.value || null)}
      className={cn(FILTER_CLASS, "font-bold text-ink", value && "border-brand bg-brand-soft")}
    />
  );
}

interface FormSectionsProps {
  page: FormPage;
  view: CollectionView;
  reviews: boolean;
  onOpen: (id: string) => void;
}

function FormSections({ page, view, reviews, onOpen }: FormSectionsProps) {
  const { t } = useTranslation();
  const toListed = useListedForm();
  return (
    <FormGroups
      forms={page.items}
      statuses={FORM_STATUSES}
      heading={(status) => statusHeading(status, reviews, t)}
      count={(status) => page.counts[status]}
    >
      {(group, label) => (
        <FormCollection forms={group.map(toListed)} view={view} label={label} onOpen={onOpen} />
      )}
    </FormGroups>
  );
}

function useListedForm() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (form: FormSummary): ListedForm => ({
    ...form,
    answered: form.status === "completed",
    tint: clientTint(form.client.id),
    cardNote: <bdi>{form.client.name}</bdi>,
    rowNote: (
      <>
        <bdi>{form.client.name}</bdi> · <bdi>{form.author.name}</bdi>
      </>
    ),
    time: form.status === "completed" ? formatDate(form.since) : sinceText(form.since, t),
    pill: <Badge variant={STATUS_PILL[form.status]}>{t(`forms.status.${form.status}`)}</Badge>,
  });
}
