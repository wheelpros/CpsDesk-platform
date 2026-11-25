import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";

interface SheetDialogProps {
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** A wide pop-up whose middle scrolls; on a phone, a sheet from the bottom of the screen. */
export function SheetDialog({ title, description, onClose, children, footer }: SheetDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        closeLabel={t("shared.close")}
        {...(description ? {} : { "aria-describedby": undefined })}
        className="max-w-170 grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 max-tablet:start-0 max-tablet:top-auto max-tablet:bottom-0 max-tablet:w-full max-tablet:max-w-none max-tablet:translate-y-0 max-tablet:rounded-b-none max-tablet:ltr:translate-x-0 max-tablet:rtl:translate-x-0"
      >
        <header className="grid gap-1.5 border-b border-line px-4.5 py-4 tablet:px-6">
          <DialogTitle className="text-lg">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </header>
        <div className="min-h-0 overflow-y-auto px-4.5 py-5 tablet:px-6" tabIndex={0}>
          {children}
        </div>
        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-4.5 py-3.5 max-tablet:grid max-tablet:grid-cols-2 max-tablet:[&>*]:h-11.5 tablet:px-6">
            {footer}
          </footer>
        )}
      </DialogContent>
    </Dialog>
  );
}
