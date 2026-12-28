import { Check, CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import { Badge } from "@/shared/ui/badge";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import type { InputRow } from "./input-rows";

interface InputsProgressProps {
  id: string;
  rows: readonly InputRow[];
}

/** What the team was asked for, and whether each of it is there yet. Nothing when nobody was asked. */
export function InputsProgress({ id, rows }: InputsProgressProps) {
  const { t, i18n } = useTranslation();
  if (rows.length === 0) return null;
  const added = rows.filter((row) => row.isAdded).length;
  return (
    <FormCard
      id={id}
      title={t("workInputs.progress")}
      aside={
        <span className="text-xs font-bold text-ink-muted tabular-nums">
          {t("workInputs.addedCount", { count: added, total: rows.length })}
        </span>
      }
    >
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li
            key={row.input}
            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <span className="grid min-w-0">
              <span className="text-[13px] font-bold">{row.label}</span>
              <span className="text-xs break-words text-ink-muted">
                {formatList(row.names.map(isolate), i18n.language)}
              </span>
            </span>
            <AddedBadge isAdded={row.isAdded} />
          </li>
        ))}
      </ul>
    </FormCard>
  );
}

function AddedBadge({ isAdded }: { isAdded: boolean }) {
  const { t } = useTranslation();
  const Icon = isAdded ? Check : CircleAlert;
  return (
    <Badge variant={isAdded ? "success" : "warn"} size="sm">
      <Icon aria-hidden />
      {t(isAdded ? "workInputs.added" : "workInputs.notAdded")}
    </Badge>
  );
}
