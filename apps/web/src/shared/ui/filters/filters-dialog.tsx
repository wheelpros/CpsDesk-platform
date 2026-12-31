import { SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";

interface FiltersDialogProps {
  /** How many filters are on. */
  active: number;
  onClear: () => void;
  /** The button that closes the pop-up, naming what the filters leave. */
  showLabel: string;
  children: ReactNode;
}

/** The phone's filters behind one icon, with how many are on. Stays open while choosing. */
export function FiltersDialog({ active, onClear, showLabel, children }: FiltersDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        className="relative size-11 shrink-0 px-0"
        aria-label={
          active ? t("shared.filters.labelActive", { count: active }) : t("shared.filters.label")
        }
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal aria-hidden />
        {active > 0 && (
          <span
            aria-hidden
            className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs text-brand-ink tabular-nums"
          >
            {active}
          </span>
        )}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={t("shared.close")} aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t("shared.filters.label")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-5">{children}</div>
          <DialogFooter>
            <Button variant="secondary" onClick={onClear} disabled={active === 0}>
              {t("shared.filters.clear")}
            </Button>
            <Button onClick={() => setOpen(false)}>{showLabel}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
