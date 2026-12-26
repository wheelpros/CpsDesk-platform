import type { FormEventHandler, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { useCloseGuard } from "@/shared/ui/use-close-guard";

interface StaffFormDialogProps {
  title: string;
  description: ReactNode;
  submitLabel: string;
  /** Something was typed or chosen, so closing asks first. */
  changed: boolean;
  pending: boolean;
  /** Keeps saving off while something the form must show is still loading. */
  waiting?: boolean;
  error?: string | false;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClose: () => void;
  children: ReactNode;
}

/** The window every form about a staff member sits in. */
export function StaffFormDialog({
  title,
  description,
  submitLabel,
  changed,
  pending,
  waiting = false,
  error,
  onSubmit,
  onClose,
  children,
}: StaffFormDialogProps) {
  const { t } = useTranslation();
  const { requestClose, question } = useCloseGuard({ changed, close: onClose });
  return (
    <>
      <Dialog open onOpenChange={(open) => !open && requestClose()}>
        <DialogContent closeLabel={t("shared.close")}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <form noValidate className="grid gap-4" onSubmit={onSubmit}>
            {children}
            {error && <FormAlert variant="inline">{error}</FormAlert>}
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={requestClose}>
                {t("shared.cancel")}
              </Button>
              <Button type="submit" disabled={pending || waiting} aria-busy={pending || waiting}>
                {submitLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {question}
    </>
  );
}
