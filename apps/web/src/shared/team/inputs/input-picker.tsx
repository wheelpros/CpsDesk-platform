import { useTranslation } from "react-i18next";
import { Checkbox } from "@/shared/ui/checkbox";
import type { WorkInputs } from "./work-inputs";

interface InputPickerProps<Input extends string> extends Pick<
  WorkInputs<Input>,
  "all" | "labelOf"
> {
  /** Whose inputs these are, already isolated. */
  name: string;
  value: readonly Input[];
  onChange: (inputs: Input[]) => void;
  disabled: boolean;
}

/** What someone fills in: tick each input that is theirs. */
export function InputPicker<Input extends string>(props: InputPickerProps<Input>) {
  const { all, labelOf, name, value, onChange, disabled } = props;
  const { t } = useTranslation();
  const toggle = (input: Input) =>
    onChange(all.filter((each) => (each === input) !== value.includes(each)));
  return (
    <fieldset className="grid min-w-0 gap-2" aria-label={t("workInputs.fillsFor", { name })}>
      <legend className="mb-2 text-xs font-bold">{t("workInputs.fills")}</legend>
      <div className="flex flex-wrap gap-2">
        {all.map((input) => (
          <label
            key={input}
            className="flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-field-line px-3 text-[13px] transition-colors has-data-[state=checked]:border-brand has-data-[state=checked]:bg-brand-soft has-disabled:cursor-default"
          >
            <Checkbox
              checked={value.includes(input)}
              onCheckedChange={() => toggle(input)}
              disabled={disabled}
            />
            {labelOf(input)}
          </label>
        ))}
      </div>
      {value.length === 0 && (
        <p className="text-xs text-ink-muted">{t("workInputs.nothingTicked")}</p>
      )}
    </fieldset>
  );
}
