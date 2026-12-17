import type { AccessScope, AllowedApplication, ConnectionPolicy } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AREA_LABEL } from "@/features/connected-apps/access-areas";
import { isolate } from "@/shared/lib/bidi";
import { SwitchRow } from "@/shared/ui/switch-row";

interface AppChoiceProps {
  app: ConnectionPolicy["applications"][number];
  available: AccessScope[];
  /** The unsaved choice for this app. Missing while the app is off. */
  choice: AllowedApplication | undefined;
  hint: ReactNode;
  disabled: boolean;
  onChange: (choice: AllowedApplication | undefined) => void;
}

/** One app: on or off, and the areas staff may share with it. */
export function AppChoice({ app, available, choice, hint, disabled, onChange }: AppChoiceProps) {
  const { t } = useTranslation();
  const access = choice?.access ?? [];
  const toggle = (scope: AccessScope, on: boolean) =>
    onChange({
      id: app.id,
      access: available.filter((other) => (other === scope ? on : access.includes(other))),
    });

  return (
    <div className="rounded-control border border-line p-4">
      <SwitchRow
        label={<bdi>{app.name}</bdi>}
        hint={hint}
        checked={!!choice}
        onChange={(on) => onChange(on ? { id: app.id, access: app.access } : undefined)}
        disabled={disabled}
      />
      {choice && available.length > 0 && (
        <fieldset className="mt-4 border-t border-line pt-4" disabled={disabled}>
          <legend className="sr-only">
            {t("connectedApps.director.canView", { app: isolate(app.name) })}
          </legend>
          <p className="mb-3 text-xs text-ink-muted">{t("connectedApps.director.areasHint")}</p>
          <div className="grid gap-3">
            {available.map((scope) => (
              <SwitchRow
                key={scope}
                label={t(AREA_LABEL[scope])}
                checked={access.includes(scope)}
                onChange={(on) => toggle(scope, on)}
                disabled={disabled}
              />
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
