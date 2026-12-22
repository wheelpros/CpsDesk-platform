import { zodResolver } from "@hookform/resolvers/zod";
import { TRUSTED_DEVICE_DAYS } from "@cpsdesk/contracts";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { FormAlert } from "@/shared/ui/form-alert";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { codeForm, type CodeForm, type CodeKind } from "./code-schema";

interface CodeEntryProps {
  kind?: CodeKind;
  /** Offers to skip the code on this browser from now on. */
  offersTrust?: boolean;
  submitLabel: string;
  isPending: boolean;
  error: Error | null;
  onSubmit: (values: CodeForm) => void;
}

/** One field for a code, wherever one is asked for. Mount it again to switch kinds. */
export function CodeEntry({
  kind = "digits",
  offersTrust = false,
  submitLabel,
  isPending,
  error,
  onSubmit,
}: CodeEntryProps) {
  const { t } = useTranslation();
  const trustId = useId();
  const form = useForm<CodeForm>({
    resolver: zodResolver(codeForm(kind)),
    // Only on submit: leaving a half-typed code to look at the phone is no mistake.
    mode: "onSubmit",
    reValidateMode: "onSubmit",
    defaultValues: { code: "", trustDevice: false },
  });
  const problem = form.formState.errors.code;
  const isDigits = kind === "digits";

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit((values) => !isPending && onSubmit(values))}
    >
      <FormField
        label={t(isDigits ? "twoStep.code" : "twoStep.recoveryCode")}
        hint={isDigits ? undefined : t("twoStep.recoveryHint")}
        error={problem && t(problem.message!)}
      >
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            size="lg"
            dir="ltr"
            autoComplete={isDigits ? "one-time-code" : "off"}
            inputMode={isDigits ? "numeric" : "text"}
            autoCapitalize="characters"
            spellCheck={false}
            required
            className="font-bold tracking-widest tabular-nums"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("code", { onChange: () => form.clearErrors("code") })}
          />
        )}
      </FormField>
      {offersTrust && (
        <div className="flex items-start gap-2.5">
          <Controller
            control={form.control}
            name="trustDevice"
            render={({ field }) => (
              <Checkbox
                id={trustId}
                className="mt-0.5"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                aria-describedby={`${trustId}-hint`}
              />
            )}
          />
          <div>
            <label htmlFor={trustId} className="cursor-pointer text-sm font-semibold">
              {t("twoStep.trust", { days: TRUSTED_DEVICE_DAYS })}
            </label>
            <p id={`${trustId}-hint`} className="text-xs text-ink-muted">
              {t("twoStep.trustHint")}
            </p>
          </div>
        </div>
      )}
      {error && (
        <FormAlert>
          {errorMessage(error, t, {
            400: "twoStep.wrongCode",
            410: "twoStep.ranOut",
            429: "twoStep.tooManyCodes",
          })}
        </FormAlert>
      )}
      <Button type="submit" size="lg" className="w-full" aria-busy={isPending}>
        {isPending ? t("twoStep.checking") : submitLabel}
      </Button>
    </form>
  );
}
