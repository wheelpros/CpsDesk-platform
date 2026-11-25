import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { sizeOf } from "@/features/projects/file-list";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { AudienceFields } from "../audience/audience-fields";
import { emptyAudience, isComplete, toTeam, type AudienceDraft } from "../audience/audience-draft";
import { useUploads } from "./uploads-context";

interface UploadDialogProps {
  /** The chosen files; none keeps the dialog closed. */
  files: readonly File[];
  folderId: string | null;
  /** Already chosen when uploading from a client's profile. */
  clientId?: string;
  onClose: () => void;
}

/** What was chosen, and who may see it, before anything is sent. */
export function UploadDialog({ files, folderId, clientId, onClose }: UploadDialogProps) {
  const { t } = useTranslation();
  const uploads = useUploads();
  const [draft, setDraft] = useState<AudienceDraft>(emptyAudience);
  const open = files.length > 0;
  useEffect(() => {
    if (open) setDraft({ ...emptyAudience(), clientIds: clientId ? [clientId] : [] });
  }, [open, clientId]);

  function upload() {
    uploads.start(files, { folderId, team: toTeam(draft), clientIds: draft.clientIds });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent closeLabel={t("shared.close")} className="max-w-130">
        <DialogHeader>
          <DialogTitle>{t("files.upload.title")}</DialogTitle>
          <DialogDescription>{t("files.upload.hint")}</DialogDescription>
        </DialogHeader>
        <ul className="grid max-h-32 gap-1.5 overflow-y-auto rounded-control bg-field p-3 text-[13px]">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="flex justify-between gap-3">
              <span className="flex min-w-0">
                <bdi className="truncate font-bold">{file.name}</bdi>
              </span>
              <span className="shrink-0 tabular-nums">{sizeOf(file.size, t)}</span>
            </li>
          ))}
        </ul>
        <AudienceFields value={draft} onChange={setDraft} />
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            {t("shared.cancel")}
          </Button>
          <Button onClick={upload} disabled={!isComplete(draft)}>
            {t("files.upload.submit", { count: files.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
