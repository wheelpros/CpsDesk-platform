import type { ConnectionPage } from "@cpsdesk/contracts";
import { Cable } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";

type Connection = ConnectionPage["items"][number];

interface ConnectionRowProps {
  connection: Connection;
  /** Whose it is, on the Director's list. */
  person?: string;
  onDisconnect: () => void;
}

export function ConnectionRow({ connection, person, onDisconnect }: ConnectionRowProps) {
  const { t } = useTranslation();
  const date = useFormatDate();
  const app = connection.applicationName;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 tablet:px-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
        <Cable className="size-5" aria-hidden />
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex flex-wrap gap-x-2 text-[15px] font-bold">
          <bdi>{app}</bdi>
          {person && <bdi className="font-normal text-ink-muted">{person}</bdi>}
        </span>
        <span className="text-[13px] text-ink-muted">{t("connectedApps.access")}</span>
        <span className="text-[13px] text-ink-muted">
          {t("connectedApps.dates", {
            connected: date(connection.connectedAt),
            expires: date(connection.expiresAt),
          })}
        </span>
        <span className="text-[13px] text-ink-muted">
          {connection.lastUsedAt
            ? t("connectedApps.activity.last", { date: date(connection.lastUsedAt) })
            : t("connectedApps.activity.never")}
        </span>
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="h-10"
        onClick={onDisconnect}
        aria-label={t(person ? "connectedApps.disconnectOf" : "connectedApps.disconnectNamed", {
          app,
          name: person,
        })}
      >
        {t("connectedApps.disconnect")}
      </Button>
    </li>
  );
}
