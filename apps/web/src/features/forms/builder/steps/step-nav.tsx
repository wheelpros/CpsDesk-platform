import { Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { useBuilderContext } from "../builder-context";
import type { BuilderStep } from "../checks/checks";

interface StepNavProps {
  sendLabel: string;
  onSend: () => void;
  isSending: boolean;
}

/** Back and Continue, at the bottom of the screen on a phone. Continue always answers, by going to what is missing. */
export function StepNav({ sendLabel, onSend, isSending }: StepNavProps) {
  const { t } = useTranslation();
  const { step, goToStep, checks } = useBuilderContext();
  const send = () => (checks.length ? goToStep(3) : onSend());
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-auto flex justify-between gap-2.5 border-t border-line bg-canvas px-4 py-2.5 tablet:static tablet:mx-0 tablet:mt-0 tablet:border-0 tablet:px-0">
      {step > 1 && (
        <Button
          variant="secondary"
          className="h-12.5 flex-1 rounded-2xl tablet:h-11 tablet:flex-none"
          onClick={() => goToStep((step - 1) as BuilderStep)}
        >
          {t("forms.builder.previous")}
        </Button>
      )}
      <Button
        className="ms-auto h-12.5 flex-2 rounded-2xl tablet:h-11 tablet:flex-none"
        disabled={isSending}
        aria-busy={isSending}
        onClick={step === 3 ? send : () => goToStep((step + 1) as BuilderStep)}
      >
        {step === 3 && <Send className="rtl:-scale-x-100" aria-hidden />}
        {step === 3 ? sendLabel : t("forms.builder.continue")}
      </Button>
    </div>
  );
}
