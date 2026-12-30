import {
  CONTRACT_LINE_MAX_LENGTH,
  CONTRACT_TEXT_MAX_LENGTH,
  isOneLineField,
  isRequiredField,
  type ContractField as Field,
  type ContractSection,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { OptionalTag } from "@/shared/ui/optional-tag";
import { Textarea } from "@/shared/ui/textarea";
import { useTextEditor } from "../text/text-editor";
import { writeField } from "../text/text-edits";
import { FormPart, isMarkedIn } from "./form-part";

interface ContractFieldProps {
  section: ContractSection;
  field: Field;
}

/** One part of the contract's wording, with a short example inside while it is empty. */
export function ContractField({ section, field }: ContractFieldProps) {
  const { t } = useTranslation();
  const { text, edit, marked } = useTextEditor();
  const required = isRequiredField(section, field);
  const isMissing = isMarkedIn(marked, field);
  const shared = {
    dir: "auto",
    value: text.fields[field] ?? "",
    onChange: (event: { target: { value: string } }) => edit(writeField(field, event.target.value)),
    "aria-required": required || undefined,
  } as const;
  return (
    <FormPart part={field}>
      <FormField
        label={t(`contracts.paper.fields.${field}`)}
        help={t(`contracts.hints.${field}`)}
        aside={!required && <OptionalTag />}
        error={isMissing ? t("contracts.form.writeThis") : undefined}
      >
        {({ id, describedBy, isInvalid, placeholder }) => {
          const named = {
            id,
            placeholder,
            "aria-describedby": describedBy,
            "aria-invalid": isInvalid || undefined,
          };
          return isOneLineField(field) ? (
            <Input {...shared} {...named} maxLength={CONTRACT_LINE_MAX_LENGTH} className="h-11" />
          ) : (
            <Textarea {...shared} {...named} rows={3} maxLength={CONTRACT_TEXT_MAX_LENGTH} />
          );
        }}
      </FormField>
    </FormPart>
  );
}
