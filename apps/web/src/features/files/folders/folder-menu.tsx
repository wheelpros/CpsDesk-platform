import { LIBRARY_FOLDER_NAME_MAX_LENGTH, type LibraryFolder } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { toast } from "@/shared/ui/sonner";
import { filesApi } from "../files-api";
import { refreshFiles } from "../files-queries";
import { NameDialog } from "../name-dialog";
import { folderProblem } from "./folder-problem";

interface FolderMenuProps {
  folder: LibraryFolder;
  onDeleted: () => void;
}

/** Rename or delete the open folder. Deleting keeps its files, so nothing is typed. */
export function FolderMenu({ folder, onDeleted }: FolderMenuProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<"rename" | "delete" | null>(null);
  const remove = useMutation({
    mutationFn: () => filesApi.removeFolder(folder.id),
    onSuccess: async () => {
      toast.warning(t("files.toast.folderDeleted", { name: isolate(folder.name) }));
      setOpen(null);
      onDeleted();
      await refreshFiles(queryClient);
    },
  });
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("files.folders.options", { name: folder.name })}
          >
            <Ellipsis aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-40">
          <DropdownMenuItem onSelect={() => setOpen("rename")}>
            <Pencil aria-hidden />
            {t("files.rename.action")}
          </DropdownMenuItem>
          <DropdownMenuItem variant="danger" onSelect={() => setOpen("delete")}>
            <Trash2 aria-hidden />
            {t("files.folders.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NameDialog
        open={open === "rename"}
        onClose={() => setOpen(null)}
        title={t("files.folders.rename")}
        label={t("files.folders.name")}
        submitLabel={t("shared.save")}
        initial={folder.name}
        maxLength={LIBRARY_FOLDER_NAME_MAX_LENGTH}
        save={(name) => filesApi.renameFolder(folder.id, name)}
        savedMessage={t("files.toast.folderRenamed")}
        problemOf={folderProblem}
      />
      <ConfirmDialog
        open={open === "delete"}
        onOpenChange={(next) => !next && setOpen(null)}
        title={t("files.folders.deleteTitle")}
        description={t("files.folders.deleteBody", { name: isolate(folder.name) })}
        confirmLabel={t("files.folders.delete")}
        cancelLabel={t("shared.cancel")}
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      >
        {remove.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(remove.error, t)}
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
