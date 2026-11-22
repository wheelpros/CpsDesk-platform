import { useId, useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog";
import { Input } from "./input";
import { Label } from "./label";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  /** For what can't be undone: the action stays off until this word is typed exactly. */
  word?: string;
  /** "Type DELETE to confirm", in the reader's language. */
  wordLabel?: string;
  pending?: boolean;
  /** Keeps the action off for a reason of the caller's, such as a preview still loading. */
  confirmDisabled?: boolean;
  variant?: "primary" | "danger" | "success";
  /** Anything else the reader should see before deciding, such as a warning. */
  children?: ReactNode;
}

/**
 * The app's one confirmation, on AlertDialog. The dialog stays open while
 * the change is sent, so a failure can be read and tried again; the caller
 * closes it on success.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  word,
  wordLabel,
  pending = false,
  confirmDisabled = false,
  variant = "danger",
  children,
}: ConfirmDialogProps) {
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const ready = (!word || typed === word) && !confirmDisabled;

  function changeOpen(next: boolean) {
    if (!next) setTyped("");
    onOpenChange(next);
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {word && (
          <div className="grid gap-2">
            <Label htmlFor={inputId}>{wordLabel}</Label>
            <Input
              id={inputId}
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            disabled={!ready || pending}
            aria-busy={pending}
            onClick={(event) => {
              event.preventDefault();
              if (ready && !pending) onConfirm();
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
