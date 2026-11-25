import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface PhaseFormActionsProps {
  saveLabel: string;
  pending: boolean;
  onCancel: () => void;
}

/** The buttons under the scheduling card, from a tablet up. */
export function PhaseFormPanel({
  saveLabel,
  pending,
  onCancel,
  children,
}: PhaseFormActionsProps & { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="hidden gap-2 rounded-panel bg-surface p-4 shadow-card tablet:grid dark:border dark:border-line dark:shadow-none">
      <Button type="submit" disabled={pending} aria-busy={pending}>
        {saveLabel}
      </Button>
      <Button type="button" variant="secondary" disabled={pending} onClick={onCancel}>
        {t("projects.phaseForm.discard")}
      </Button>
      {children}
    </div>
  );
}

/** The same buttons as a bar along the bottom of a phone. */
export function PhaseFormBar({ saveLabel, pending, onCancel }: PhaseFormActionsProps) {
  const { t } = useTranslation();
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex gap-2 border-t border-line bg-surface px-4 py-3 tablet:hidden">
      <Button
        type="button"
        variant="secondary"
        className="flex-1"
        disabled={pending}
        onClick={onCancel}
      >
        {t("projects.phaseForm.discard")}
      </Button>
      <Button type="submit" className="flex-[1.6]" disabled={pending} aria-busy={pending}>
        {saveLabel}
      </Button>
    </div>
  );
}
