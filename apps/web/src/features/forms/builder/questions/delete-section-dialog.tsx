import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import type { DraftSection } from "../draft/draft";

interface DeleteSectionDialogProps {
  section: DraftSection;
  onClose: () => void;
  onKeep: () => void;
  onDelete: () => void;
}

/** Three ways out, so not the shared confirmation: cancel, keep the questions, or delete them too. */
export function DeleteSectionDialog({
  section,
  onClose,
  onKeep,
  onDelete,
}: DeleteSectionDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t("shared.close")}>
        <DialogHeader>
          <DialogTitle>{t("forms.deleteSection.title")}</DialogTitle>
          <DialogDescription>
            {t("forms.deleteSection.body", {
              name: isolate(section.title || t("forms.builder.untitledSection")),
              count: section.questions.length,
            })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="danger" className="max-tablet:h-11.5" onClick={onDelete}>
            {t("forms.deleteSection.delete")}
          </Button>
          <Button className="max-tablet:h-11.5" onClick={onKeep}>
            {t("forms.deleteSection.keep")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
