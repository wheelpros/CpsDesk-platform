import type { InquiryDetail, InquiryOwners } from "@cpsdesk/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { Button, buttonVariants } from "@/shared/ui/button";
import { SteppedForm } from "@/shared/ui/form-steps/stepped-form";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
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
  const { t } = useTranslation();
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
  const saveButton = (variant: "primary" | "secondary") => (
    <Button
      key="submit"
      type="submit"
      variant={variant}
      disabled={save.isPending}
      aria-busy={save.isPending}
    >
      {t(inquiry ? "inquiries.builder.save" : "inquiries.builder.create")}
    </Button>
  );

  return (
    <SteppedForm
      label={t("inquiries.builder.steps.label")}
      steps={INQUIRY_STEPS.map((id) => ({
        id,
        title: t(`inquiries.builder.steps.${id}.title`),
        caption: t(`inquiries.builder.steps.${id}.audience`),
      }))}
      step={step}
      failed={failed}
      onStep={goTo}
      onSubmit={() => void submit()}
      cancel={
        <Link
          {...(inquiry
            ? { to: "/inquiries/$id", params: { id: inquiry.id } }
            : { to: "/inquiries" })}
          className={buttonVariants({ variant: "ghost" })}
        >
          {t("shared.cancel")}
        </Link>
      }
      aside={inquiry && saveButton("secondary")}
      finish={saveButton("primary")}
      problem={save.problem}
      unsaved={() => isDirty && !save.hasSaved()}
    >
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
    </SteppedForm>
  );
}
