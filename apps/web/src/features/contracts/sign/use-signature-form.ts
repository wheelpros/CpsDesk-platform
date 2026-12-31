import { useState } from "react";
import type { Signature } from "./use-sign-contract";

type Values = Signature & { agreed: boolean };

/** Nothing is filled in beforehand: typing the name is the act of signing. */
export function useSignatureForm(onSign: (signature: Signature) => void) {
  const [values, setValues] = useState<Values>({ fullName: "", jobTitle: "", agreed: false });
  const [isChecked, setChecked] = useState(false);
  const isEmpty = (key: keyof Values) => {
    const value = values[key];
    return typeof value === "string" ? !value.trim() : !value;
  };
  return {
    values,
    change: (change: Partial<Values>) => setValues((current) => ({ ...current, ...change })),
    isMissing: (key: keyof Values) => isChecked && isEmpty(key),
    changed: Boolean(values.fullName || values.jobTitle || values.agreed),
    submit: () => {
      setChecked(true);
      if (isEmpty("fullName") || isEmpty("jobTitle") || isEmpty("agreed")) return;
      onSign({ fullName: values.fullName.trim(), jobTitle: values.jobTitle.trim() });
    },
  };
}
export type SignatureForm = ReturnType<typeof useSignatureForm>;
