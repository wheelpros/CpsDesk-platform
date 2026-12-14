import type { ConnectionPage } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { connectionsApi, connectionsKey } from "./connections-api";

type Connection = ConnectionPage["items"][number];

export function DisconnectDialog(props: { connection: Connection; onClose: () => void }) {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const queryClient = useQueryClient();
  const app = { app: isolate(props.connection.applicationName) };
  const disconnect = useMutation({
    mutationFn: () => connectionsApi.disconnect(props.connection.id),
    onSuccess: () => {
      toast.warning(t("connectedApps.disconnected", app));
      props.onClose();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: connectionsKey(user.id) }),
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && props.onClose()}
      title={t("connectedApps.confirmTitle", app)}
      description={t("connectedApps.confirmBody")}
      confirmLabel={t("connectedApps.disconnect")}
      cancelLabel={t("shared.cancel")}
      pending={disconnect.isPending}
      onConfirm={() => disconnect.mutate()}
    >
      {disconnect.isError && <FormAlert>{errorMessage(disconnect.error, t)}</FormAlert>}
    </ConfirmDialog>
  );
}
