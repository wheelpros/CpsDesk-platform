import {
  CONTENT_APPROVAL_TEXT_MAX_LENGTH,
  type ContentStage,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { Card } from "@/shared/ui/card";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";
import { StageBadge } from "../content-labels";
import type { PostFormValues } from "./post-form-schema";
import { StepHeading } from "./step-heading";

interface PublishStepProps {
  form: UseFormReturn<PostFormValues>;
  canPublish: boolean;
  stage: ContentStage;
  post?: StaffPost;
}

/** Step three: when the client sees it (publishers only), and whether to ask them first. */
export function PublishStep({ form, canPublish, stage, post }: PublishStepProps) {
  const { t } = useTranslation();
  const [clientId, askApproval] = form.watch(["clientId", "askApproval"]);
  const waiting = post?.approval === "pending";
  return (
    <div className="grid gap-4.5">
      <StepHeading step="publish" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[15px] font-bold">{t("content.form.when")}</h3>
          <StageBadge stage={stage} />
        </div>
        {canPublish ? (
          <Schedule form={form} />
        ) : (
          <p className="rounded-control bg-canvas px-3 py-2.5 text-[13px] text-ink-muted">
            {t("content.form.publisherSchedules")}
          </p>
        )}
        <p className="text-xs text-ink-muted" aria-live="polite">
          {t(`content.form.stageHint.${stage}`)}
        </p>
      </Card>
      {clientId && (
        <Card className="grid gap-4 px-4 py-5 tablet:px-6">
          <h3 className="text-[15px] font-bold">{t("content.approval.title")}</h3>
          {waiting ? (
            <p className="rounded-control bg-warn-soft px-3 py-2.5 text-[13px]">
              {t("content.form.alreadyWaiting")}
            </p>
          ) : (
            <>
              <Controller
                control={form.control}
                name="askApproval"
                render={({ field }) => (
                  <SwitchRow
                    label={t("content.form.askApproval")}
                    hint={t("content.form.askApprovalHint")}
                    checked={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {askApproval && (
                <FormField label={t("content.approval.note")}>
                  {({ id }) => (
                    <Textarea
                      id={id}
                      dir="auto"
                      className="min-h-16"
                      maxLength={CONTENT_APPROVAL_TEXT_MAX_LENGTH}
                      placeholder={t("content.approval.notePlaceholder")}
                      {...form.register("approvalNote")}
                    />
                  )}
                </FormField>
              )}
            </>
          )}
        </Card>
      )}
    </div>
  );
}

function Schedule({ form }: { form: UseFormReturn<PostFormValues> }) {
  const { t } = useTranslation();
  const today = useAgencyToday();
  const [date, publishNow] = form.watch(["date", "publishNow"]);
  return (
    <>
      <Controller
        control={form.control}
        name="publishNow"
        render={({ field }) => (
          <SwitchRow
            label={t("content.form.publishNow")}
            hint={t("content.form.publishNowHint")}
            checked={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {!publishNow && (
        <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
          <Controller
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormField label={t("content.form.date")}>
                {({ id }) => (
                  <DatePicker
                    id={id}
                    value={field.value}
                    onChange={field.onChange}
                    min={today}
                    placeholder={t("projects.form.pickDate")}
                    clearLabel={t("projects.form.clearDate")}
                  />
                )}
              </FormField>
            )}
          />
          <FormField label={t("content.form.time")}>
            {({ id }) => (
              <Input id={id} type="time" dir="ltr" disabled={!date} {...form.register("time")} />
            )}
          </FormField>
        </div>
      )}
    </>
  );
}

interface SwitchRowProps {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SwitchRow({ label, hint, checked, onChange }: SwitchRowProps) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid gap-0.5">
        <label htmlFor={id} className="text-[13px] font-bold">
          {label}
        </label>
        <p id={`${id}-hint`} className="text-xs text-ink-muted">
          {hint}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        aria-describedby={`${id}-hint`}
      />
    </div>
  );
}
