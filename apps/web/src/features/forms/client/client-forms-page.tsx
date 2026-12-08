import {
  CLIENT_FORM_STATUSES,
  type ClientFormStatus,
  type MyFormSummary,
} from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { useCollectionView } from "@/shared/ui/view-switch";
import { BRAND_TINT } from "../common/form-tint";
import { myFormsPageQuery } from "../forms-queries";
import { FormCollection, type ListedForm } from "../list/form-collection";
import { FormGroups } from "../list/form-groups";
import { FormsEmpty } from "../list/forms-empty";
import { FormsSkeleton } from "../list/forms-skeleton";
import { FormsToolbar } from "../list/forms-toolbar";
import { useFormFilters } from "../list/use-form-filters";
import { sinceText } from "../common/since";

/** The forms a client was asked to fill in, the waiting ones first. */
export function ClientFormsPage() {
  const { t } = useTranslation();
  const agency = useAgencyName();
  const navigate = useNavigate();
  const filters = useFormFilters<ClientFormStatus>();
  const [view, setView] = useCollectionView("cpsdesk.forms-view");
  const forms = useQuery(myFormsPageQuery(filters.query));
  const toListed = useListedForm();

  return (
    <section>
      <PageHeader
        title={t("forms.title")}
        description={t("forms.subtitle.client", { agency: isolate(agency) })}
      />
      <FormsToolbar
        typed={filters.typed}
        onSearch={filters.search}
        status={filters.status}
        statuses={CLIENT_FORM_STATUSES.map((status) => ({
          value: status,
          label: t(`forms.heading.${status}`),
        }))}
        onStatus={filters.setStatus}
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
            hint={t("forms.empty.clientHint")}
          />
        )}
        {forms.data && (
          <FormGroups
            forms={forms.data.items}
            statuses={CLIENT_FORM_STATUSES}
            heading={(status) => t(`forms.heading.${status}`)}
            count={(status) => forms.data.counts[status]}
          >
            {(group, label) => (
              <FormCollection
                forms={group.map(toListed)}
                view={view}
                label={label}
                onOpen={(id) => void navigate({ to: "/forms/$id/answer", params: { id } })}
              />
            )}
          </FormGroups>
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
    </section>
  );
}

function useListedForm() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (form: MyFormSummary): ListedForm => {
    const isAnswered = form.status === "answered";
    const started = t("forms.progress.answered", {
      done: form.started,
      total: form.questionCount,
    });
    const date = formatDate(form.since);
    const note = isAnswered ? date : t("forms.client.sent", { date });
    return {
      ...form,
      answered: isAnswered,
      tint: BRAND_TINT,
      cardNote: form.started && !isAnswered ? started : note,
      rowNote:
        form.started && !isAnswered
          ? started
          : t("forms.questionCount", { count: form.questionCount }),
      time: isAnswered ? date : sinceText(form.since, t),
      pill: (
        <Badge variant={isAnswered ? "success" : "warn"}>{t(`forms.heading.${form.status}`)}</Badge>
      ),
    };
  };
}
