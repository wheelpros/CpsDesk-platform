import type { StaffPhase } from "@cpsdesk/contracts";
import { Trash2 } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AskOnSaveCard } from "@/features/approvals/ask-on-save-card";
import { Button } from "@/shared/ui/button";
import { VisibilityBadge } from "@/features/projects/project-labels";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import type { PhaseFormValues } from "../../model/phase-form-schema";
import { PhaseStepHeading } from "../phase-step-heading";
import { ScheduleFields } from "./schedule-fields";

interface PublishStepProps {
  form: UseFormReturn<PhaseFormValues>;
  clientId: string;
  phase?: StaffPhase;
  canAsk: boolean;
  onDelete: () => void;
}

/**
 * Step three: when the client sees the phase and, for those who may, whether
 * to ask them first. A saved phase can be deleted from here.
 */
export function PublishStep({ form, clientId, phase, canAsk, onDelete }: PublishStepProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4.5">
      <PhaseStepHeading step="publish" />
      <FormCard
        id="phase-scheduling"
        title={t("projects.phaseForm.scheduling")}
        aside={<VisibilityBadge visibility={phase?.visibility ?? "draft"} />}
      >
        <ScheduleFields form={form} />
      </FormCard>
      {canAsk && (
        <Controller
          control={form.control}
          name="ask"
          render={({ field }) => (
            <AskOnSaveCard
              clientId={clientId}
              approval={phase?.approval ?? null}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      )}
      {phase?.can.delete && (
        <div>
          <Button type="button" variant="ghost" className="text-danger" onClick={onDelete}>
            <Trash2 aria-hidden />
            {t("projects.phases.delete")}
          </Button>
        </div>
      )}
    </div>
  );
}
