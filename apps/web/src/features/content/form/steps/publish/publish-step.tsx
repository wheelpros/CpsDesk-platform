import type { ContentStage, StaffPost } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { StageBadge } from "../../../content-labels";
import type { PostFormValues } from "../../model/post-form-schema";
import { StepHeading } from "../step-heading";
import { ApprovalCard } from "./approval-card";
import { ScheduleFields } from "./schedule-fields";

interface PublishStepProps {
  form: UseFormReturn<PostFormValues>;
  canPublish: boolean;
  stage: ContentStage;
  post?: StaffPost;
}

/** Step three: when the client sees it (publishers only), and whether to ask them first. */
export function PublishStep({ form, canPublish, stage, post }: PublishStepProps) {
  const { t } = useTranslation();
  const clientId = form.watch("clientId");
  return (
    <div className="grid gap-4.5">
      <StepHeading step="publish" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[15px] font-bold">{t("content.form.when")}</h3>
          <StageBadge stage={stage} />
        </div>
        {canPublish ? (
          <ScheduleFields form={form} />
        ) : (
          <p className="rounded-control bg-canvas px-3 py-2.5 text-[13px] text-ink-muted">
            {t("content.form.publisherSchedules")}
          </p>
        )}
        <p className="text-xs text-ink-muted" aria-live="polite">
          {stage !== "draft" && t(`content.form.stageHint.${stage}`)}
        </p>
      </Card>
      {clientId && <ApprovalCard form={form} post={post} />}
    </div>
  );
}
