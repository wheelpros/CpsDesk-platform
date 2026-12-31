import { LIBRARY_FILE_NAME_MAX_LENGTH, type LibraryFile } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ShareDialog } from "../../audience/share-dialog";
import { filesApi } from "../../files-api";
import { MoveDialog } from "../../folders/move-dialog";
import { NameDialog } from "../../name-dialog";
import { DeleteFileDialog } from "./delete-file-dialog";
import type { FileAction } from "../file-menu";

interface FileDialogsProps {
  action: FileAction | null;
  file: LibraryFile | null;
  onClose: () => void;
}

/** "report.final.pdf" is renamed up to its last dot. */
function splitName(name: string): { base: string; extension: string } {
  const dot = name.lastIndexOf(".");
  return dot > 0
    ? { base: name.slice(0, dot), extension: name.slice(dot) }
    : { base: name, extension: "" };
}

/** The pop-up for whatever was chosen on one of the reader's own files. */
export function FileDialogs({ action, file, onClose }: FileDialogsProps) {
  const { t } = useTranslation();
  if (!file) return null;
  const { base, extension } = splitName(file.name);
  return (
    <>
      <ShareDialog file={action === "share" ? file : null} onClose={onClose} />
      <MoveDialog file={action === "move" ? file : null} onClose={onClose} />
      <NameDialog
        key={`rename-${file.id}`}
        open={action === "rename"}
        onClose={onClose}
        title={t("files.rename.title")}
        label={t("files.rename.label")}
        submitLabel={t("shared.save")}
        initial={base}
        suffix={extension}
        maxLength={LIBRARY_FILE_NAME_MAX_LENGTH}
        save={(name) => filesApi.update(file.id, { name })}
        savedMessage={t("files.toast.renamed")}
      />
      <DeleteFileDialog
        key={`delete-${file.id}`}
        file={file}
        open={action === "delete"}
        onClose={onClose}
      />
    </>
  );
}
