import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";

interface UnsavedBarProps {
  isDirty: boolean;
  isPending: boolean;
  error: Error | null;
  onSave: () => void;
  onUndo: () => void;
}

/** Stays at the bottom of the screen while something on the page is waiting to be saved. */
export function UnsavedBar({ isDirty, isPending, error, onSave, onUndo }: UnsavedBarProps) {
  const { t } = useTranslation();
  if (!isDirty) return null;
  return (
    <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-panel border border-field-line bg-surface py-3 ps-5 pe-3.5 text-ink shadow-dialog">
      <div className="min-w-0 flex-1 basis-52">
        <p role="status" className="text-sm font-bold">
          {t("shared.unsaved.title")}
        </p>
        {error && (
          <p role="alert" className="mt-1 text-[13px] text-danger">
            {errorMessage(error, t, {
              413: "shared.image.tooBig",
              415: "shared.image.wrongType",
            })}
          </p>
        )}
      </div>
      <div className="flex gap-2.5">
        <Button variant="secondary" disabled={isPending} onClick={onUndo}>
          {t("shared.unsaved.undo")}
        </Button>
        <Button disabled={isPending} aria-busy={isPending} onClick={onSave}>
          {t("shared.unsaved.save")}
        </Button>
      </div>
    </div>
  );
}
