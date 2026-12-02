import {
  CONTENT_WORK_NOTE_MAX_LENGTH,
  CONTENT_WORK_STATUSES,
  type ContentWorkStatus,
} from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { Badge } from "@/shared/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { contentApi } from "../content-api";
import { CONTENT } from "../content-queries";

const VARIANT = { todo: "neutral", in_progress: "warn", done: "success" } as const;

/** Someone's progress on a post: shown, never set by anyone but them. */
export function WorkStatusPill({ status }: { status: ContentWorkStatus }) {
  const { t } = useTranslation();
  return (
    <Badge variant={VARIANT[status]} size="sm">
      {t(`content.work.${status}`)}
    </Badge>
  );
}

function useRefresh() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CONTENT });
}

/** The viewer's own progress. Saves the moment it changes. */
export function OwnStatusSelect({ postId, status }: { postId: string; status: ContentWorkStatus }) {
  const { t } = useTranslation();
  const refresh = useRefresh();
  const save = useMutation({
    mutationFn: (next: ContentWorkStatus) => contentApi.setMyStatus(postId, next),
    onSuccess: async () => {
      toast.success(t("content.work.saved"));
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });
  return (
    <Select
      value={save.isPending && save.variables ? save.variables : status}
      onValueChange={(next) => save.mutate(next as ContentWorkStatus)}
      disabled={save.isPending}
    >
      <SelectTrigger className="h-8 w-36 text-[13px]" aria-label={t("content.work.mine")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CONTENT_WORK_STATUSES.map((value) => (
          <SelectItem key={value} value={value}>
            {t(`content.work.${value}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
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
