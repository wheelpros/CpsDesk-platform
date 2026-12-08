import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { FormAlert } from "@/shared/ui/form-alert";
import { LeadFormFields } from "./fields/lead-form-fields";
import { blankLead, leadForm, type AskedForm, type LeadFormValues } from "./model/lead-form-schema";
import { publicInquiryApi } from "./public-inquiry-api";

interface PublicLeadFormProps {
  slug: string;
  asked: AskedForm;
  /** The inquiry's own thank-you, or null for the usual one. */
  onSent: (thankYou: string | null) => void;
}

/**
 * A visitor's answers, checked here first and then by the server. Two quiet
 * spam checks travel with them: a field people never see, and when the form was shown.
 */
export function PublicLeadForm({ slug, asked, onSent }: PublicLeadFormProps) {
  const { t } = useTranslation();
  const [startedAt] = useState(() => Date.now());
  const [website, setWebsite] = useState("");
  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadForm(asked)),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: blankLead(asked),
  });
  const submit = useMutation({
    mutationFn: (values: LeadFormValues) =>
      publicInquiryApi.submit(slug, { ...values, website, startedAt }),
    onSuccess: (receipt) => onSent(receipt.thankYou),
  });
  const problem =
    submit.error instanceof ApiRequestError && submit.error.code === "inquiry_closed"
      ? t("inquiries.answer.closedBody")
      : submit.error instanceof ApiRequestError && submit.error.status === 429
        ? t("inquiries.answer.tooMany")
        : submit.error && t("inquiries.answer.sendFailed");

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => submit.mutate(values))}
      className="grid gap-5"
    >
      <LeadFormFields form={form} asked={asked} />
      <div aria-hidden className="absolute -start-[9999px] size-px overflow-hidden">
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </label>
      </div>
      {problem && <FormAlert>{problem}</FormAlert>}
      <Button type="submit" size="lg" disabled={submit.isPending} aria-busy={submit.isPending}>
        {t("inquiries.answer.send")}
      </Button>
    </form>
  );
}
