import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  PHONE_SHEET,
} from "@/shared/ui/dialog";

interface SheetDialogProps {
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Buttons for the standard footer. */
  footer?: ReactNode;
  /** A footer with a layout of its own: ActionFooter, or ActionBar on a phone. */
  actions?: ReactNode;
  narrow?: boolean;
  /** Prevent its default to put the focus somewhere other than back on what opened it. */
  onCloseAutoFocus?: (event: Event) => void;
}

/** A wide pop-up whose middle scrolls; on a phone, a sheet from the bottom of the screen. */
export function SheetDialog({
  title,
  description,
  onClose,
  children,
  footer,
  actions,
  narrow,
  onCloseAutoFocus,
}: SheetDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        closeLabel={t("shared.close")}
        onCloseAutoFocus={onCloseAutoFocus}
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn(
          "grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0",
          narrow ? "max-w-140" : "max-w-170",
          PHONE_SHEET,
        )}
      >
        <header className="grid gap-1.5 border-b border-line px-4.5 py-4 tablet:px-6">
          <DialogTitle className="text-lg">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </header>
        <div className="min-h-0 overflow-y-auto px-4.5 py-5 tablet:px-6" tabIndex={0}>
          {children}
        </div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-4.5 py-3.5 max-tablet:grid max-tablet:grid-cols-2 max-tablet:[&>*]:h-auto max-tablet:[&>*]:min-h-11.5 max-tablet:[&>*]:px-2 max-tablet:[&>*]:whitespace-normal tablet:px-6">
            {footer}
          </footer>
        )}
        {actions}
      </DialogContent>
    </Dialog>
  );
}
