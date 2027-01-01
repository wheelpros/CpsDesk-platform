import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { TFunction } from "i18next";
import { useId, useState, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { toast } from "@/shared/ui/sonner";
import { refreshFiles } from "./files-queries";

interface NameDialogProps<T> {
  open: boolean;
  onClose: () => void;
  title: string;
  label: string;
  submitLabel: string;
  initial: string;
  maxLength: number;
  /** Shown after the field and kept as it is, such as a file's extension. */
  suffix?: string;
  save: (name: string) => Promise<T>;
  onSaved?: (result: T) => void;
  savedMessage: string;
  /** Says why it wasn't saved, when there is more to say than that. */
  problemOf?: (error: unknown, t: TFunction) => string;
}

/** One name to type: a new folder, or a new name for a folder or a file. */
export function NameDialog<T>({ open, onClose, title, ...form }: NameDialogProps<T>) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent closeLabel={t("shared.close")} aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <NameForm {...form} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}

type NameFormProps<T> = Omit<NameDialogProps<T>, "open" | "title">;

function NameForm<T>({
  onClose,
  label,
  submitLabel,
  initial,
  maxLength,
  suffix = "",
  save,
  onSaved,
  savedMessage,
  problemOf = errorMessage,
}: NameFormProps<T>) {
  const { t } = useTranslation();
  const id = useId();
  const queryClient = useQueryClient();
  const [name, setName] = useState(initial);
  const trimmed = name.trim();
  const saving = useMutation({
    mutationFn: () => save(trimmed + suffix),
    onSuccess: async (result) => {
      toast.success(savedMessage);
      onSaved?.(result);
      onClose();
      await refreshFiles(queryClient);
    },
  });
  function submit(event: SyntheticEvent) {
    event.preventDefault();
    if (trimmed && !saving.isPending) saving.mutate();
  }
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor={id}>{label}</Label>
        <div className="flex items-center gap-2">
          <Input
            id={id}
            dir="auto"
            autoFocus
            value={name}
            maxLength={maxLength - suffix.length}
            onChange={(event) => setName(event.target.value)}
          />
          {suffix && (
            <span dir="ltr" className="text-[13px] text-ink-muted">
              {suffix}
            </span>
          )}
        </div>
        {saving.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {problemOf(saving.error, t)}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onClose}>
          {t("shared.cancel")}
        </Button>
        <Button type="submit" disabled={!trimmed || saving.isPending} aria-busy={saving.isPending}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
