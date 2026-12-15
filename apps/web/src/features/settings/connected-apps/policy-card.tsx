import type { ConnectionPolicy } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { SwitchRow } from "@/shared/ui/switch-row";
import { directorApi, registrationQuery, useDirectorChange } from "./director-api";
import { DISCONNECT_WORD, policyConfirmation } from "./policy-confirmation";
import { RegistrationHint } from "./registration-hint";

/** The Director's choice: staff access on or off, and which apps. Saved as one. */
export function PolicyCard({ policy }: { policy: ConnectionPolicy }) {
  const { t } = useTranslation();
  const registrations = useQuery(registrationQuery);
  const saved = policy.applications.filter((app) => app.allowed).map((app) => app.id);
  const [enabled, setEnabled] = useState(policy.staffEnabled);
  const [chosen, setChosen] = useState(saved);
  const [confirming, setConfirming] = useState(false);
  const save = useDirectorChange(directorApi.save, ({ disconnected }) => {
    const message = t("connectedApps.director.saved");
    if (disconnected) {
      toast.warning(message, {
        description: t("connectedApps.director.ended", { count: disconnected }),
      });
    } else {
      toast.success(message);
    }
    setConfirming(false);
  });

  const unchanged =
    enabled === policy.staffEnabled &&
    chosen.length === saved.length &&
    chosen.every((id) => saved.includes(id));
  const needsApp = enabled && chosen.length === 0;
  const confirmation = policyConfirmation(policy, enabled, chosen);
  const submit = () =>
    save.mutate({ revision: policy.revision, staffEnabled: enabled, applications: chosen });
  const toggle = (id: string, on: boolean) =>
    setChosen(on ? [...chosen, id] : chosen.filter((other) => other !== id));

  return (
    <Card aria-labelledby="connected-apps-policy">
      <CardHeader>
        <div>
          <CardTitle id="connected-apps-policy">
            {t("connectedApps.director.policyTitle")}
          </CardTitle>
          <CardDescription>{t("connectedApps.director.capability")}</CardDescription>
        </div>
      </CardHeader>
      <div className="grid gap-5 px-4 py-5 tablet:px-6">
        <SwitchRow
          label={t("connectedApps.director.staffAccess")}
          hint={t("connectedApps.director.staffAccessHint")}
          checked={enabled}
          disabled={save.isPending}
          onChange={setEnabled}
        />
        <fieldset disabled={!enabled || save.isPending}>
          <legend className="mb-3 text-sm font-bold">{t("connectedApps.director.apps")}</legend>
          <div className="grid gap-3 tablet:grid-cols-2">
            {policy.applications.map((app) => (
              <div key={app.id} className="rounded-control border border-line p-4">
                <SwitchRow
                  label={<bdi>{app.name}</bdi>}
                  hint={
                    <>
                      {t("connectedApps.director.connections", { count: app.connections })}
                      <RegistrationHint
                        applicationId={app.id}
                        registrations={registrations.isError ? undefined : registrations.data}
                      />
                    </>
                  }
                  checked={chosen.includes(app.id)}
                  onChange={(on) => toggle(app.id, on)}
                  disabled={!enabled || save.isPending}
                />
              </div>
            ))}
          </div>
        </fieldset>
        {registrations.isError && (
          <div className="grid justify-items-start gap-2">
            <FormAlert>{t("connectedApps.director.registration.error")}</FormAlert>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void registrations.refetch()}
              disabled={registrations.isFetching}
            >
              {t("connectedApps.director.registration.retry")}
            </Button>
          </div>
        )}
        {needsApp && <FormAlert>{t("connectedApps.director.needApp")}</FormAlert>}
        {save.isError && !confirming && (
          <FormAlert>
            {errorMessage(save.error, t, { 409: "connectedApps.director.stale" })}
          </FormAlert>
        )}
      </div>
      <div className="border-t border-line px-4 py-4 tablet:px-6">
        <Button
          className="w-full tablet:w-auto"
          disabled={unchanged || needsApp || save.isPending}
          aria-busy={save.isPending}
          onClick={() => (confirmation !== "none" ? setConfirming(true) : submit())}
        >
          {t("connectedApps.director.save")}
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("connectedApps.director.saveTitle")}
        description={t("connectedApps.director.saveBody")}
        confirmLabel={t("connectedApps.director.save")}
        cancelLabel={t("shared.cancel")}
        word={confirmation === "shutdown" ? DISCONNECT_WORD : undefined}
        wordLabel={t("shared.typeToConfirm", { word: DISCONNECT_WORD })}
        pending={save.isPending}
        onConfirm={submit}
      >
        {save.isError && (
          <FormAlert>
            {errorMessage(save.error, t, { 409: "connectedApps.director.stale" })}
          </FormAlert>
        )}
      </ConfirmDialog>
    </Card>
  );
}
