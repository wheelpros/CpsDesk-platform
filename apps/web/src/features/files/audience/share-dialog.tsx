import type { LibraryFile } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { toast } from "@/shared/ui/sonner";
import { filesApi } from "../files-api";
import { refreshFiles } from "../files-queries";
import { audienceOf, isComplete, toTeam } from "./audience-draft";
import { AudienceFields } from "./audience-fields";

interface ShareDialogProps {
  file: LibraryFile | null;
  onClose: () => void;
}

/** Who can see one of the reader's own files. */
export function ShareDialog({ file, onClose }: ShareDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && onClose()}>
      {file && (
        <DialogContent closeLabel={t("shared.close")} className="max-w-130">
          <DialogHeader>
            <DialogTitle>{t("files.share.title")}</DialogTitle>
            <DialogDescription>
              <bdi>{file.name}</bdi>
            </DialogDescription>
          </DialogHeader>
          <ShareForm key={file.id} file={file} onClose={onClose} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function ShareForm({ file, onClose }: { file: LibraryFile; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(() => audienceOf(file));
  const save = useMutation({
    mutationFn: () =>
      filesApi.setAudience(file.id, { team: toTeam(draft), clientIds: draft.clientIds }),
    onSuccess: async () => {
      toast.success(t("files.toast.audienceSaved"));
      onClose();
      await refreshFiles(queryClient);
    },
  });
  return (
    <>
      <AudienceFields
        value={draft}
        onChange={setDraft}
        current={{ people: file.team?.people ?? [], clients: file.clients }}
      />
      {save.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(save.error, t)}
        </p>
      )}
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          {t("shared.cancel")}
        </Button>
        <Button
          onClick={() => save.mutate()}
          disabled={!isComplete(draft) || save.isPending}
          aria-busy={save.isPending}
        >
          {t("shared.save")}
        </Button>
      </DialogFooter>
    </>
  );
}
