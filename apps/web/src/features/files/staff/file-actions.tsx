import type { LibraryFile } from "@cpsdesk/contracts";
import { Download, Ellipsis, FolderInput, Pencil, Share2, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export type FileAction = "share" | "rename" | "move" | "delete";

interface FileActionsProps {
  file: LibraryFile;
  onAction: (action: FileAction, file: LibraryFile) => void;
}

/** Download for anyone who sees it; everything else is its owner's. */
export function FileActions({ file, onAction }: FileActionsProps) {
  const { t } = useTranslation();
  const { name } = file;
  return (
    <>
      {file.mine && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("files.share.actionFor", { name })}
          onClick={() => onAction("share", file)}
        >
          <Share2 aria-hidden />
        </Button>
      )}
      <DownloadLink url={file.downloadUrl} name={name} />
      {file.mine && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={t("files.more", { name })}>
              <Ellipsis aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-40">
            <DropdownMenuItem onSelect={() => onAction("rename", file)}>
              <Pencil aria-hidden />
              {t("files.rename.action")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onAction("move", file)}>
              <FolderInput aria-hidden />
              {t("files.move.action")}
            </DropdownMenuItem>
            <DropdownMenuItem variant="danger" onSelect={() => onAction("delete", file)}>
              <Trash2 aria-hidden />
              {t("files.delete.action")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </>
  );
}

interface DownloadLinkProps {
  url: string;
  name: string;
  onClick?: () => void;
}

export function DownloadLink({ url, name, onClick }: DownloadLinkProps) {
  const { t } = useTranslation();
  return (
    <Button asChild variant="ghost" size="icon">
      <a href={url} onClick={onClick} aria-label={t("files.download", { name })}>
        <Download aria-hidden />
      </a>
    </Button>
  );
}
