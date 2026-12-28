import { Check, CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import type { InputRow } from "./input-rows";
import { InputsProgress } from "./inputs-progress";

interface PublishReadinessProps {
  rows: readonly InputRow[];
  /** It isn't out yet, and the viewer is the one to publish it. */
  canPublish: boolean;
}

/** Before publishing: whether everything the team was asked for is there. It never stops anyone. */
export function PublishReadiness({ rows, canPublish }: PublishReadinessProps) {
  const { t } = useTranslation();
  if (rows.length === 0) return null;
  const isComplete = rows.every((row) => row.isAdded);
  const Icon = isComplete ? Check : CircleAlert;
  return (
    <>
      {canPublish && (
        <p
          className={cn(
            "flex items-center gap-2.5 rounded-control px-3.5 py-3 text-[13px]",
            isComplete ? "bg-success-soft" : "bg-warn-soft",
          )}
        >
          <Icon
            aria-hidden
            className={cn("size-4 shrink-0", isComplete ? "text-success" : "text-warn")}
          />
          {t(isComplete ? "workInputs.allAdded" : "workInputs.stillMissing")}
        </p>
      )}
      <InputsProgress id="publish-inputs" rows={rows} />
    </>
  );
}
