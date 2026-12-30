import type { SharedFile } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderOpen } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { CollectionEmpty } from "@/shared/ui/collection/collection-empty";
import { CollectionSkeleton } from "@/shared/ui/collection/collection-skeleton";
import { RecordCollection } from "@/shared/ui/collection/record-collection";
import { sizeOf } from "@/shared/ui/file-list";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { useCollectionView } from "@/shared/ui/view-switch";
import { filesApi } from "../files-api";
import { refreshFiles, sharedPageQuery } from "../files-queries";
import { FileToolbar } from "../filters/file-toolbar";
import { useFileFilters } from "../filters/use-file-filters";
import { PreviewDialog } from "../preview/preview-dialog";
import { DownloadLink } from "../view/download-link";
import { useFileRecord } from "../view/use-file-record";

const STATUSES = ["new"] as const;

/** What the agency shared with this client's company. */
export function ClientFilesTab() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const queryClient = useQueryClient();
  const filters = useFileFilters<(typeof STATUSES)[number]>();
  const [view, setView] = useCollectionView("cpsdesk.files-view");
  const [opened, setOpened] = useState<SharedFile | null>(null);
  const toRecord = useFileRecord();
  const files = useQuery(sharedPageQuery(filters.query));
  const items = files.data?.items ?? [];
  const seen = useMutation({
    mutationFn: filesApi.markSeen,
    onSuccess: () => refreshFiles(queryClient),
  });
  const markSeen = (file: SharedFile) => {
    if (file.isNew) seen.mutate(file.id);
  };
  const open = (file: SharedFile) => {
    setOpened(file);
    markSeen(file);
  };

  return (
    <>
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
        {files.isPending && <CollectionSkeleton />}
        {files.isError && !files.data && <LoadFailure error={files.error} />}
        {files.data && items.length === 0 && (
          <CollectionEmpty
            filtered={filters.isFiltered}
            onClear={filters.clear}
            icon={FolderOpen}
            title={t("files.empty.none")}
            hint={t("files.empty.clientHint")}
          />
        )}
        {items.length > 0 && (
          <RecordCollection
            view={view}
            label={t("documents.tabs.files")}
            records={items.map((file) =>
              toRecord(file, {
                date: file.sharedAt,
                status: file.isNew && <Badge>{t("files.status.new")}</Badge>,
                onOpen: () => open(file),
                actions: (
                  <DownloadLink
                    url={file.downloadUrl}
                    name={file.name}
                    onClick={() => markSeen(file)}
                  />
                ),
              }),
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
    </>
  );
}
