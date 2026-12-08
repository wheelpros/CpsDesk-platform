import { Lock } from "lucide-react";
import { Trans } from "react-i18next";

/** In place of the box, for a former account manager's chat: it stays to read. */
export function ReadOnlyBar({ name }: { name: string }) {
  return (
    <p className="flex items-center justify-center gap-2 border-t border-line bg-surface px-4 py-3.5 text-center text-[13px] text-ink-muted">
      <Lock className="size-4 shrink-0" aria-hidden />
      <span>
        <Trans i18nKey="messages.readOnly.note" values={{ name }} components={{ name: <bdi /> }} />
      </span>
    </p>
  );
}
