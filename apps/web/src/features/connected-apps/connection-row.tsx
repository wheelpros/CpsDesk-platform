import { accessScope, type ConnectionPage } from "@cpsdesk/contracts";
import { Cable } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { AREA_LABEL } from "./access-areas";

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
  const areas = connection.capabilities.flatMap((name) => accessScope.safeParse(name).data ?? []);
  const app = connection.applicationName;
  const stopped = new Date(connection.expiresAt) <= new Date();
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-4 py-4 tablet:grid-cols-[auto_minmax(0,1fr)_auto] tablet:items-center tablet:gap-4 tablet:px-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
        <Cable className="size-5" aria-hidden />
      </span>
      <div className="grid min-w-0 gap-0.5 wrap-anywhere">
        <span className="flex flex-wrap items-center gap-x-2 text-[15px] font-bold">
          <bdi>{app}</bdi>
          {person && <bdi className="font-normal text-ink-muted">{person}</bdi>}
          {stopped && (
            <Badge variant="warn" size="sm">
              {t("connectedApps.needsReconnecting")}
            </Badge>
          )}
        </span>
        {!person && <span className="text-[13px] text-ink-muted">{t("connectedApps.access")}</span>}
        {areas.length > 0 && (
          <span className="text-[13px] text-ink-muted">
            {t("connectedApps.canView", { areas: areas.map((area) => t(AREA_LABEL[area])) })}
          </span>
        )}
        <span className="text-[13px] text-ink-muted">
          {t(stopped ? "connectedApps.stopped" : "connectedApps.dates", {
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
        className="col-span-full h-11 tablet:col-span-1 tablet:h-10"
        onClick={onDisconnect}
        aria-label={t(person ? "connectedApps.disconnectOf" : "connectedApps.disconnectNamed", {
          app: person ? isolate(app) : app,
          name: person && isolate(person),
        })}
      >
        {t("connectedApps.disconnect")}
      </Button>
    </li>
  );
}
