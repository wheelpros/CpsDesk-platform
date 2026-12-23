import type { SignedInDevice } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormAlert } from "@/shared/ui/form-alert";
import { toast } from "@/shared/ui/sonner";
import { devicesApi, devicesKey } from "./devices-api";
import { useDeviceName } from "./use-device-name";

export function SignOutDeviceDialog(props: { device: SignedInDevice; onClose: () => void }) {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const queryClient = useQueryClient();
  const device = isolate(useDeviceName()(props.device));
  const count = props.device.connectedApps;
  const signOut = useMutation({
    mutationFn: () => devicesApi.signOut(props.device.id),
    onSuccess: () => {
      toast.warning(t("profile.devices.signedOut", { device }));
      props.onClose();
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: devicesKey(user.id) }),
        queryClient.invalidateQueries({ queryKey: ["connected-apps", user.id] }),
      ]),
  });
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && props.onClose()}
      title={t("profile.devices.confirmTitle", { device })}
      description={
        count > 0 ? t("profile.devices.confirmApps", { count }) : t("profile.devices.confirmBody")
      }
      confirmLabel={t("profile.devices.signOut")}
      cancelLabel={t("shared.cancel")}
      pending={signOut.isPending}
      onConfirm={() => signOut.mutate()}
    >
      {signOut.isError && <FormAlert>{errorMessage(signOut.error, t)}</FormAlert>}
    </ConfirmDialog>
  );
}
