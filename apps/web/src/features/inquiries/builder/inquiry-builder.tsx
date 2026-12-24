import type { InquiryDetail, InquiryOwners } from "@cpsdesk/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { formatList } from "@/shared/lib/lists";
import { FormAlert } from "@/shared/ui/form-alert";
import { StepBar } from "@/shared/ui/form-steps/step-bar";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { InquiryBuilderActions } from "./inquiry-builder-actions";
import { inquiryForm, type InquiryFormValues } from "./model/inquiry-form-schema";
import { INQUIRY_STEP_FIELDS, INQUIRY_STEPS, type InquiryStep } from "./model/inquiry-steps";
import { emptyInquiry, valuesOf } from "./model/inquiry-values";
import { DetailsStep } from "./steps/details/details-step";
import { PreviewStep } from "./steps/preview/preview-step";
import { QuestionsStep } from "./steps/questions/questions-step";
import { SettingsStep } from "./steps/settings/settings-step";
import { useSaveInquiry } from "./use-save-inquiry";

/** A new inquiry is owned by whoever builds it, when they can own one. */
const newInquiryFor = (userId: string, owners: InquiryOwners["items"]) => ({
  ...emptyInquiry(),
  ownerUserId: owners.some((owner) => owner.id === userId) ? userId : "",
});

interface InquiryBuilderProps {
  owners: InquiryOwners["items"];
  inquiry?: InquiryDetail;
  step: InquiryStep;
  onStep: (step: InquiryStep) => void;
}

/**
 * Build or edit an inquiry in four steps on one form. Going back is free;
 * moving on checks the steps left behind, and a failed save opens the first
 * step with something to fix.
 */
export function InquiryBuilder({ owners, inquiry, step, onStep }: InquiryBuilderProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const today = useAgencyToday();
  const me = useSignedInUser();
  const form = useForm<InquiryFormValues>({
    resolver: zodResolver(inquiryForm({ today, savedClosesOn: inquiry?.closesOn ?? null })),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: inquiry ? valuesOf(inquiry) : newInquiryFor(me.id, owners),
  });
  const { failed, goTo, openFirstFailed } = useStepNavigation({
    form,
    steps: INQUIRY_STEPS,
    fieldsOf: INQUIRY_STEP_FIELDS,
    step,
    onStep,
  });
  const save = useSaveInquiry({ form, inquiry, onStep });
  // Read while rendering: the form tracks changes only for what a render has asked about.
  const { isDirty } = form.formState;
  const submit = form.handleSubmit((values) => save.mutate(values), openFirstFailed);
  const cancel = () =>
    inquiry
      ? navigate({ to: "/inquiries/$id", params: { id: inquiry.id } })
      : navigate({ to: "/inquiries" });

  return (
    <form noValidate onSubmit={submit} className="grid gap-5 pb-24 tablet:pb-0">
      <StepBar
        label={t("inquiries.builder.steps.label")}
        steps={INQUIRY_STEPS.map((id) => ({
          id,
          title: t(`inquiries.builder.steps.${id}.title`),
          caption: t(`inquiries.builder.steps.${id}.audience`),
        }))}
        current={step}
        failed={failed}
        needsFixLabel={t("inquiries.builder.steps.needsFix")}
        onStep={goTo}
      />
      {failed.length > 0 && (
        <FormAlert>
          {t("inquiries.builder.fixSteps", {
            steps: formatList(
              failed.map((s) => t(`inquiries.builder.steps.${s}.title`)),
              i18n.language,
            ),
          })}
        </FormAlert>
      )}
      <div hidden={step !== "details"}>
        <DetailsStep form={form} savedSlug={inquiry?.slug ?? null} />
      </div>
      <div hidden={step !== "questions"}>
        <QuestionsStep form={form} leadCount={inquiry?.leadCount ?? 0} />
      </div>
      <div hidden={step !== "settings"}>
        <SettingsStep form={form} owners={owners} savedClosesOn={inquiry?.closesOn ?? null} />
      </div>
      {step === "preview" && <PreviewStep form={form} owners={owners} />}
      {save.problem && <FormAlert>{save.problem}</FormAlert>}
      <InquiryBuilderActions
        step={step}
        onStep={goTo}
        onCancel={() => void cancel()}
        isNew={!inquiry}
        pending={save.isPending}
      />
      <LeaveDialog
        when={() => isDirty && !save.hasSaved()}
        title={t("inquiries.builder.leave.title")}
        body={t("inquiries.builder.leave.body")}
      />
    </form>
  );
}
