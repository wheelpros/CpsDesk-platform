import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { estimateFromFields, fieldsFromEstimate, formatEstimate } from "./estimate-duration";

const PRESETS = [15, 30, 60, 120, 240];

interface EstimateDialogProps {
  title: string;
  /** What the save button does, such as "Start work". */
  action: string;
  /** The estimate being changed, if there is one. */
  current?: number | null;
  pending: boolean;
  close: () => void;
  restoreFocus: () => void;
  submit: (minutes: number) => void;
}

/** Asks for a duration in hours and minutes. */
export function EstimateDialog({
  title,
  action,
  current = null,
  pending,
  close,
  restoreFocus,
  submit,
}: EstimateDialogProps) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [hours, setHours] = useState(() => fieldsFromEstimate(current).hours);
  const [minutes, setMinutes] = useState(() => fieldsFromEstimate(current).minutes);
  const [submitted, setSubmitted] = useState(false);
  const total = estimateFromFields(hours, minutes);
  const invalid = submitted && total === null;
  const applyPreset = (value: number) => {
    const preset = fieldsFromEstimate(value);
    setHours(preset.hours);
    setMinutes(preset.minutes);
  };
  const fields = [
    { name: "hours", value: hours, change: setHours },
    { name: "minuteField", value: minutes, change: setMinutes },
  ] as const;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <DialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
        onEscapeKeyDown={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{t("content.form.estimateHint")}</DialogDescription>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(true);
            if (total !== null && !pending) submit(total);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            {fields.map(({ name, value, change }) => (
              <label className="grid gap-1.5 text-sm font-medium" key={name}>
                {t(`content.form.${name}`)}
                <Input
                  inputMode="numeric"
                  value={value}
                  onChange={(event) => change(event.target.value)}
                  disabled={pending}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? id : undefined}
                />
              </label>
            ))}
          </div>
          {invalid && (
            <p role="alert" id={id} className="text-sm text-danger">
              {t("content.form.estimateInvalid")}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((value) => (
              <Button
                type="button"
                variant="soft"
                size="sm"
                key={value}
                disabled={pending}
                onClick={() => applyPreset(value)}
              >
                {formatEstimate(value, i18n.language)}
              </Button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            <output className="font-semibold tabular-nums">
              {total === null ? null : formatEstimate(total, i18n.language)}
            </output>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={close} disabled={pending}>
                {t("content.form.cancelStart")}
              </Button>
              <Button type="submit" disabled={pending}>
                {action}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
