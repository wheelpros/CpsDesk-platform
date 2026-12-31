import type { TwoStepMethod, TwoStepSetUp, TwoStepState } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { AppSetup } from "./app-setup";
import { CodeEntry } from "../codes/code-entry";
import type { CodeForm } from "../codes/code-schema";
import { EmailCodeButton } from "../codes/email-code-button";
import { twoStepApi } from "../two-step-api";

interface SetupStepProps {
  state: TwoStepState;
  onDone: (setUp: TwoStepSetUp) => void;
}

/** Choosing where codes come from, and proving it works with a first one. */
export function SetupStep({ state, onDone }: SetupStepProps) {
  const { t } = useTranslation();
  const [method, setMethod] = useState<TwoStepMethod>(state.choices[0] ?? "app");
  const [isEmailed, setIsEmailed] = useState(false);
  const setUp = useMutation({
    mutationFn: (values: CodeForm) => twoStepApi.setUp({ method, ...values }),
    onSuccess: onDone,
  });
  const choose = (next: TwoStepMethod) => {
    setMethod(next);
    setUp.reset();
  };
  const entry = (
    <CodeEntry
      key={method}
      offersTrust
      submitLabel={t("twoStep.turnOn")}
      isPending={setUp.isPending}
      error={setUp.error}
      onSubmit={(values) => setUp.mutate(values)}
    />
  );

  return (
    <div className="grid gap-6">
      {state.choices.length > 1 && (
        <ChoiceCards
          legend={t("twoStep.choose")}
          value={method}
          onChange={choose}
          columns={1}
          choices={state.choices.map((value) => ({
            value,
            label: t(`twoStep.method.${value}`),
            tag: value === "app" ? t("twoStep.recommended") : undefined,
            hint: t(`twoStep.method.${value}Hint`, { email: isolate(state.email) }),
          }))}
        />
      )}
      {method === "app" ? (
        <AppSetup>{entry}</AppSetup>
      ) : (
        <>
          <EmailCodeButton
            send={twoStepApi.emailCode}
            wasSent={isEmailed}
            onSent={() => setIsEmailed(true)}
          />
          {isEmailed && entry}
        </>
      )}
    </div>
  );
}
