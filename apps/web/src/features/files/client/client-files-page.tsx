import type { SharedFile } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyName } from "@/shared/agency/agency-context";
import { LoadFailure } from "@/shared/ui/load-failure";
import { sizeOf } from "@/shared/ui/file-list";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { ListPager } from "@/shared/ui/list-pager";
import { PageHeader } from "@/shared/ui/page-header";
import { filesApi } from "../files-api";
import { refreshFiles, sharedPageQuery } from "../files-queries";
import { FileToolbar } from "../filters/file-toolbar";
import { useFileFilters } from "../filters/use-file-filters";
import { PreviewDialog } from "../preview/preview-dialog";
import { DownloadLink } from "../staff/file-actions";
import { FileCollection } from "../view/file-collection";
import { FilesEmpty } from "../view/files-empty";
import { FilesSkeleton } from "../view/files-skeleton";
import { useCollectionView } from "@/shared/ui/view-switch";

const STATUSES = ["new"] as const;

/** What the agency shared with this client's company. */
export function ClientFilesPage() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const agency = useAgencyName();
  const queryClient = useQueryClient();
  const filters = useFileFilters<(typeof STATUSES)[number]>();
  const [view, setView] = useCollectionView("cpsdesk.files-view");
  const [opened, setOpened] = useState<SharedFile | null>(null);
  const files = useQuery(sharedPageQuery(filters.query));
  const items = files.data?.items ?? [];
  const seen = useMutation({
    mutationFn: filesApi.markSeen,
    onSuccess: () => refreshFiles(queryClient),
  });
  const open = (file: SharedFile) => {
    setOpened(file);
    if (file.isNew) seen.mutate(file.id);
  };
  const downloaded = (file: SharedFile) => file.isNew && seen.mutate(file.id);

  return (
    <section>
      <PageHeader
        title={t("files.client.title")}
        description={t("files.client.subtitle", { agency: isolate(agency) })}
      />
      <FileToolbar
        filters={filters}
        statuses={STATUSES}
        kinds={files.data?.kinds}
        total={files.data?.total}
        view={view}
        onView={setView}
        searchLabel={t("files.search.client")}
      />
      <div aria-busy={files.isFetching} aria-live="polite">
        {files.isPending && <FilesSkeleton />}
        {files.isError && !files.data && <LoadFailure error={files.error} />}
        {files.data && items.length === 0 && (
          <FilesEmpty
            filtered={filters.isFiltered}
            onClear={filters.clear}
            hint={t("files.empty.clientHint")}
          />
        )}
        {items.length > 0 && (
          <FileCollection
            files={items}
            view={view}
            label={t("files.client.title")}
            dateOf={(file) => file.sharedAt}
            onOpen={open}
            details={(file) =>
              file.isNew && <Badge className="self-start">{t("files.status.new")}</Badge>
            }
            actions={(file) => (
              <DownloadLink
                url={file.downloadUrl}
                name={file.name}
                onClick={() => downloaded(file)}
              />
            )}
          />
        )}
      </div>
      {files.data && (
        <div className="mt-4">
          <ListPager
            page={files.data.page}
            pageSize={files.data.pageSize}
            total={files.data.total}
            onPage={filters.setPage}
            label={t("files.pager")}
          />
        </div>
      )}
      <PreviewDialog
        file={opened}
        onClose={() => setOpened(null)}
        description={
          opened && (
            <>
              <span dir="ltr">{sizeOf(opened.sizeBytes, t)}</span> · {formatDate(opened.sharedAt)}
            </>
          )
        }
      />
    </section>
  );
}
