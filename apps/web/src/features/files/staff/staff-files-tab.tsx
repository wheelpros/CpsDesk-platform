import {
  LIBRARY_FOLDER_NAME_MAX_LENGTH,
  LIBRARY_STATUSES,
  type LibraryFile,
  type LibraryStatus,
} from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { FolderOpen } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CollectionEmpty } from "@/shared/ui/collection/collection-empty";
import { CollectionSkeleton } from "@/shared/ui/collection/collection-skeleton";
import { RecordCollection } from "@/shared/ui/collection/record-collection";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { useCollectionView } from "@/shared/ui/view-switch";
import { filesApi } from "../files-api";
import { audienceOptionsQuery, foldersQuery, libraryPageQuery } from "../files-queries";
import { FileToolbar } from "../filters/file-toolbar";
import { useFileFilters } from "../filters/use-file-filters";
import { FolderHits } from "../folders/folder-hits";
import { matchingFolders } from "../folders/folder-lists";
import { FolderMenu } from "../folders/folder-menu";
import { FolderPicker } from "../folders/folder-picker";
import { folderProblem } from "../folders/folder-problem";
import { NameDialog } from "../name-dialog";
import { DropOverlay } from "../upload/drop-overlay";
import { UploadDialog } from "../upload/upload-dialog";
import { useFileRecord } from "../view/use-file-record";
import { AudienceBadges } from "./audience-badges";
import { ClientFilter } from "./client-filter";
import { FileDialogs } from "./dialogs/file-dialogs";
import { StaffPreview } from "./dialogs/staff-preview";
import { FileFigures } from "./file-figures";
import { FileMenu, type FileAction } from "./file-menu";
import type { FilesDesk } from "./use-files-desk";

/** A staff member's library: their own files, and what colleagues shared with them. */
export function StaffFilesTab({ desk }: { desk: FilesDesk }) {
  const { t } = useTranslation();
  const filters = useFileFilters<LibraryStatus>();
  const [view, setView] = useCollectionView("cpsdesk.files-view");
  const [opened, setOpened] = useState<string | null>(null);
  const [acting, setActing] = useState<{ action: FileAction; file: LibraryFile } | null>(null);
  const toRecord = useFileRecord();

  const folders = useQuery(foldersQuery);
  const options = useQuery(audienceOptionsQuery);
  const { folder, client, status } = filters.values;
  const files = useQuery(
    libraryPageQuery({
      ...filters.query,
      folder: folder ?? undefined,
      client: client ?? undefined,
    }),
  );
  const allFolders = folders.data?.items ?? [];
  const openFolder = allFolders.find((item) => item.id === folder) ?? null;
  const items = files.data?.items ?? [];
  const act = (action: FileAction, file: LibraryFile) => setActing({ action, file });

  return (
    <>
      <input {...desk.drop.getInputProps({ "aria-label": t("files.upload.choose") })} />
      <FileFigures
        counts={files.data?.counts}
        chosen={status}
        onChoose={(next) => filters.set({ status: next })}
      />
      <FileToolbar
        filters={filters}
        statuses={LIBRARY_STATUSES}
        kinds={files.data?.kinds}
        total={files.data?.total}
        view={view}
        onView={setView}
        searchLabel={t("files.search.staff")}
        folder={
          <>
            <FolderPicker
              folders={allFolders}
              value={folder}
              onChange={(next) => filters.set({ folder: next, kind: null })}
              noneLabel={t("files.folders.allFiles")}
              onCreate={() => desk.setCreatingFolder(true)}
              className="max-tablet:max-w-none max-tablet:flex-1"
            />
            {openFolder && (
              <FolderMenu
                key={openFolder.id}
                folder={openFolder}
                onDeleted={() => filters.set({ folder: null })}
              />
            )}
          </>
        }
        client={
          <ClientFilter
            clients={options.data?.clients ?? []}
            value={client}
            onChange={(next) => filters.set({ client: next })}
          />
        }
        hits={
          <FolderHits
            hits={matchingFolders(allFolders, filters.typed)}
            onPick={(id) => {
              filters.search("");
              filters.set({ folder: id, kind: null });
            }}
          />
        }
      />
      <div aria-busy={files.isFetching} aria-live="polite">
        {files.isPending && <CollectionSkeleton />}
        {files.isError && !files.data && <LoadFailure error={files.error} />}
        {files.data && items.length === 0 && (
          <CollectionEmpty
            filtered={filters.isFiltered && !filters.isWholeFolder}
            onClear={filters.clear}
            icon={FolderOpen}
            title={t(folder ? "files.empty.folder" : "files.empty.none")}
            hint={t(folder ? "files.empty.folderHint" : "files.empty.staffHint")}
          />
        )}
        {items.length > 0 && (
          <RecordCollection
            view={view}
            label={t("documents.tabs.files")}
            records={items.map((file) =>
              toRecord(file, {
                date: file.createdAt,
                folder: folder ? undefined : file.folder?.name,
                status: <AudienceBadges file={file} />,
                onOpen: () => setOpened(file.id),
                actions: <FileMenu file={file} onOpen={() => setOpened(file.id)} onAction={act} />,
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
      {desk.drop.isDragActive && <DropOverlay folder={openFolder?.name ?? null} />}

      <StaffPreview
        file={items.find((file) => file.id === opened) ?? null}
        onClose={() => setOpened(null)}
        onShare={(file) => {
          setOpened(null);
          act("share", file);
        }}
      />
      <FileDialogs
        action={acting?.action ?? null}
        file={acting?.file ?? null}
        onClose={() => setActing(null)}
      />
      <UploadDialog files={desk.chosen} folderId={folder} onClose={desk.clearChosen} />
      <NameDialog
        open={desk.creatingFolder}
        onClose={() => desk.setCreatingFolder(false)}
        title={t("files.folders.create")}
        label={t("files.folders.name")}
        submitLabel={t("files.folders.submit")}
        initial=""
        maxLength={LIBRARY_FOLDER_NAME_MAX_LENGTH}
        save={filesApi.createFolder}
        onSaved={(created) => filters.set({ folder: created.id, kind: null })}
        savedMessage={t("files.toast.folderCreated")}
        problemOf={folderProblem}
      />
    </>
  );
}
