import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { nextStep, previousStep } from "@/shared/ui/form-steps/steps";
import { PHASE_STEPS, type PhaseStep } from "./model/phase-steps";
import type { SaveIntent } from "./model/phase-schedule";

interface PhaseFormActionsProps {
  step: PhaseStep;
  onStep: (step: PhaseStep) => void;
  onCancel: () => void;
  /** The phase is already out or scheduled: saving keeps it that way. */
  published: boolean;
  /** What the publish button does: publish, schedule, or keep a live phase live. */
  publishLabel: string;
  onSave: (intent: SaveIntent) => void;
  pending: boolean;
}

/**
 * Back or cancel at the start. Before the last step: save as it stands, and
 * next. On the last step, a draft or publishing. Pinned to the bottom on phones.
 */
export function PhaseFormActions(props: PhaseFormActionsProps) {
  const { step, onStep, onCancel, published, publishLabel, onSave, pending } = props;
  const { t } = useTranslation();
  const previous = previousStep(PHASE_STEPS, step);
  const next = nextStep(PHASE_STEPS, step);
  const saveButton = (intent: SaveIntent, label: string, variant?: "secondary") => (
    <Button
      type="button"
      variant={variant}
      disabled={pending}
      aria-busy={pending}
      onClick={() => onSave(intent)}
    >
      {label}
    </Button>
  );

  return (
    <div className="flex items-center gap-2 border-t border-line bg-canvas py-3 max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-0 max-tablet:z-20 max-tablet:px-4">
      {previous ? (
        <Button type="button" variant="ghost" onClick={() => onStep(previous)}>
          <ArrowLeft aria-hidden className="rtl:-scale-x-100" />
          {t("projects.phaseForm.back")}
        </Button>
      ) : (
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("shared.cancel")}
        </Button>
      )}
      <div className="ms-auto flex items-center gap-2">
        {next ? (
          <>
            {published
              ? saveButton("publish", t("projects.phaseForm.saveChanges"), "secondary")
              : saveButton("draft", t("projects.phaseForm.saveDraft"), "secondary")}
            <Button type="button" onClick={() => onStep(next)}>
              {t("projects.phaseForm.next")}
              <ArrowRight aria-hidden className="rtl:-scale-x-100" />
            </Button>
          </>
        ) : (
          <>
            {saveButton("draft", t("projects.phaseForm.saveDraft"), "secondary")}
            {saveButton("publish", publishLabel)}
          </>
        )}
      </div>
    </div>
  );
}
