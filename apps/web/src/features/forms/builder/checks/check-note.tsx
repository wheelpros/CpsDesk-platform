import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import type { Check } from "./checks";

export function useCheckText() {
  const { t } = useTranslation();
  return ({ message, values }: Check) =>
    t(`forms.check.${message}`, values?.option ? { option: isolate(values.option) } : {});
}

/** What a field still needs, under it. */
export function CheckNote({ check, id }: { check: Check | null; id?: string }) {
  const textOf = useCheckText();
  if (!check) return null;
  return (
    <span id={id} className="mt-1.5 block text-[13px] text-danger">
      {textOf(check)}
    </span>
  );
}
