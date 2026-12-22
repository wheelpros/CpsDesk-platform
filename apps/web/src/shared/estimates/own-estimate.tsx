import type { AssignmentStatus, EstimatedPart } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { EstimateDialog } from "./estimate-dialog";
import { EstimateLine } from "./estimate-line";

interface OwnEstimateProps {
  part: EstimatedPart & { status: AssignmentStatus };
  save: (minutes: number) => Promise<unknown>;
  /** Reloads what shows the estimate. */
  refresh: () => Promise<unknown>;
}

/** The viewer's own estimate, which they may add or change only while their part is in progress. */
export function OwnEstimate({ part, save, refresh }: OwnEstimateProps) {
  const { t } = useTranslation();
  const trigger = useRef<HTMLButtonElement>(null);
  const [editing, setEditing] = useState(false);
  const change = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      setEditing(false);
      toast.success(t("estimates.saved"));
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  if (part.status !== "in_progress") return <EstimateLine {...part} />;
  const isNew = part.estimateMinutes === null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <EstimateLine {...part} />
      <button
        ref={trigger}
        type="button"
        className="min-h-6 text-xs font-bold text-brand hover:underline"
        aria-label={isNew ? undefined : t("estimates.changeTitle")}
        onClick={() => setEditing(true)}
      >
        {t(isNew ? "estimates.add" : "estimates.change")}
      </button>
      {editing && (
        <EstimateDialog
          title={t(isNew ? "estimates.add" : "estimates.changeTitle")}
          action={t("estimates.save")}
          current={part.estimateMinutes}
          restoreFocus={() => trigger.current?.focus({ preventScroll: true })}
          pending={change.isPending}
          close={() => setEditing(false)}
          submit={(minutes) => change.mutate(minutes)}
        />
      )}
    </div>
  );
}
