import type { ContentOptions, StaffPost } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AskOnSaveCard } from "@/features/approvals/ask-on-save-card";
import { Card } from "@/shared/ui/card";
import { StageBadge } from "../../../content-labels";
import { mayAskApproval } from "../../model/may-ask-approval";
import type { PostFormValues } from "../../model/post-form-schema";
import { StepHeading } from "../step-heading";
import { ScheduleFields } from "./schedule-fields";

interface PublishStepProps {
  form: UseFormReturn<PostFormValues>;
  options: ContentOptions;
  post?: StaffPost;
}

/** Step three: when the client sees it (publishers only), and whether to ask them first. */
export function PublishStep({ form, options, post }: PublishStepProps) {
  const { t } = useTranslation();
  const canPublish = options.can.publish;
  const clientId = form.watch("clientId");
  const canAsk = mayAskApproval(options, post, clientId);
  return (
    <div className="grid gap-4.5">
      <StepHeading step="publish" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[15px] font-bold">{t("content.form.when")}</h3>
          <StageBadge stage={post?.stage ?? "draft"} />
        </div>
        {canPublish ? (
          <ScheduleFields form={form} />
        ) : (
          <p className="rounded-control bg-canvas px-3 py-2.5 text-[13px] text-ink-muted">
            {t("content.form.publisherSchedules")}
          </p>
        )}
      </Card>
      {canAsk && (
        <Controller
          control={form.control}
          name="ask"
          render={({ field }) => (
            <AskOnSaveCard
              clientId={clientId}
              approval={post?.approval ?? null}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      )}
    </div>
  );
}
