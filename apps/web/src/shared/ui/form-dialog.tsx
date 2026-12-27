import type { FormEventHandler, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./button";
import { FormAlert } from "./form-alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { useCloseGuard } from "./use-close-guard";

interface FormDialogProps {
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
  /** A wider window, for a form with fields side by side. */
  className?: string;
  children: ReactNode;
}

/** The window a short form sits in. Closing it asks first when something was typed. */
export function FormDialog({
  title,
  description,
  submitLabel,
  changed,
  pending,
  waiting = false,
  error,
  onSubmit,
  onClose,
  className,
  children,
}: FormDialogProps) {
  const { t } = useTranslation();
  const { requestClose, question } = useCloseGuard({ changed, close: onClose });
  return (
    <>
      <Dialog open onOpenChange={(open) => !open && requestClose()}>
        <DialogContent closeLabel={t("shared.close")} className={className}>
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
