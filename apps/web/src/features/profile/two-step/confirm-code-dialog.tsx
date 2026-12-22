import type { TwoStepMethod } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CodeEntry } from "@/features/auth/two-step/codes/code-entry";
import type { CodeKind } from "@/features/auth/two-step/codes/code-schema";
import { EmailCodeButton } from "@/features/auth/two-step/codes/email-code-button";
import { manageTwoStepApi } from "@/features/auth/two-step/two-step-api";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

interface ConfirmCodeDialogProps<T> {
  title: string;
  method: TwoStepMethod;
  confirm: (code: string) => Promise<T>;
  onConfirmed: (result: T) => void;
  onClose: () => void;
}

/** Asks for a code before a change, since an open session alone doesn't prove who is at the screen. */
export function ConfirmCodeDialog<T>({
  title,
  method,
  confirm,
  onConfirmed,
  onClose,
}: ConfirmCodeDialogProps<T>) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<CodeKind>("digits");
  const change = useMutation({ mutationFn: confirm, onSuccess: onConfirmed });
  const isDigits = kind === "digits";
  const switchKind = () => {
    setKind(isDigits ? "recovery" : "digits");
    change.reset();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t("shared.close")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {t(method === "app" ? "twoStep.profile.confirmApp" : "twoStep.profile.confirmEmail")}
          </DialogDescription>
        </DialogHeader>
        {isDigits && method === "email" && <EmailCodeButton send={manageTwoStepApi.emailCode} />}
        <CodeEntry
          key={kind}
          kind={kind}
          submitLabel={t("twoStep.continue")}
          isPending={change.isPending}
          error={change.error}
          onSubmit={({ code }) => change.mutate(code)}
        />
        <Button type="button" variant="ghost" onClick={switchKind}>
          {t(isDigits ? "twoStep.useRecovery" : "twoStep.useCode")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
