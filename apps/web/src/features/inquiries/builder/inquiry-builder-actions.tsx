import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FormBar } from "@/shared/ui/form-bar";
import { nextStep, previousStep } from "@/shared/ui/form-steps/steps";
import { INQUIRY_STEPS, type InquiryStep } from "./model/inquiry-steps";

interface InquiryBuilderActionsProps {
  step: InquiryStep;
  onStep: (step: InquiryStep) => void;
  onCancel: () => void;
  isNew: boolean;
  pending: boolean;
}

/**
 * Back, or Cancel on the first step. An inquiry being edited can be saved
 * from any step; a new one is created from the last. Pinned to the bottom on phones.
 */
export function InquiryBuilderActions(props: InquiryBuilderActionsProps) {
  const { step, onStep, onCancel, isNew, pending } = props;
  const { t } = useTranslation();
  const previous = previousStep(INQUIRY_STEPS, step);
  const next = nextStep(INQUIRY_STEPS, step);
  const saveLabel = t(isNew ? "inquiries.builder.create" : "inquiries.builder.save");
  return (
    <FormBar
      start={
        previous ? (
          <Button type="button" variant="ghost" onClick={() => onStep(previous)}>
            <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
            {t("inquiries.builder.back")}
          </Button>
        ) : (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t("shared.cancel")}
          </Button>
        )
      }
    >
      {!isNew && next && (
        <Button type="submit" variant="secondary" disabled={pending} aria-busy={pending}>
          {saveLabel}
        </Button>
      )}
      {next ? (
        // Its own key: reusing this button as the submit one would let the click that
        // opens the last step also submit the form.
        <Button key="next" type="button" onClick={() => onStep(next)}>
          {t("inquiries.builder.next")}
          <ArrowRight aria-hidden className="rtl:-scale-x-100" />
        </Button>
      ) : (
        <Button key="submit" type="submit" disabled={pending} aria-busy={pending}>
          {saveLabel}
        </Button>
      )}
    </FormBar>
  );
}
