import type { SignedInDevice } from "@cpsdesk/contracts";
import { Monitor, Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { useDeviceName } from "./use-device-name";

const PHONES = ["iPhone", "Android"];

export function DeviceRow({
  device,
  onSignOut,
}: {
  device: SignedInDevice;
  onSignOut: () => void;
}) {
  const { t } = useTranslation();
  const date = useFormatDate();
  const name = useDeviceName()(device);
  const Icon = device.system && PHONES.includes(device.system) ? Smartphone : Monitor;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-4 first:pt-0 last:pb-0 tablet:grid-cols-[auto_minmax(0,1fr)_auto] tablet:items-center">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="grid min-w-0 gap-0.5 wrap-anywhere">
        <span className="flex flex-wrap items-center gap-x-2 text-[15px] font-bold">
          <bdi>{name}</bdi>
          {device.isCurrent && <Badge size="sm">{t("profile.devices.current")}</Badge>}
        </span>
        <span className="text-[13px] text-ink-muted">
          {t("profile.devices.dates", {
            signedIn: date(device.signedInAt),
            lastSeen: date(device.lastSeenAt),
          })}
        </span>
        {device.connectedApps > 0 && (
          <span className="text-[13px] text-ink-muted">
            {t("profile.devices.apps", { count: device.connectedApps })}
          </span>
        )}
      </div>
      {!device.isCurrent && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="col-span-full h-11 tablet:col-span-1 tablet:h-10"
          onClick={onSignOut}
          aria-label={t("profile.devices.signOutNamed", { device: isolate(name) })}
        >
          {t("profile.devices.signOut")}
        </Button>
      )}
    </li>
  );
}
