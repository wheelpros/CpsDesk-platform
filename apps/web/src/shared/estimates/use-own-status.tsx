import { needsEstimate, type AssignmentStatus, type EstimatedPart } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { EstimateDialog } from "./estimate-dialog";

interface OwnStatusOptions {
  part: EstimatedPart & { status: AssignmentStatus };
  save: (status: AssignmentStatus, estimateMinutes?: number) => Promise<unknown>;
  /** Reloads what shows the status. */
  refresh: () => Promise<unknown>;
  savedMessage: string;
}

/**
 * The viewer's own progress, saved the moment it changes. When their estimate
 * is wanted first, the dialog asks for it and both are saved together.
 */
export function useOwnStatus({ part, save, refresh, savedMessage }: OwnStatusOptions) {
  const { t } = useTranslation();
  const trigger = useRef<HTMLButtonElement>(null);
  /** The status that waits for an estimate, while the dialog asks for it. */
  const [awaiting, setAwaiting] = useState<AssignmentStatus | null>(null);
  const change = useMutation({
    mutationFn: ({ next, estimate }: { next: AssignmentStatus; estimate?: number }) =>
      save(next, estimate),
    onSuccess: async () => {
      setAwaiting(null);
      toast.success(savedMessage);
      await refresh();
    },
    onError: (error, { next, estimate }) => {
      // Asked for since this page loaded.
      const wantsEstimate = error instanceof ApiRequestError && error.status === 422;
      if (wantsEstimate && estimate === undefined) setAwaiting(next);
      else toast.error(errorMessage(error, t));
    },
  });
  const title = t(awaiting === "done" ? "estimates.finish" : "estimates.start");
  return {
    trigger,
    pending: change.isPending,
    status: change.isPending && change.variables ? change.variables.next : part.status,
    setStatus: (next: AssignmentStatus) =>
      needsEstimate(part, next) ? setAwaiting(next) : change.mutate({ next }),
    dialog: awaiting && (
      <EstimateDialog
        title={title}
        action={title}
        restoreFocus={() => trigger.current?.focus({ preventScroll: true })}
        pending={change.isPending}
        close={() => setAwaiting(null)}
        submit={(estimate) => change.mutate({ next: awaiting, estimate })}
      />
    ),
  };
}
