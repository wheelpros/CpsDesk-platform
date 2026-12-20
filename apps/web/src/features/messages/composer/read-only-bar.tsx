import type { ChatCounterpart } from "@cpsdesk/contracts";
import { Lock } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";

export function ReadOnlyBar({ person }: { person: ChatCounterpart }) {
  const { t } = useTranslation();
  return (
    <p className="flex items-center justify-center gap-2 border-t border-line bg-surface px-4 py-3.5 text-center text-[13px] text-ink-muted">
      <Lock className="size-4 shrink-0" aria-hidden />
      <span>
        {person.role === "former_account_manager" ? (
          <Trans
            i18nKey="messages.readOnly.note"
            values={{ name: person.name }}
            components={{ name: <bdi /> }}
          />
        ) : (
          t(person.userId ? "messages.readOnly.unavailable" : "messages.readOnly.removed")
        )}
      </span>
    </p>
  );
}
