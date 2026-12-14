import { CONTENT_WORK_NOTE_MAX_LENGTH, type ContentWorkStatus } from "@cpsdesk/contracts";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";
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
      if (error instanceof ApiRequestError && error.status === 422) {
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
          next === "in_progress" && requireEstimate ? setPrompt(true) : save.mutate({ next })
        }
        label={t("content.work.mine")}
        wide={wide}
        disabled={save.isPending}
      />
      <Dialog open={prompt} onOpenChange={setPrompt}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>{t("content.form.minutes")}</DialogTitle>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              save.mutate({
                next: "in_progress",
                estimate: Number(new FormData(event.currentTarget).get("minutes")),
              });
            }}
          >
            <Input
              name="minutes"
              aria-label={t("content.form.minutes")}
              defaultValue={minutes ?? ""}
              type="number"
              required
              min={1}
              max={2147483647}
              step={1}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setPrompt(false)}>
                {t("content.form.cancelStart")}
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {t("content.form.start")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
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
