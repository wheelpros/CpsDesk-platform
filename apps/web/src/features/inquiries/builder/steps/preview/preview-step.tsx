import type { InquiryOwners } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { InquiryStepHeading } from "../inquiry-step-heading";
import { FormPreview } from "./form-preview";
import { PreviewSummary } from "./preview-summary";

interface PreviewStepProps {
  form: UseFormReturn<InquiryFormValues>;
  owners: InquiryOwners["items"];
}

/** Step four, a last look: the settings at a glance and the form as visitors will see it. */
export function PreviewStep({ form, owners }: PreviewStepProps) {
  const values = form.watch();
  return (
    <div className="grid gap-4.5">
      <InquiryStepHeading step="preview" />
      <PreviewSummary values={values} owners={owners} />
      <FormPreview values={values} />
    </div>
  );
}
