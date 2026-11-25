import type { LibraryFile } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { foldersQuery, refreshFiles } from "../files-queries";
import { FolderPicker } from "./folder-picker";

interface MoveDialogProps {
  file: LibraryFile | null;
  onClose: () => void;
}

export function MoveDialog({ file, onClose }: MoveDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && onClose()}>
      {file && (
        <DialogContent closeLabel={t("shared.close")}>
          <DialogHeader>
            <DialogTitle>{t("files.move.title")}</DialogTitle>
            <DialogDescription>
              <bdi>{file.name}</bdi>
            </DialogDescription>
          </DialogHeader>
          <MoveForm key={file.id} file={file} onClose={onClose} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function MoveForm({ file, onClose }: { file: LibraryFile; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const folders = useQuery(foldersQuery);
  const [folderId, setFolderId] = useState(file.folder?.id ?? null);
  const move = useMutation({
    mutationFn: () => filesApi.update(file.id, { folderId }),
    onSuccess: async () => {
      toast.success(t("files.toast.moved"));
      onClose();
      await refreshFiles(queryClient);
    },
  });
  return (
    <>
      <FolderPicker
        folders={folders.data?.items ?? []}
        value={folderId}
        onChange={setFolderId}
        noneLabel={t("files.folders.noFolder")}
        className="w-full max-w-none"
      />
      {move.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(move.error, t)}
        </p>
      )}
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          {t("shared.cancel")}
        </Button>
        <Button onClick={() => move.mutate()} disabled={move.isPending} aria-busy={move.isPending}>
          {t("files.move.submit")}
        </Button>
      </DialogFooter>
    </>
  );
}
