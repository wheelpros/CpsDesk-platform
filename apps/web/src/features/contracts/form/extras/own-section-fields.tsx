import {
  CONTRACT_TEXT_MAX_LENGTH,
  CONTRACT_TITLE_MAX_LENGTH,
  type OwnContractSection,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { useTextEditor } from "../text/text-editor";
import { writeOwnSection } from "../text/text-edits";
import { partOf } from "../parts/contract-place";
import { FormPart, isMarkedIn } from "../parts/form-part";

/** A section the team writes from scratch: its title and its text. */
export function OwnSectionFields({ section }: { section: OwnContractSection }) {
  const { t } = useTranslation();
  const { edit, marked } = useTextEditor();
  const { id } = section;
  const input = (name: "title" | "text") => {
    const part = partOf({ part: "own", id, input: name });
    return {
      part,
      field: {
        label: t(`contracts.form.more.own.${name}`),
        help: t(`contracts.form.more.own.${name}Hint`),
        error: isMarkedIn(marked, part) ? t("contracts.form.writeThis") : undefined,
      },
      control: {
        dir: "auto",
        "aria-required": true,
        value: section[name],
        onChange: (event: { target: { value: string } }) =>
          edit(writeOwnSection(id, { [name]: event.target.value })),
      } as const,
    };
  };
  const title = input("title");
  const text = input("text");
  return (
    <>
      <FormPart part={title.part}>
        <FormField {...title.field}>
          {({ id: inputId, describedBy, isInvalid, placeholder }) => (
            <Input
              {...title.control}
              id={inputId}
              className="h-11"
              maxLength={CONTRACT_TITLE_MAX_LENGTH}
              placeholder={placeholder}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
            />
          )}
        </FormField>
      </FormPart>
      <FormPart part={text.part}>
        <FormField {...text.field}>
          {({ id: inputId, describedBy, isInvalid, placeholder }) => (
            <Textarea
              {...text.control}
              id={inputId}
              rows={4}
              maxLength={CONTRACT_TEXT_MAX_LENGTH}
              placeholder={placeholder}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
            />
          )}
        </FormField>
      </FormPart>
    </>
  );
}
