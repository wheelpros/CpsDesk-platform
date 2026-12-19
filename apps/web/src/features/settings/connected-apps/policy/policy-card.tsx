import type { AllowedApplication, ConnectionPolicy } from "@cpsdesk/contracts";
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
import { AppChoice } from "./app-choice";
import { directorApi, registrationQuery, useDirectorChange } from "../director-api";
import { sameChoice, savedChoice } from "./policy-choice";
import { DISCONNECT_WORD, policyConfirmation } from "./policy-confirmation";
import { RegistrationHint } from "./registration-hint";

/** The Director's choice: staff access on or off, which apps and what each may view. Saved as one. */
export function PolicyCard({ policy }: { policy: ConnectionPolicy }) {
  const { t } = useTranslation();
  const registrations = useQuery(registrationQuery);
  const saved = savedChoice(policy);
  const [enabled, setEnabled] = useState(policy.staffEnabled);
  const [clients, setClients] = useState(policy.clientsEnabled ?? false);
  const active = clients || enabled;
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
    clients === (policy.clientsEnabled ?? false) &&
    enabled === policy.staffEnabled &&
    sameChoice(chosen, saved);
  const needsApp = active && chosen.length === 0;
  const confirmation = policyConfirmation(policy, enabled, chosen, clients);
  const submit = () =>
    save.mutate({
      revision: policy.revision,
      staffEnabled: enabled,
      ...(policy.clientsEnabled !== undefined && { clientsEnabled: clients }),
      applications: chosen,
    });
  const choose = (id: string, choice: AllowedApplication | undefined) =>
    setChosen([...chosen.filter((other) => other.id !== id), ...(choice ? [choice] : [])]);

  return (
    <Card aria-labelledby="connected-apps-policy">
      <CardHeader>
        <div>
          <CardTitle id="connected-apps-policy">
            {t("connectedApps.director.policyTitle")}
          </CardTitle>
          <CardDescription>
            {t(
              `connectedApps.director.${policy.available.some((area) => area.endsWith(":write")) ? "capabilityChanges" : policy.available.length ? "capabilityAreas" : "capability"}`,
            )}
          </CardDescription>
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
        {policy.clientsEnabled !== undefined && (
          <SwitchRow
            label={t("connectedApps.director.clientAccess")}
            hint={t("connectedApps.director.clientAccessHint")}
            checked={clients}
            disabled={save.isPending}
            onChange={setClients}
          />
        )}
        <fieldset disabled={!active || save.isPending}>
          <legend className="mb-3 text-sm font-bold">{t("connectedApps.director.apps")}</legend>
          <div className="divide-y divide-line rounded-control border border-line px-4">
            {policy.applications.map((app) => (
              <AppChoice
                key={app.id}
                app={app}
                available={policy.available}
                staff={enabled}
                clients={clients}
                choice={chosen.find((choice) => choice.id === app.id)}
                hint={
                  <>
                    {t("connectedApps.director.connections", { count: app.connections })}
                    <RegistrationHint
                      applicationId={app.id}
                      registrations={registrations.isError ? undefined : registrations.data}
                    />
                  </>
                }
                disabled={!active || save.isPending}
                onChange={(choice) => choose(app.id, choice)}
              />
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
