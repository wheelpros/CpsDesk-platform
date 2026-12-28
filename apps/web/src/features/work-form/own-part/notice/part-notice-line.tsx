import { Info, Lock, LockOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { partNotice } from "./part-notice";

const ICONS = { none: Info, review: Lock, post: Lock, phase: Lock, reopened: LockOpen };

/** Why someone's inputs are closed, open again, or not there at all. */
export function PartNoticeLine({ notice }: { notice: NonNullable<ReturnType<typeof partNotice>> }) {
  const { t } = useTranslation();
  const Icon = ICONS[notice];
  return (
    <p className="flex items-start gap-2.5 rounded-control bg-canvas px-3.5 py-3 text-[13px]">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-muted" />
      {t(`workInputs.notice.${notice}`)}
    </p>
  );
}
