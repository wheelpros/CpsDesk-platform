import { CheckCheck, Inbox } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Nothing yet, or nothing unread while older notices wait under All. */
export function NoticesEmpty({ caughtUp }: { caughtUp: boolean }) {
  const { t } = useTranslation();
  const Icon = caughtUp ? CheckCheck : Inbox;
  const key = caughtUp ? "notifications.empty.caughtUp" : "notifications.empty.none";
  return (
    <div className="grid justify-items-center gap-2 px-6 py-14 text-center">
      <span className="mb-1 grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
        <Icon className="size-5.5" aria-hidden />
      </span>
      <h2 className="text-base font-bold">{t(`${key}.title`)}</h2>
      <p className="max-w-sm text-ink-muted">{t(`${key}.body`)}</p>
    </div>
  );
}
