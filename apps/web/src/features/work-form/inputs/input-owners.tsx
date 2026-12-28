import { UserPen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import type { InputRow } from "./input-rows";

interface InputOwnersProps<Input extends string> {
  rows: readonly InputRow<Input>[];
  input: Input;
}

/** Beside a field's label: who was asked to fill it in. Nothing when nobody was. */
export function InputOwners<Input extends string>({ rows, input }: InputOwnersProps<Input>) {
  const { t, i18n } = useTranslation();
  const row = rows.find((each) => each.input === input);
  if (!row) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-ink">
      <UserPen aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">{t("workInputs.filledInBy")} </span>
      <span className="min-w-0 break-words">
        {formatList(row.names.map(isolate), i18n.language)}
      </span>
    </span>
  );
}
