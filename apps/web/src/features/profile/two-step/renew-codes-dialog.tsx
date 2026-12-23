import type { TwoStepMethod } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RecoveryCodes } from "@/features/auth/two-step/codes/recovery-codes";
import { manageTwoStepApi, myTwoStepKey } from "@/features/auth/two-step/two-step-api";
import { useSignedInUser } from "@/features/auth/use-session";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { ConfirmCodeDialog } from "./confirm-code-dialog";

/** New recovery codes end the old ones, so they are shown before the dialog can close by accident. */
export function RenewCodesDialog({
  method,
  onClose,
}: {
  method: TwoStepMethod;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const user = useSignedInUser();
  const queryClient = useQueryClient();
  const [codes, setCodes] = useState<string[]>();
  if (!codes)
    return (
      <ConfirmCodeDialog
        title={t("twoStep.profile.renew")}
        method={method}
        confirm={manageTwoStepApi.renewRecoveryCodes}
        onConfirmed={({ recoveryCodes }) => {
          setCodes(recoveryCodes);
          void queryClient.invalidateQueries({ queryKey: myTwoStepKey(user.id) });
        }}
        onClose={onClose}
      />
    );
  return (
    <Dialog open>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("twoStep.codesTitle")}</DialogTitle>
          <DialogDescription>{t("twoStep.codesLede")}</DialogDescription>
        </DialogHeader>
        <RecoveryCodes codes={codes} onSaved={onClose} />
      </DialogContent>
    </Dialog>
  );
}
