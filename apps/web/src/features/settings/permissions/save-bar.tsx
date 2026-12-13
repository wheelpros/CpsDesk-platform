import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface SaveBarProps {
  count: number;
  pending: boolean;
  onSave: () => void;
  onDiscard: () => void;
  error?: string;
}

/** Sticks to the bottom of the card while there are unsaved switches. */
export function SaveBar({ count, pending, onSave, onDiscard, error }: SaveBarProps) {
  const { t } = useTranslation();
  if (count === 0 && !error) return null;
  return (
    <div className="sticky bottom-0 flex flex-wrap items-center gap-2.5 border-t border-line bg-surface px-4 py-3.5 tablet:px-6">
      <span className="me-auto text-[13px] font-bold" aria-live="polite">
        {t("settings.permissions.unsaved", { count })}
      </span>
      {error && (
        <p role="alert" className="w-full text-[13px] text-danger tablet:order-last">
          {error}
        </p>
      )}
      <Button variant="soft" disabled={pending || count === 0} onClick={onDiscard}>
        {t("settings.permissions.discard")}
      </Button>
      <Button disabled={pending || count === 0} aria-busy={pending} onClick={onSave}>
        {t("settings.permissions.save")}
      </Button>
    </div>
  );
}
