import type { BulkDisconnect, ConnectionPolicy } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import type { Filters } from "./connection-filters";
import { directorApi, useDirectorChange } from "./director-api";
import { DISCONNECT_WORD } from "./policy-confirmation";

interface Action {
  label: string;
  target: BulkDisconnect;
  word?: string;
}

/** Disconnects in bulk: the filtered person, the filtered app, or everyone. */
export function BulkActions({ policy, filters }: { policy: ConnectionPolicy; filters: Filters }) {
  const { t } = useTranslation();
  const [action, setAction] = useState<Action>();
  const disconnect = useDirectorChange(directorApi.disconnectMany, ({ disconnected }) => {
    toast.warning(t("connectedApps.director.ended", { count: disconnected }));
    setAction(undefined);
  });
  if (policy.connections === 0) return null;

  const { revision } = policy;
  const person = policy.people.find((entry) => entry.id === filters.userId);
  const app = policy.applications.find((entry) => entry.id === filters.applicationId);
  const actions: Action[] = [];
  if (person)
    actions.push({
      label: t("connectedApps.director.disconnectPerson", { name: isolate(person.name) }),
      target: { target: "person", userId: person.id, revision },
    });
  if (app)
    actions.push({
      label: t("connectedApps.director.disconnectApp", { app: isolate(app.name) }),
      target: { target: "application", applicationId: app.id, revision },
    });
  actions.push({
    label: t("connectedApps.director.disconnectEveryone"),
    target: { target: "everyone", revision },
    word: DISCONNECT_WORD,
  });

  const open = (next: Action) => {
    disconnect.reset();
    setAction(next);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((entry) => (
        <Button key={entry.target.target} variant="secondary" size="sm" onClick={() => open(entry)}>
          {entry.label}
        </Button>
      ))}
      {action && (
        <ConfirmDialog
          open
          onOpenChange={(next) => !next && setAction(undefined)}
          title={action.label}
          description={t("connectedApps.director.bulkBody")}
          confirmLabel={t("connectedApps.disconnect")}
          cancelLabel={t("shared.cancel")}
          word={action.word}
          wordLabel={t("shared.typeToConfirm", { word: DISCONNECT_WORD })}
          pending={disconnect.isPending}
          onConfirm={() => disconnect.mutate(action.target)}
        >
          {disconnect.isError && (
            <FormAlert>
              {errorMessage(disconnect.error, t, { 409: "connectedApps.director.stale" })}
            </FormAlert>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
