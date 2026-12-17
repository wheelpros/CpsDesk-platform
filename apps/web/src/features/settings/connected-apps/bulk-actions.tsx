import type { BulkDisconnect, ConnectionPolicy } from "@cpsdesk/contracts";
import { Ellipsis, Unplug } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import type { Filters } from "./connection-filters";
import { directorApi, useDirectorChange } from "./director-api";
import { DISCONNECT_WORD } from "./policy/policy-confirmation";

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
  if (app?.connections)
    actions.push({
      label: t("connectedApps.director.disconnectApp", { app: isolate(app.name) }),
      target: { target: "application", applicationId: app.id, revision },
    });
  const everyone: Action = {
    label: t("connectedApps.director.disconnectEveryone"),
    target: { target: "everyone", revision },
    word: DISCONNECT_WORD,
  };

  const open = (next: Action) => {
    disconnect.reset();
    setAction(next);
  };

  const label = t("connectedApps.director.actions");
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="icon"
            className="size-11 tablet:size-10"
            aria-label={label}
            title={label}
          >
            <Ellipsis aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-w-[min(20rem,calc(100vw-2rem))]">
          {actions.map((entry) => (
            <DropdownMenuItem
              key={entry.target.target}
              className="min-h-11 wrap-anywhere"
              onSelect={() => open(entry)}
            >
              <Unplug aria-hidden />
              {entry.label}
            </DropdownMenuItem>
          ))}
          {actions.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem variant="danger" className="min-h-11" onSelect={() => open(everyone)}>
            <Unplug aria-hidden />
            {everyone.label}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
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
    </>
  );
}
