import { useBlocker } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

interface LeaveDialogProps {
  /** Asked at the moment of leaving. */
  when: () => boolean;
  title: string;
  body: string;
}

/** Asks before leaving unfinished work, inside the app or by closing the tab. */
export function LeaveDialog({ when, title, body }: LeaveDialogProps) {
  const { t } = useTranslation();
  const blocker = useBlocker({
    shouldBlockFn: when,
    enableBeforeUnload: when,
    withResolver: true,
  });
  if (blocker.status !== "blocked") return null;
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && blocker.reset()}
      variant="primary"
      title={title}
      description={body}
      confirmLabel={t("forms.leave.leave")}
      cancelLabel={t("forms.leave.stay")}
      onConfirm={blocker.proceed}
    />
  );
}
