import type { FormStatus } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { Button } from "@/shared/ui/button";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { useCollectionView } from "@/shared/ui/view-switch";
import { formsPageQuery } from "../forms-queries";
import { FormsEmpty } from "../list/forms-empty";
import { FormsSkeleton } from "../list/forms-skeleton";
import { useFormFilters } from "../list/use-form-filters";
import { FormReader } from "../reader/form-reader";
import { StaffFormsList } from "./staff-forms-list";
import { StaffFormsToolbar } from "./staff-forms-toolbar";
import { StatusSummary } from "./status-summary";

/** Every form the viewer may see, what needs them first unless they sort it otherwise. */
export function StaffFormsPage() {
  const { t } = useTranslation();
  const can = useCan();
  const navigate = useNavigate();
  const { open } = useSearch({ from: "/app/forms" });
  const filters = useFormFilters<FormStatus>();
  const [view, setView] = useCollectionView("cpsdesk.forms-view");
  const forms = useQuery(
    formsPageQuery({ ...filters.query, client: filters.client ?? undefined, sort: filters.sort }),
  );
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
      <StaffFormsToolbar
        filters={filters}
        page={forms.data}
        reviews={reviews}
        view={view}
        onView={setView}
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
        {forms.data && forms.data.items.length > 0 && (
          <StaffFormsList forms={forms.data.items} view={view} onOpen={openForm} />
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
