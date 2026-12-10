import { PAGE_SIZE } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { LayoutTemplate } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { useReportsSearch } from "../list/use-reports-search";
import { reportTemplatesQuery } from "../reports-queries";
import { TemplateRow } from "./template-row";

/** Saved lists of activities, shared by everyone who plans reports. */
export function TemplatesTab() {
  const { t } = useTranslation();
  const { search, setPage } = useReportsSearch();
  const templates = useQuery(reportTemplatesQuery);
  const items = templates.data?.items;
  const pages = Math.max(1, Math.ceil((items?.length ?? 0) / PAGE_SIZE));
  const page = Math.min(search.page ?? 1, pages);
  return (
    <Card aria-label={t("reports.tabs.templates")} aria-busy={templates.isFetching}>
      {templates.isError && !items ? (
        <LoadFailure error={templates.error} />
      ) : !items ? (
        <LoadingRows rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={LayoutTemplate}
          title={t("reports.templates.empty.title")}
          body={t("reports.templates.empty.body")}
        />
      ) : (
        <>
          <ul className="divide-y divide-line">
            {items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((template) => (
              <TemplateRow key={template.id} template={template} />
            ))}
          </ul>
          <ListPager
            page={page}
            pageSize={PAGE_SIZE}
            total={items.length}
            onPage={setPage}
            label={t("reports.templates.pager")}
          />
        </>
      )}
    </Card>
  );
}
