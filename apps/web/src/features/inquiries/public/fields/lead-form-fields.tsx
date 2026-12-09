import type { UseFormReturn } from "react-hook-form";
import type { AskedForm, LeadFormValues } from "../model/lead-form-schema";
import { ContactFields } from "./contact-fields";
import { QuestionField } from "./question-field";

interface LeadFormFieldsProps {
  form: UseFormReturn<LeadFormValues>;
  asked: AskedForm;
}

/** Everything a visitor fills in: how to reach them, then the inquiry's questions in order. */
export function LeadFormFields({ form, asked }: LeadFormFieldsProps) {
  return (
    <div className="grid gap-4.5">
      <ContactFields form={form} asked={asked} />
      {asked.questions.map((question) => (
        <QuestionField key={question.id} form={form} question={question} />
      ))}
    </div>
  );
}
