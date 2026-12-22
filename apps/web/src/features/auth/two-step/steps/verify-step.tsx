import type { CurrentUser, TwoStepState } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CodeEntry } from "../codes/code-entry";
import type { CodeKind } from "../codes/code-schema";
import { EmailCodeButton } from "../codes/email-code-button";
import { twoStepApi } from "../two-step-api";

interface VerifyStepProps {
  state: TwoStepState;
  onDone: (user: CurrentUser) => void;
}

/** The code from the person's app or inbox, or a recovery code when they have neither. */
export function VerifyStep({ state, onDone }: VerifyStepProps) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<CodeKind>("digits");
  const verify = useMutation({ mutationFn: twoStepApi.verify, onSuccess: onDone });
  const isDigits = kind === "digits";
  const switchKind = () => {
    setKind(isDigits ? "recovery" : "digits");
    verify.reset();
  };
  return (
    <div className="grid gap-4">
      <CodeEntry
        key={kind}
        kind={kind}
        offersTrust
        submitLabel={t("twoStep.continue")}
        isPending={verify.isPending}
        error={verify.error}
        onSubmit={(values) => verify.mutate(values)}
      />
      {isDigits && state.method === "email" && (
        <EmailCodeButton send={twoStepApi.emailCode} wasSent />
      )}
      <button
        type="button"
        className="justify-self-start text-[13px] font-bold text-brand hover:underline"
        onClick={switchKind}
      >
        {t(isDigits ? "twoStep.useRecovery" : "twoStep.useCode")}
      </button>
    </div>
  );
}
