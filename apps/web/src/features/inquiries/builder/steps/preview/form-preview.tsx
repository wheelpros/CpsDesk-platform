import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, type KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { LeadFormFields } from "../../../public/fields/lead-form-fields";
import {
  blankLead,
  leadForm,
  type AskedForm,
  type LeadFormValues,
} from "../../../public/model/lead-form-schema";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";

/** The inquiry's questions as the public form asks them, with ids that only last for the preview. */
const askedOf = (values: InquiryFormValues): AskedForm => ({
  emailRule: values.emailRule,
  phoneRule: values.phoneRule,
  questions: values.questions.map((question, at) => ({
    id: question.questionId ?? `preview-${at}`,
    type: question.type,
    prompt: question.prompt.trim(),
    required: question.required,
    options: question.options.map((option) => option.trim()).filter(Boolean),
    single: question.single,
  })),
});

/**
 * The public form, live: it can be filled in and checked like the real one,
 * but nothing is sent.
 */
export function FormPreview({ values }: { values: InquiryFormValues }) {
  const { t } = useTranslation();
  const asked = useMemo(() => askedOf(values), [values]);
  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadForm(asked)),
    defaultValues: blankLead(asked),
  });
  const check = form.handleSubmit(() => {
    toast.success(t("inquiries.builder.preview.allGood"));
    form.reset(blankLead(asked));
  });
  /** The preview sits inside the builder's form: Enter checks the preview instead of saving the inquiry. */
  const keepEnter = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    void check();
  };

  return (
    <FormCard id="inquiry-preview" title={t("inquiries.builder.preview.form")}>
      <div className="grid gap-1">
        <p className="text-[17px] font-bold">
          <bdi>{values.title.trim() || t("inquiries.builder.preview.untitled")}</bdi>
        </p>
        {values.intro.trim() && (
          <p className="text-sm whitespace-pre-line text-ink-muted">
            <bdi>{values.intro.trim()}</bdi>
          </p>
        )}
      </div>
      <div onKeyDown={keepEnter}>
        <LeadFormFields form={form} asked={asked} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" onClick={() => void check()}>
          {t("inquiries.builder.preview.tryIt")}
        </Button>
        <p className="text-xs text-ink-muted">{t("inquiries.builder.preview.nothingSent")}</p>
      </div>
    </FormCard>
  );
}
