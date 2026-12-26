import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "./confirm-dialog";

interface DiscardGuard {
  changed: boolean;
  /** Without words of its own, the question says the changes aren't saved. */
  title?: string;
  body?: string;
}

/** Asks before anything that would drop unsaved work, and does it once the person agrees. */
export function useDiscardGuard({ changed, title, body }: DiscardGuard) {
  const { t } = useTranslation();
  const [leaving, setLeaving] = useState<{ go: () => void } | null>(null);
  return {
    guard: (go: () => void) => (changed ? setLeaving({ go }) : go()),
    question: (
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        variant="primary"
        title={title ?? t("shared.leaveForm.title")}
        description={body ?? t("shared.leaveForm.body")}
        confirmLabel={t("shared.leave")}
        cancelLabel={t("shared.stay")}
        onConfirm={() => {
          setLeaving(null);
          leaving?.go();
        }}
      />
    ),
  };
}

/**
 * For work held in a window rather than a page: Escape, a click outside and
 * Cancel all go through `requestClose`, which asks first once something changed.
 */
export function useCloseGuard({ close, ...options }: DiscardGuard & { close: () => void }) {
  const { guard, question } = useDiscardGuard(options);
  return { requestClose: () => guard(close), question };
}
