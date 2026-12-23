import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import { useReturnFocus } from "./use-return-focus";

/*
 * shadcn/ui Dialog, restyled with the app's tokens. Centred on every screen
 * size; the close button sits at the end, so it moves to the left in Arabic.
 */

/** Turns a dialog into a sheet along the bottom of the screen, on phones only. */
export const PHONE_SHEET =
  "max-tablet:start-0 max-tablet:top-auto max-tablet:bottom-0 max-tablet:w-full max-tablet:max-w-none max-tablet:translate-y-0 max-tablet:rounded-b-none max-tablet:ltr:translate-x-0 max-tablet:rtl:translate-x-0";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;

export function DialogOverlay({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn("sheet-overlay fixed inset-0 z-50 bg-scrim", className)}
      {...props}
    />
  );
}

interface DialogContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  /** The label of the corner close button, in the reader's language. */
  closeLabel?: string;
}

export function DialogContent({ className, children, closeLabel, ...props }: DialogContentProps) {
  const focus = useReturnFocus(props);
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "dialog-content fixed start-1/2 top-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-110 -translate-y-1/2 gap-4 overflow-y-auto rounded-[1.125rem] bg-surface p-5.5 text-ink shadow-dialog outline-none ltr:-translate-x-1/2 rtl:translate-x-1/2",
          className,
        )}
        {...props}
        {...focus}
      >
        {children}
        {closeLabel && (
          <DialogPrimitive.Close
            className="absolute end-3 top-3 grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-nav-hover hover:text-ink"
            aria-label={closeLabel}
          >
            <X className="size-4" aria-hidden />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("grid gap-2", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("pe-8 text-lg font-bold", className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm leading-relaxed text-ink-muted", className)}
      {...props}
    />
  );
}
