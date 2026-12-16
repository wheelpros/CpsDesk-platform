import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";

interface SaveRowProps {
  isDirty: boolean;
  isPending: boolean;
  error: Error | null;
  onUndo: () => void;
}

/** A card's Save and Undo, there only while it has changes to save. */
export function SaveRow({ isDirty, isPending, error, onUndo }: SaveRowProps) {
  const { t } = useTranslation();
  if (!isDirty) return null;
  return (
    <div className="flex flex-wrap items-center gap-2.5 tablet:col-span-2">
      <Button type="submit" disabled={isPending} aria-busy={isPending}>
        {t("profile.details.save")}
      </Button>
      <Button type="button" variant="soft" disabled={isPending} onClick={onUndo}>
        {t("profile.undo")}
      </Button>
      {error && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(error, t)}
        </p>
      )}
    </div>
  );
}
