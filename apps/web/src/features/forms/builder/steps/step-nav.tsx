import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { useBuilderContext } from "../builder-context";
import type { BuilderStep } from "../checks/checks";

interface StepNavProps {
  sendLabel: string;
  onSend: () => void;
  isSending: boolean;
  onCancel: () => void;
}

/**
 * Back, or Cancel on the first step, then Next or Send. Moving on checks the
 * steps behind it. Pinned to the bottom on phones.
 */
export function StepNav({ sendLabel, onSend, isSending, onCancel }: StepNavProps) {
  const { t } = useTranslation();
  const { step, goToStep, readyToSend } = useBuilderContext();
  return (
    <div className="mt-auto flex items-center gap-2 border-t border-line bg-canvas py-3 max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-0 max-tablet:z-20 max-tablet:px-4">
      {step > 1 ? (
        <Button variant="ghost" onClick={() => goToStep((step - 1) as BuilderStep)}>
          <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
          {t("forms.builder.previous")}
        </Button>
      ) : (
        <Button variant="ghost" onClick={onCancel}>
          {t("shared.cancel")}
        </Button>
      )}
      {step < 3 ? (
        <Button key="next" className="ms-auto" onClick={() => goToStep((step + 1) as BuilderStep)}>
          {t("forms.builder.continue")}
          <ArrowRight aria-hidden className="rtl:-scale-x-100" />
        </Button>
      ) : (
        <Button
          key="send"
          className="ms-auto"
          disabled={isSending}
          aria-busy={isSending}
          onClick={() => readyToSend() && onSend()}
        >
          <Send className="rtl:-scale-x-100" aria-hidden />
          {sendLabel}
        </Button>
      )}
    </div>
  );
}
