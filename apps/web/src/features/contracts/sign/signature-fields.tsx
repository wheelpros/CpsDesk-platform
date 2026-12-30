import { CONTRACT_SIGNER_NAME_MAX_LENGTH } from "@cpsdesk/contracts";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Checkbox } from "@/shared/ui/checkbox";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { LiveSignature } from "./live-signature";
import type { SignatureForm } from "./use-signature-form";

interface SignatureFieldsProps {
  form: SignatureForm;
  /** The company the person signs for. */
  party: string;
}

/** The typed name, seen as a signature while it is typed, and the agreement to the terms. */
export function SignatureFields({ form, party }: SignatureFieldsProps) {
  const { t } = useTranslation();
  const agreeId = useId();
  const { values, change, isMissing } = form;
  const line = (key: "fullName" | "jobTitle") => (
    <FormField
      label={t(`contracts.sign.${key}`)}
      error={isMissing(key) ? t("contracts.form.writeThis") : undefined}
    >
      {({ id, describedBy, isInvalid }) => (
        <Input
          id={id}
          dir="auto"
          className="h-11"
          autoComplete="off"
          maxLength={CONTRACT_SIGNER_NAME_MAX_LENGTH}
          aria-required
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          value={values[key]}
          onChange={(event) => change({ [key]: event.target.value })}
        />
      )}
    </FormField>
  );
  return (
    <>
      <div className="grid gap-4 tablet:grid-cols-2">
        {line("fullName")}
        {line("jobTitle")}
      </div>
      <LiveSignature name={values.fullName} party={party} />
      <div className="grid gap-1.5">
        <div className="flex items-start gap-2.5">
          <Checkbox
            id={agreeId}
            className="mt-0.5"
            checked={values.agreed}
            onCheckedChange={(checked) => change({ agreed: checked === true })}
            aria-required
            aria-invalid={isMissing("agreed") || undefined}
            aria-describedby={isMissing("agreed") ? `${agreeId}-problem` : undefined}
          />
          <label htmlFor={agreeId} className="cursor-pointer text-sm">
            {t("contracts.sign.agree")}
          </label>
        </div>
        {isMissing("agreed") && (
          <p id={`${agreeId}-problem`} role="alert" className="text-[13px] text-danger">
            {t("contracts.sign.agreeFirst")}
          </p>
        )}
      </div>
    </>
  );
}
