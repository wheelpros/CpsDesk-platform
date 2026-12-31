import type { ClientFile } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UploadTileFace, uploadTileClassName } from "@/shared/ui/files/tiles/upload-tile-face";
import { cn } from "@/shared/lib/cn";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { LoadFailure } from "@/shared/ui/load-failure";
import { sizeOf } from "@/shared/ui/file-list";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { RecordCollection } from "@/shared/ui/collection/record-collection";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { ListPager } from "@/shared/ui/list-pager";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/sonner";
import { filesApi } from "../files-api";
import { clientFilesQuery, refreshFiles } from "../files-queries";
import { PreviewDialog } from "../preview/preview-dialog";
import { UploadDialog } from "../upload/upload-dialog";
import { useFileDrop } from "../upload/use-file-drop";
import { DownloadLink } from "../view/download-link";
import { useFileRecord } from "../view/use-file-record";

/** A client profile's Files shared: everything any colleague shared with this client. */
export function ClientFilesPanel({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const can = useCan();
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<ClientFile | null>(null);
  const [stopping, setStopping] = useState<ClientFile | null>(null);
  const [chosen, setChosen] = useState<File[]>([]);
  const drop = useFileDrop(setChosen, !can("pages.files"));
  const toRecord = useFileRecord();
  const files = useQuery(clientFilesQuery(clientId, page));
  const items = files.data?.items ?? [];

  return (
    <Card aria-labelledby="client-files-title" className="mb-5.5">
      <input {...drop.getInputProps({ "aria-label": t("files.upload.choose") })} />
      <CardHeader>
        <div>
          <CardTitle id="client-files-title">{t("files.profile.title")}</CardTitle>
          <CardDescription>{t("files.profile.hint")}</CardDescription>
        </div>
      </CardHeader>
      <div className="px-4 py-4 tablet:px-6">
        {can("pages.files") && (
          <button
            type="button"
            className={cn(uploadTileClassName, "mb-4 w-44 max-w-full")}
            onClick={drop.open}
          >
            <UploadTileFace
              kind="documents"
              label={t("files.profile.share")}
              hint={t("files.errors.tooBig")}
            />
          </button>
        )}
        {files.isPending && <Skeleton className="h-24" />}
        {files.isError && !files.data && <LoadFailure error={files.error} />}
        {files.data && items.length === 0 && (
          <p className="text-[13px] text-ink-muted">{t("files.profile.none")}</p>
        )}
        {items.length > 0 && (
          <RecordCollection
            view="list"
            label={t("files.profile.title")}
            records={items.map((file) =>
              toRecord(file, {
                date: file.sharedAt,
                status: <SharedBy name={file.sharedBy.name} />,
                onOpen: () => setOpened(file),
                actions: <DownloadLink url={file.downloadUrl} name={file.name} />,
              }),
            )}
          />
        )}
      </div>
      {files.data && (
        <ListPager
          page={files.data.page}
          pageSize={files.data.pageSize}
          total={files.data.total}
          onPage={setPage}
          label={t("files.pager")}
        />
      )}
      <ProfilePreview
        file={opened}
        onClose={() => setOpened(null)}
        onStop={(file) => {
          setOpened(null);
          setStopping(file);
        }}
      />
      {stopping && (
        <StopSharingDialog file={stopping} clientId={clientId} onClose={() => setStopping(null)} />
      )}
      <UploadDialog
        files={chosen}
        folderId={null}
        clientId={clientId}
        onClose={() => setChosen([])}
      />
    </Card>
  );
}

function SharedBy({ name }: { name: string }) {
  const { t } = useTranslation();
  return (
    <span className="text-xs text-ink-muted">
      {t("files.profile.sharedBy", { name: isolate(name) })}
    </span>
  );
}

interface ProfilePreviewProps {
  file: ClientFile | null;
  onClose: () => void;
  onStop: (file: ClientFile) => void;
}

function ProfilePreview({ file, onClose, onStop }: ProfilePreviewProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <PreviewDialog
      file={file}
      onClose={onClose}
      description={
        file && (
          <>
            <span dir="ltr">{sizeOf(file.sizeBytes, t)}</span> · {formatDate(file.sharedAt)} ·{" "}
            <SharedBy name={file.sharedBy.name} />
          </>
        )
      }
      actions={
        file?.canStopSharing && (
          <Button variant="secondary" onClick={() => onStop(file)}>
            {t("files.share.stop")}
          </Button>
        )
      }
    />
  );
}

interface StopSharingDialogProps {
  file: ClientFile;
  clientId: string;
  onClose: () => void;
}

function StopSharingDialog({ file, clientId, onClose }: StopSharingDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const stop = useMutation({
    mutationFn: () => filesApi.stopSharing(file.id, clientId),
    onSuccess: async () => {
      toast.warning(t("files.toast.stopped"));
      onClose();
      await refreshFiles(queryClient);
    },
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("files.profile.stopTitle")}
      description={t("files.profile.stopBody", { name: isolate(file.name) })}
      confirmLabel={t("files.share.stop")}
      cancelLabel={t("shared.cancel")}
      pending={stop.isPending}
      onConfirm={() => stop.mutate()}
    >
      {stop.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(stop.error, t)}
        </p>
      )}
    </ConfirmDialog>
  );
}
