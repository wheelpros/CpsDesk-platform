import { CONTENT_APPROVAL_TEXT_MAX_LENGTH, type StaffPost } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApproverField } from "@/features/clients/approver-field";
import { Card } from "@/shared/ui/card";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";
import type { PostFormValues } from "../../model/post-form-schema";
import { SwitchRow } from "@/shared/ui/switch-row";

interface ApprovalCardProps {
  form: UseFormReturn<PostFormValues>;
  post?: StaffPost;
}

/** Whether to ask the client to approve the post, with an optional note to them. */
export function ApprovalCard({ form, post }: ApprovalCardProps) {
  const { t } = useTranslation();
  const [askApproval, clientId] = form.watch(["askApproval", "clientId"]);
  const waiting = post?.approval === "pending";
  return (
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
            <Controller
              control={form.control}
              name="approver"
              render={({ field }) => (
                <ApproverField clientId={clientId} picked={field.value} onPick={field.onChange} />
              )}
            />
          )}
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
  );
}
