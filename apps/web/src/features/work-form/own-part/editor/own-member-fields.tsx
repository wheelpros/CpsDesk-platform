import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { EstimateFields } from "@/shared/estimates/estimate-fields";
import { asksEstimate } from "@/shared/estimates/own-estimate";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { formatList } from "@/shared/lib/lists";
import type { WorkInputs } from "@/shared/team/inputs/work-inputs";
import type { TeamMember } from "@/shared/team/team-member";
import { ownCardOf, type OwnFields, type OwnMember } from "./own-member";
import { OwnNoteField } from "../own-note-field";

interface OwnMemberFieldsProps<Input extends string> {
  own: OwnMember;
  inputs: WorkInputs<Input>;
  /** Their inputs are closed, so an empty one can't keep them from finishing. */
  isLocked: boolean;
  disabled: boolean;
}

/** On the editor's own card in the Team step: the estimate and note nobody else writes for them. */
export function OwnMemberFields<Input extends string>(props: OwnMemberFieldsProps<Input>) {
  const { own, inputs, isLocked, disabled } = props;
  const { t, i18n } = useTranslation();
  const form = useFormContext<{ teammates: TeamMember[]; own: OwnFields }>();
  const errorOf = useErrorOf(form);
  const card = ownCardOf(form.watch("teammates"), own);
  if (!card) return null;
  const { status } = card.member;
  const given: readonly string[] = card.member.inputs;
  const missing =
    status === "done" && !isLocked
      ? inputs.all.filter((input) => given.includes(input) && !inputs.state[input])
      : [];
  return (
    <div role="group" aria-label={t("workInputs.yourPart")} className="grid gap-4">
      {missing.length > 0 && (
        <p role="status" className="text-xs font-semibold text-danger">
          {t("workInputs.beforeDone", {
            inputs: formatList(missing.map(inputs.labelOf), i18n.language),
          })}
        </p>
      )}
      {status !== "todo" && asksEstimate(card.part, status) && (
        <Controller
          control={form.control}
          name="own.estimate"
          render={({ field }) => (
            <EstimateFields
              value={field.value}
              onChange={(estimate) => {
                field.onChange(estimate);
                form.clearErrors("own.estimate");
              }}
              error={errorOf("own.estimate")}
              disabled={disabled}
              inputRef={field.ref}
            />
          )}
        />
      )}
      <Controller
        control={form.control}
        name="own.workNote"
        render={({ field }) => (
          <OwnNoteField value={field.value} onChange={field.onChange} disabled={disabled} />
        )}
      />
    </div>
  );
}
