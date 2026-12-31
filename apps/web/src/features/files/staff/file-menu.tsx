import type { LibraryFile } from "@cpsdesk/contracts";
import { Download, Eye, FolderInput, Pencil, Share2, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PopupAction } from "@/shared/ui/actions/popup-action";
import { RowMenu } from "@/shared/ui/actions/row-menu";

export type FileAction = "share" | "rename" | "move" | "delete";

const OWNER_ACTIONS = [
  { key: "share", icon: Share2 },
  { key: "rename", icon: Pencil },
  { key: "move", icon: FolderInput },
  { key: "delete", icon: Trash2, tone: "danger" },
] as const satisfies readonly (Pick<PopupAction, "icon" | "tone"> & { key: FileAction })[];

interface FileMenuProps {
  file: LibraryFile;
  onOpen: () => void;
  onAction: (action: FileAction, file: LibraryFile) => void;
}

/** Open and download for anyone who sees the file; everything else is its owner's. */
export function FileMenu({ file, onOpen, onAction }: FileMenuProps) {
  const { t } = useTranslation();
  const everyone: PopupAction[] = [
    { key: "open", label: t("files.openShort"), icon: Eye, onSelect: onOpen },
    {
      key: "download",
      label: t("files.downloadShort"),
      icon: Download,
      href: file.downloadUrl,
    },
  ];
  const owner = OWNER_ACTIONS.map((action) => ({
    ...action,
    label: t(`files.${action.key}.action`),
    onSelect: () => onAction(action.key, file),
  }));
  return (
    <RowMenu
      label={t("files.more", { name: file.name })}
      title={file.name}
      actions={file.mine ? [...everyone, ...owner] : everyone}
    />
  );
}
