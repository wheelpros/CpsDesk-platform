import type { InquiryDetail } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { inquiriesApi } from "../inquiries-api";
import { INQUIRIES } from "../inquiries-queries";
import type { InquiryFormValues } from "./model/inquiry-form-schema";
import type { InquiryStep } from "./model/inquiry-steps";
import { inputOf } from "./model/inquiry-values";

/** API refusals that belong to one field: shown on it, with its step opened. */
const FIELD_REFUSALS: Record<
  string,
  { field: "slug" | "closesOn"; step: InquiryStep; message: string }
> = {
  slug_taken: { field: "slug", step: "details", message: "inquiries.builder.errors.slugTaken" },
  closes_in_the_past: {
    field: "closesOn",
    step: "settings",
    message: "inquiries.builder.errors.closesInThePast",
  },
};

const fieldRefusalOf = (error: unknown) =>
  error instanceof ApiRequestError ? FIELD_REFUSALS[error.code] : undefined;

interface SaveInquiryOptions {
  form: UseFormReturn<InquiryFormValues>;
  inquiry?: InquiryDetail;
  onStep: (step: InquiryStep) => void;
}

/** Creates or updates the inquiry, says so, then opens it. */
export function useSaveInquiry({ form, inquiry, onStep }: SaveInquiryOptions) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  /** Set before opening the saved inquiry, which the leave check reads before the next render. */
  const opened = useRef(false);

  const mutation = useMutation({
    mutationFn: (values: InquiryFormValues) =>
      inquiry
        ? inquiriesApi.update(inquiry.id, { ...inputOf(values), version: inquiry.version })
        : inquiriesApi.create(inputOf(values)),
    onSuccess: async (saved) => {
      const done = inquiry ? "inquiries.builder.saved" : "inquiries.builder.created";
      toast.success(t(done, { name: isolate(saved.title) }));
      opened.current = true;
      await queryClient.invalidateQueries({ queryKey: INQUIRIES });
      await navigate({ to: "/inquiries/$id", params: { id: saved.id } });
    },
    onError: (error) => {
      const refusal = fieldRefusalOf(error);
      if (!refusal) return;
      onStep(refusal.step);
      form.setError(refusal.field, { message: refusal.message }, { shouldFocus: true });
    },
  });

  return { ...mutation, problem: problemOf(mutation.error), hasSaved: () => opened.current };

  function problemOf(error: unknown): string | null {
    if (!error || fieldRefusalOf(error)) return null;
    if (error instanceof ApiRequestError && error.code === "inquiry_changed") {
      return t("inquiries.builder.stale");
    }
    return errorMessage(error, t, { 403: "errors.noAccess" });
  }
}
