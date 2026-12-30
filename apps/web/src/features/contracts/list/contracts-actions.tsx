import { Files, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { TemplatesDialog } from "../templates/templates-dialog";
import { UploadContractDialog } from "../upload/upload-contract-dialog";
import { NewContractLink } from "./new-contract-link";

/** The page header's buttons while the Contracts tab is open, for people who may create one. */
export function ContractsActions() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<"templates" | "upload" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <Button
        variant="secondary"
        className="max-tablet:flex-1"
        onClick={() => setOpen("templates")}
      >
        <Files aria-hidden />
        {t("contracts.templates.title")}
      </Button>
      <Button variant="secondary" className="max-tablet:flex-1" onClick={() => setOpen("upload")}>
        <Upload aria-hidden />
        {t("contracts.upload.title")}
      </Button>
      <NewContractLink className="max-tablet:w-full" />
      {open === "templates" && <TemplatesDialog onClose={close} />}
      {open === "upload" && <UploadContractDialog onClose={close} />}
    </>
  );
}
