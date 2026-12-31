import { Eye } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { ContractPaper } from "../paper/contract-paper";
import type { PaperContract } from "../paper/paper-contract";

/** The contract as its client will read it, with what is still missing marked. */
export function PreviewButton({ contract }: { contract: PaperContract }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        <Eye aria-hidden />
        {t("contracts.form.preview")}
      </Button>
      {open && (
        <SheetDialog title={t("contracts.form.preview")} onClose={() => setOpen(false)}>
          <ContractPaper contract={contract} />
        </SheetDialog>
      )}
    </>
  );
}
