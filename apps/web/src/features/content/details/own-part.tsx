import {
  canSetContentStatus,
  needsContentEstimate,
  CONTENT_WORK_STATUSES,
  CONTENT_WORK_NOTE_MAX_LENGTH,
  type ContentWorkStatus,
} from "@cpsdesk/contracts";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { ApiRequestError } from "@/shared/lib/api";
import { EstimateDialog } from "./estimate-dialog";
import { Badge } from "@/shared/ui/badge";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { contentApi } from "../content-api";
import { CONTENT } from "../content-queries";
import { WorkStatusSelect } from "./work-status-select";

const VARIANT = { todo: "neutral", in_progress: "warn", done: "success" } as const;

/** Someone's progress on a post, set by the assignee. */
export function WorkStatusPill({ status }: { status: ContentWorkStatus }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} size="sm">
      {t(`content.work.${status}`)}
    </Badge>
  );
}

function useRefresh(alsoRefresh?: QueryKey) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: CONTENT }),
      alsoRefresh && queryClient.invalidateQueries({ queryKey: alsoRefresh }),
    ]);
}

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
  const refresh = useRefresh(alsoRefresh);
  const part = {
    status,
    requireEstimate: requireEstimate ?? false,
    estimateMinutes: minutes ?? null,
  };
  const statusTrigger = useRef<HTMLButtonElement>(null);
  const [prompt, setPrompt] = useState(false);
  const save = useMutation({
    mutationFn: ({ next, estimate }: { next: ContentWorkStatus; estimate?: number }) =>
      contentApi.setMyStatus(postId, next, estimate),
    onSuccess: async () => {
      setPrompt(false);
      toast.success(t("content.work.saved"));
      await refresh();
    },
    onError: (error) => {
      if (
        error instanceof ApiRequestError &&
        error.status === 422 &&
        save.variables?.next === "in_progress" &&
        save.variables.estimate === undefined
      ) {
        setPrompt(true);
        return;
      }
      toast.error(errorMessage(error, t));
    },
  });
  return (
    <>
      <WorkStatusSelect
        value={save.isPending && save.variables ? save.variables.next : status}
        onChange={(next) =>
          next === "in_progress" && needsContentEstimate(part)
            ? setPrompt(true)
            : save.mutate({ next })
        }
        options={CONTENT_WORK_STATUSES.filter((next) => canSetContentStatus(part, next))}
        triggerRef={statusTrigger}
        label={t("content.work.mine")}
        wide={wide}
        disabled={save.isPending}
      />
      {prompt && (
        <EstimateDialog
          restoreFocus={() => statusTrigger.current?.focus({ preventScroll: true })}
          pending={save.isPending}
          close={() => setPrompt(false)}
          submit={(estimate) => save.mutate({ next: "in_progress", estimate })}
        />
      )}
    </>
  );
}

/** The viewer's note on what they do. Saves on its own when they leave the box. */
export function OwnNote({ postId, note }: { postId: string; note: string | null }) {
  const { t } = useTranslation();
  const refresh = useRefresh();
  const [draft, setDraft] = useState(note ?? "");
  const save = useMutation({
    mutationFn: (workNote: string) => contentApi.setMyNote(postId, workNote),
    onSuccess: async () => {
      toast.success(t("content.work.noteSaved"));
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  return (
    <Textarea
      dir="auto"
      rows={2}
      className="min-h-16"
      maxLength={CONTENT_WORK_NOTE_MAX_LENGTH}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (draft.trim() !== (note ?? "")) save.mutate(draft);
      }}
      disabled={save.isPending}
      aria-label={t("content.work.myNote")}
      placeholder={t("content.work.notePlaceholder")}
    />
  );
}
