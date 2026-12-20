import {
  canSetContentStatus,
  needsContentEstimate,
  CONTENT_WORK_STATUSES,
  type ContentWorkStatus,
} from "@cpsdesk/contracts";
import { useMutation, type QueryKey } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { contentApi } from "../../content-api";
import { EstimateDialog } from "./estimate-dialog";
import { useRefreshContent } from "./use-refresh-content";
import { WorkStatusSelect } from "./work-status-select";

interface OwnStatusSelectProps {
  postId: string;
  status: ContentWorkStatus;
  requireEstimate?: boolean;
  minutes?: number | null;
  wide?: boolean;
  /** Other lists showing this status, such as the dashboard's, to refresh after a save. */
  alsoRefresh?: QueryKey;
}

/** The viewer's own progress. Saves the moment it changes. */
export function OwnStatusSelect({
  postId,
  status,
  wide,
  alsoRefresh,
  requireEstimate,
  minutes,
}: OwnStatusSelectProps) {
  const { t } = useTranslation();
  const refresh = useRefreshContent(alsoRefresh);
  const part = {
    status,
    requireEstimate: requireEstimate ?? false,
    estimateMinutes: minutes ?? null,
  };
  const statusTrigger = useRef<HTMLButtonElement>(null);
  /** The status that waits for an estimate, while the dialog asks for it. */
  const [awaiting, setAwaiting] = useState<ContentWorkStatus | null>(null);
  const save = useMutation({
    mutationFn: ({ next, estimate }: { next: ContentWorkStatus; estimate?: number }) =>
      contentApi.setMyStatus(postId, next, estimate),
    onSuccess: async () => {
      setAwaiting(null);
      toast.success(t("content.work.saved"));
      await refresh();
    },
    onError: (error) => {
      if (
        error instanceof ApiRequestError &&
        error.status === 422 &&
        save.variables &&
        save.variables.estimate === undefined
      ) {
        setAwaiting(save.variables.next);
        return;
      }
      toast.error(errorMessage(error, t));
    },
  });
  const askTitle = t(awaiting === "done" ? "content.form.finish" : "content.form.start");
  return (
    <>
      <WorkStatusSelect
        value={save.isPending && save.variables ? save.variables.next : status}
        onChange={(next) =>
          needsContentEstimate(part, next) ? setAwaiting(next) : save.mutate({ next })
        }
        options={CONTENT_WORK_STATUSES.filter((next) => canSetContentStatus(part, next))}
        triggerRef={statusTrigger}
        label={t("content.work.mine")}
        wide={wide}
        disabled={save.isPending}
      />
      {awaiting && (
        <EstimateDialog
          title={askTitle}
          action={askTitle}
          restoreFocus={() => statusTrigger.current?.focus({ preventScroll: true })}
          pending={save.isPending}
          close={() => setAwaiting(null)}
          submit={(estimate) => save.mutate({ next: awaiting, estimate })}
        />
      )}
    </>
  );
}
