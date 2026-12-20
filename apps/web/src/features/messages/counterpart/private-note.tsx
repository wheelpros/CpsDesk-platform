import type { ChatCounterpart } from "@cpsdesk/contracts";
import { LockKeyhole } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";

export function PrivateNote({ person }: { person: ChatCounterpart }) {
  const { t } = useTranslation();
  if (!person.userId) return null;
  return (
    <div className="grid gap-1 border-t border-line py-3 text-[13px] text-ink-muted">
      <p className="flex items-center gap-1.5 font-bold text-ink">
        <LockKeyhole aria-hidden className="size-3.5" />
        {t("messages.private.title")}
      </p>
      <p className="wrap-anywhere">
        <Trans
          i18nKey="messages.private.note"
          values={{ name: person.name }}
          components={{ name: <bdi /> }}
        />
      </p>
    </div>
  );
}
