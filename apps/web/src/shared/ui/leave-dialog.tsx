import { useBlocker } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

interface LeaveDialogProps {
  /** Asked at the moment of leaving. */
  when: () => boolean;
  /** Without words of its own, the dialog says the changes aren't saved. */
  title?: string;
  body?: string;
}

/** Asks before leaving unfinished work, inside the app or by closing the tab. */
export function LeaveDialog({ when, title, body }: LeaveDialogProps) {
  const { t } = useTranslation();
  const blocker = useBlocker({
    // Moving within the page, such as a form step kept in the address, isn't leaving it.
    shouldBlockFn: ({ current, next }) => current.pathname !== next.pathname && when(),
    enableBeforeUnload: when,
    withResolver: true,
  });
  if (blocker.status !== "blocked") return null;
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && blocker.reset()}
      variant="primary"
      title={title ?? t("shared.leaveForm.title")}
      description={body ?? t("shared.leaveForm.body")}
      confirmLabel={t("shared.leave")}
      cancelLabel={t("shared.stay")}
      onConfirm={blocker.proceed}
    />
  );
}
