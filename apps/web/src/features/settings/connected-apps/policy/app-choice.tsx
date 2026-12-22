import type { AccessScope, ConnectionPolicy, RegistrationStatus } from "@cpsdesk/contracts";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import { SwitchRow } from "@/shared/ui/switch-row";
import { audienceOf, type Audience } from "./areas/area-groups";
import { AreaPicker } from "./areas/area-picker";
import {
  areasOf,
  initialChoice,
  sharedChoice,
  withAreas,
  type PlatformChoice,
} from "./policy-choice";
import { RegistrationHint } from "./registration-hint";

interface AppChoiceProps {
  app: ConnectionPolicy["applications"][number];
  available: AccessScope[];
  staff: boolean;
  clients: boolean;
  /** The unsaved choice for this app. Missing while the app is off. */
  choice: PlatformChoice | undefined;
  registrations?: RegistrationStatus;
  disabled: boolean;
  onChange: (choice: PlatformChoice | undefined) => void;
}

/** One app: on or off, how many areas it may use, and a panel to choose them. */
export function AppChoice(props: AppChoiceProps) {
  const { app, available, choice, registrations, disabled, onChange, staff, clients } = props;
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const access = choice ? areasOf(app, choice) : [];
  const separate = choice?.methods === "preserve" || choice?.methods === "single";
  // Two different lists cannot be edited as one until they are combined.
  const editable = !(separate && app.directory?.mode === "different");
  const audiences = (["staff", "client"] as const).filter(
    (of) =>
      (of === "client" ? clients : staff) && available.some((scope) => audienceOf(scope) === of),
  );
  const offered = available.filter((scope) => audiences.includes(audienceOf(scope)));
  const summary = (of: Audience) => {
    const areas = offered.filter((scope) => audienceOf(scope) === of);
    return t(`connectedApps.director.picker.${of}Summary`, {
      allowed: areas.filter((scope) => access.includes(scope)).length,
      total: areas.length,
    });
  };

  return (
    <div className="grid gap-3 py-4">
      <SwitchRow
        label={<bdi>{app.name}</bdi>}
        hint={
          <>
            {t("connectedApps.director.connections", { count: app.connections })}
            {app.directory &&
              (separate ? (
                <span className="mt-1 block">
                  {t(`connectedApps.director.methods.${app.directory.mode}`)}
                </span>
              ) : (
                <> · {t("connectedApps.director.methods.shared")}</>
              ))}
            <RegistrationHint
              applicationId={app.id}
              method={app.directory && "direct"}
              registrations={registrations}
            />
            {app.directory && (
              <RegistrationHint
                applicationId={app.directory.id}
                method="directory"
                registrations={registrations}
              />
            )}
          </>
        }
        checked={!!choice}
        onChange={(on) => onChange(on ? initialChoice(app) : undefined)}
        disabled={disabled}
      />
      {separate && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="justify-self-start"
          disabled={disabled}
          onClick={() => onChange({ ...sharedChoice(app), access })}
          aria-label={t("connectedApps.director.methods.combineFor", { app: isolate(app.name) })}
        >
          {t("connectedApps.director.methods.combine")}
        </Button>
      )}
      {choice && editable && offered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-control bg-canvas px-3 py-2.5">
          <p className="text-xs text-ink-muted">{audiences.map(summary).join(" · ")}</p>
          <Button
            variant="secondary"
            size="sm"
            disabled={disabled}
            onClick={() => setPicking(true)}
            aria-label={t("connectedApps.director.picker.chooseFor", { app: isolate(app.name) })}
          >
            <SlidersHorizontal aria-hidden />
            {t("connectedApps.director.picker.choose")}
          </Button>
        </div>
      )}
      <AreaPicker
        app={app.name}
        open={picking && !!choice}
        onOpenChange={setPicking}
        audiences={audiences}
        available={offered}
        chosen={access}
        disabled={disabled}
        onChange={(chosen) => {
          if (!choice) return;
          const areas = available.filter((scope) =>
            offered.includes(scope) ? chosen.includes(scope) : access.includes(scope),
          );
          onChange(withAreas(app, choice, areas));
        }}
      />
    </div>
  );
}
