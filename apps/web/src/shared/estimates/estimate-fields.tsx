import { useId, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { fieldsFromEstimate, formatEstimate } from "./estimate-duration";
import type { EstimateValue } from "./own-estimate";

const PRESETS = [15, 30, 60, 120, 240];

interface EstimateFieldsProps {
  value: EstimateValue;
  onChange: (value: EstimateValue) => void;
  error?: string;
  disabled: boolean;
  inputRef?: Ref<HTMLInputElement>;
}

/** How long someone's part will take, in hours and minutes, with a few common lengths to pick. */
export function EstimateFields(props: EstimateFieldsProps) {
  const { value, onChange, error, disabled, inputRef } = props;
  const { t, i18n } = useTranslation();
  const id = useId();
  return (
    <fieldset className="grid min-w-0 gap-3" aria-describedby={`${id}-hint`}>
      <legend className="text-sm font-semibold text-ink">{t("estimates.label")}</legend>
      <p id={`${id}-hint`} className="mt-1 text-xs text-ink-muted">
        {t("estimates.hint")}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {(["hours", "minutes"] as const).map((name) => (
          <label className="grid gap-1.5 text-[13px]" key={name}>
            {t(`estimates.${name}`)}
            <Input
              ref={name === "hours" ? inputRef : undefined}
              inputMode="numeric"
              value={value[name]}
              onChange={(event) => onChange({ ...value, [name]: event.target.value })}
              disabled={disabled}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
            />
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" id={`${id}-error`} className="text-[13px] text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((minutes) => (
          <Button
            type="button"
            variant="soft"
            size="sm"
            key={minutes}
            disabled={disabled}
            onClick={() => onChange(fieldsFromEstimate(minutes))}
          >
            {formatEstimate(minutes, i18n.language)}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}
