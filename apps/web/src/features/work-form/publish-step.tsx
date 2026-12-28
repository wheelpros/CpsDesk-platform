import type { ApprovalState } from "@cpsdesk/contracts";
import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { AskOnSave } from "@/features/approvals/ask-on-save";
import { AskOnSaveCard } from "@/features/approvals/ask-on-save-card";
import { Button } from "@/shared/ui/button";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import type { Standing } from "./model/schedule";
import { ScheduleFields } from "./fields/schedule-fields";
import { WorkStepHeading } from "./work-step-heading";

interface PublishStepProps {
  copy: string;
  /** Where it stands now, as a badge. */
  badge: ReactNode;
  /** For those who can't publish: who does. */
  publishedByOthers?: string;
  /** The client who may be asked to approve; none when the viewer can't ask. */
  askClientId: string | null;
  approval: ApprovalState | null;
  /** Where it stands as saved; a new one is a draft. */
  standing: Standing;
  /** Whether what the team was asked for is there. */
  readiness?: ReactNode;
  /** Shown to those who may delete what is saved. */
  onDelete?: { label: string; open: () => void };
}

/** The last step: when the client sees it, and whether to ask them first. */
export function PublishStep(props: PublishStepProps) {
  const { copy, badge, publishedByOthers, askClientId, approval, standing, readiness, onDelete } =
    props;
  const { t } = useTranslation();
  const form = useFormContext<{ ask: AskOnSave }>();
  return (
    <div className="grid gap-4.5">
      <WorkStepHeading audience="release" copy={copy} />
      {readiness}
      <FormCard id="work-schedule" title={t("workForm.when")} aside={badge}>
        {publishedByOthers ? (
          <p className="rounded-control bg-canvas px-3 py-2.5 text-[13px] text-ink-muted">
            {publishedByOthers}
          </p>
        ) : (
          <ScheduleFields />
        )}
      </FormCard>
      {askClientId && (
        <Controller
          control={form.control}
          name="ask"
          render={({ field }) => (
            <AskOnSaveCard
              clientId={askClientId}
              approval={approval}
              hint={t(`approvals.askOnSaveHint.${standing}`)}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      )}
      {onDelete && (
        <div>
          <Button type="button" variant="ghost" className="text-danger" onClick={onDelete.open}>
            <Trash2 aria-hidden />
            {onDelete.label}
          </Button>
        </div>
      )}
    </div>
  );
}
