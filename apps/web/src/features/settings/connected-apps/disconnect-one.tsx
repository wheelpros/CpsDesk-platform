import type { StaffConnectionPage } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { directorApi, useDirectorChange } from "./director-api";

interface DisconnectOneProps {
  connection: StaffConnectionPage["items"][number];
  onClose: () => void;
}

export function DisconnectOne({ connection, onClose }: DisconnectOneProps) {
  const { t } = useTranslation();
  const names = {
    app: isolate(connection.applicationName),
    name: isolate(connection.person.name),
  };
  const disconnect = useDirectorChange(directorApi.disconnect, () => {
    toast.warning(t("connectedApps.disconnected", names));
    onClose();
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("connectedApps.director.confirmTitle", names)}
      description={t("connectedApps.director.bulkBody")}
      confirmLabel={t("connectedApps.disconnect")}
      cancelLabel={t("shared.cancel")}
      pending={disconnect.isPending}
      onConfirm={() => disconnect.mutate(connection.id)}
    >
      {disconnect.isError && (
        <FormAlert>
          {errorMessage(disconnect.error, t, { 409: "connectedApps.director.stale" })}
        </FormAlert>
      )}
    </ConfirmDialog>
  );
}
