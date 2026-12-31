import { FolderPlus, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import type { FilesDesk } from "./use-files-desk";

/** The page header's buttons while the Files tab is open. */
export function FilesActions({ desk }: { desk: FilesDesk }) {
  const { t } = useTranslation();
  return (
    <>
      <Button
        variant="secondary"
        className="max-tablet:flex-1"
        onClick={() => desk.setCreatingFolder(true)}
      >
        <FolderPlus aria-hidden />
        {t("files.folders.create")}
      </Button>
      <Button className="max-tablet:flex-1" onClick={desk.drop.open}>
        <Upload aria-hidden />
        {t("files.upload.action")}
      </Button>
    </>
  );
}
