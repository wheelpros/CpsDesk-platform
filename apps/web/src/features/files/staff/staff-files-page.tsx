import {
  LIBRARY_FOLDER_NAME_MAX_LENGTH,
  LIBRARY_STATUSES,
  type LibraryFile,
} from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Folder, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { ListPager } from "@/shared/ui/list-pager";
import { PageHeader } from "@/shared/ui/page-header";
import { filesApi } from "../files-api";
import { audienceOptionsQuery, foldersQuery, libraryPageQuery } from "../files-queries";
import { FileToolbar } from "../filters/file-toolbar";
import { useFileFilters } from "../filters/use-file-filters";
import { matchingFolders } from "../folders/folder-lists";
import { FolderMenu } from "../folders/folder-menu";
import { FolderPicker } from "../folders/folder-picker";
import { NameDialog } from "../name-dialog";
import { UploadDialog } from "../upload/upload-dialog";
import { useFileDrop } from "../upload/use-file-drop";
import { FileCollection } from "../view/file-collection";
import { FilesEmpty } from "../view/files-empty";
import { FilesSkeleton } from "../view/files-skeleton";
import { useCollectionView } from "@/shared/ui/view-switch";
import { AudienceBadges } from "./audience-badges";
import { DropOverlay } from "./drop-overlay";
import { FileActions, type FileAction } from "./file-actions";
import { FileDialogs } from "./file-dialogs";
import { StaffPreview } from "./staff-preview";

type Status = (typeof LIBRARY_STATUSES)[number];

/** A staff member's library: their own files, and what colleagues shared with them. */
export function StaffFilesPage() {
  const { t } = useTranslation();
  const filters = useFileFilters<Status>();
  const [view, setView] = useCollectionView("cpsdesk.files-view");
  const [opened, setOpened] = useState<string | null>(null);
  const [acting, setActing] = useState<{ action: FileAction; file: LibraryFile } | null>(null);
  const [chosen, setChosen] = useState<File[]>([]);
  const [creating, setCreating] = useState(false);
  const drop = useFileDrop(setChosen);

  const folders = useQuery(foldersQuery);
  const options = useQuery(audienceOptionsQuery);
  const { folder, client } = filters.values;
  const files = useQuery(
    libraryPageQuery({
      ...filters.query,
      folder: folder ?? undefined,
      client: client ?? undefined,
    }),
  );
  const allFolders = folders.data?.items ?? [];
  const openFolder = allFolders.find((item) => item.id === folder) ?? null;
  const clients = options.data?.clients ?? [];
  const items = files.data?.items ?? [];
  const previewed = items.find((file) => file.id === opened) ?? null;
  const act = (action: FileAction, file: LibraryFile) => setActing({ action, file });

  return (
    <section {...drop.getRootProps({ className: "relative min-h-[70dvh]" })}>
      <input {...drop.getInputProps({ "aria-label": t("files.upload.choose") })} />
      <PageHeader
        title={t("nav.files")}
        description={
          <>
            {t("files.staff.subtitle")}{" "}
            <span className="max-tablet:hidden">{t("files.staff.dropHint")}</span>
          </>
        }
        actions={
          <Button onClick={drop.open}>
            <Upload aria-hidden />
            {t("files.upload.action")}
          </Button>
        }
        className="flex-nowrap"
        actionsClassName="shrink-0"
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
              onCreate={() => setCreating(true)}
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
          <Combobox
            label={t("files.filters.client")}
            placeholder={
              clients.find((item) => item.id === client)?.name ?? t("files.filters.client")
            }
            searchPlaceholder={t("files.audience.searchClients")}
            emptyText={t("files.audience.noClients")}
            options={[
              { value: "", label: t("files.filters.anyClient") },
              ...clients.map((item) => ({ value: item.id, label: item.name })),
            ]}
            onSelect={(option) => filters.set({ client: option.value || null })}
            className="font-bold text-ink tablet:w-auto tablet:max-w-56"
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
        {files.isPending && <FilesSkeleton />}
        {files.isError && !files.data && <LoadFailure error={files.error} />}
        {files.data && items.length === 0 && (
          <FilesEmpty
            filtered={filters.isFiltered}
            onClear={filters.clear}
            hint={t("files.empty.staffHint")}
          />
        )}
        {items.length > 0 && (
          <FileCollection
            files={items}
            view={view}
            label={t("nav.files")}
            dateOf={(file) => file.createdAt}
            onOpen={(file) => setOpened(file.id)}
            details={(file) => <AudienceBadges file={file} showFolder={!folder} />}
            actions={(file) => <FileActions file={file} onAction={act} />}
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
      {drop.isDragActive && <DropOverlay folder={openFolder?.name ?? null} />}

      <StaffPreview
        file={previewed}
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
      <UploadDialog files={chosen} folderId={folder} onClose={() => setChosen([])} />
      <NameDialog
        open={creating}
        onClose={() => setCreating(false)}
        title={t("files.folders.create")}
        label={t("files.folders.name")}
        submitLabel={t("files.folders.submit")}
        initial=""
        maxLength={LIBRARY_FOLDER_NAME_MAX_LENGTH}
        save={filesApi.createFolder}
        onSaved={(created) => filters.set({ folder: created.id, kind: null })}
        savedMessage={t("files.toast.folderCreated")}
      />
    </section>
  );
}

interface FolderHitsProps {
  hits: readonly { id: string; name: string }[];
  onPick: (id: string) => void;
}

/** Folders whose name the search matches, to jump to. */
function FolderHits({ hits, onPick }: FolderHitsProps) {
  const { t } = useTranslation();
  if (!hits.length) return null;
  return (
    <ul aria-label={t("files.folders.matches")} className="flex flex-wrap gap-2">
      {hits.map((hit) => (
        <li key={hit.id} className="min-w-0">
          <Button variant="soft" size="sm" className="max-w-full" onClick={() => onPick(hit.id)}>
            <Folder aria-hidden />
            <bdi className="truncate">{hit.name}</bdi>
          </Button>
        </li>
      ))}
    </ul>
  );
}
