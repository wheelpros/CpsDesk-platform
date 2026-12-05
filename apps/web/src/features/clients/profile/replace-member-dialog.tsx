import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

interface ReplaceMemberDialogProps {
  /** Who would take over, and who they would replace; null keeps the dialog closed. */
  change: { newcomer: string; current: string } | null;
  pending: boolean;
  error: Error | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before someone takes over a column that holds one person, such as account manager. */
export function ReplaceMemberDialog({
  change,
  pending,
  error,
  onConfirm,
  onClose,
}: ReplaceMemberDialogProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open={change !== null}
      onOpenChange={(open) => !open && onClose()}
      title={t("clientProfile.team.replaceTitle")}
      description={t("clientProfile.team.replaceBody", {
        name: isolate(change?.newcomer ?? ""),
        current: isolate(change?.current ?? ""),
      })}
      confirmLabel={t("clientProfile.team.replace")}
      cancelLabel={t("shared.cancel")}
      pending={pending}
      onConfirm={onConfirm}
    >
      {error && (
        <p role="alert" className="text-[13px] text-danger">
          {errorMessage(error, t)}
        </p>
      )}
    </ConfirmDialog>
  );
}
