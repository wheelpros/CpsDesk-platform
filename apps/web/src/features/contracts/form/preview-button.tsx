import { Eye } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { ContractPaper } from "../paper/contract-paper";
import type { PaperContract } from "../paper/paper-contract";
import { EditPartProvider, type EditPart } from "../paper/edit/paper-part";
import type { ContractPlace } from "./parts/contract-place";

interface PreviewButtonProps {
  contract: PaperContract;
  /** Goes to where a part of the contract is written. */
  onEdit: EditPart;
}

/** The contract as its client will read it, with what is missing marked. Any part leads to its question. */
export function PreviewButton({ contract, onEdit }: PreviewButtonProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const chosen = useRef<ContractPlace | null>(null);

  function choose(place: ContractPlace) {
    chosen.current = place;
    setOpen(false);
  }

  /** Only once the preview is gone, or it would hand the focus back to its own button. */
  function afterClose(event: Event) {
    const place = chosen.current;
    chosen.current = null;
    if (!place) return;
    event.preventDefault();
    onEdit(place);
  }

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        <Eye aria-hidden />
        {t("contracts.form.preview")}
      </Button>
      {open && (
        <SheetDialog
          title={t("contracts.form.preview")}
          description={t("contracts.form.previewHelp")}
          onClose={() => setOpen(false)}
          onCloseAutoFocus={afterClose}
        >
          <EditPartProvider value={choose}>
            <ContractPaper contract={contract} />
          </EditPartProvider>
        </SheetDialog>
      )}
    </>
  );
}
