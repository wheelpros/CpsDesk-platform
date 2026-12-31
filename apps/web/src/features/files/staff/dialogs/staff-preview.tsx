import type { FileAudience, LibraryFile } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { sizeOf } from "@/shared/ui/file-list";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { filesApi } from "../../files-api";
import { refreshFiles } from "../../files-queries";
import { PreviewDialog } from "../../preview/preview-dialog";

interface StaffPreviewProps {
  file: LibraryFile | null;
  onClose: () => void;
  onShare: (file: LibraryFile) => void;
}

/** A library file in a pop-up, with who it is shared with when it is the reader's own. */
export function StaffPreview({ file, onClose, onShare }: StaffPreviewProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <PreviewDialog
      file={file}
      onClose={onClose}
      description={
        file && (
          <>
            <span dir="ltr">{sizeOf(file.sizeBytes, t)}</span> · {formatDate(file.createdAt)}
            {!file.mine && <> · {t("files.badge.from", { name: isolate(file.owner.name) })}</>}
          </>
        )
      }
      actions={
        file?.mine && (
          <Button variant="secondary" onClick={() => onShare(file)}>
            <Share2 aria-hidden />
            {t("files.share.action")}
          </Button>
        )
      }
    >
      {file?.mine && <SharedWith file={file} />}
    </PreviewDialog>
  );
}

function SharedWith({ file }: { file: LibraryFile }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const stop = useMutation({
    mutationFn: (clientId: string | null): Promise<unknown> =>
      clientId
        ? filesApi.stopSharing(file.id, clientId)
        : filesApi.setAudience(file.id, withoutTeam(file)),
    onSuccess: async () => {
      toast.warning(t("files.toast.stopped"));
      await refreshFiles(queryClient);
    },
  });
  const { team, clients } = file;
  if (team?.access === "none" && !clients.length) return null;
  return (
    <ul aria-label={t("files.share.with")} className="grid gap-2 text-[13px]">
      {team && team.access !== "none" && (
        <li className="flex items-center justify-between gap-3">
          <span className="min-w-0">
            {team.access === "everyone"
              ? t("files.audience.everyone")
              : team.people.map((person, index) => (
                  <span key={person.id}>
                    {index > 0 && t("files.listSeparator")}
                    <bdi>{person.name}</bdi>
                  </span>
                ))}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={stop.isPending}
            onClick={() => stop.mutate(null)}
            aria-label={t("files.share.stopTeam")}
          >
            {t("files.share.stop")}
          </Button>
        </li>
      )}
      {clients.map((client) => (
        <li key={client.id} className="flex items-center justify-between gap-3">
          <bdi className="min-w-0">{client.name}</bdi>
          <Button
            variant="secondary"
            size="sm"
            disabled={stop.isPending}
            onClick={() => stop.mutate(client.id)}
            aria-label={t("files.share.stopFor", { name: client.name })}
          >
            {t("files.share.stop")}
          </Button>
        </li>
      ))}
      {stop.isError && (
        <li role="alert" className="text-danger">
          {errorMessage(stop.error, t)}
        </li>
      )}
    </ul>
  );
}

const withoutTeam = (file: LibraryFile): FileAudience => ({
  team: { access: "none", userIds: [] },
  clientIds: file.clients.map((client) => client.id),
});
