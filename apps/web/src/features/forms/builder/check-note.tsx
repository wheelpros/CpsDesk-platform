import { TriangleAlert } from "lucide-react";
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
    <span
      id={id}
      className="note-in mt-1.5 flex items-center gap-1.5 text-[13px] font-bold text-danger"
    >
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      {textOf(check)}
    </span>
  );
}
