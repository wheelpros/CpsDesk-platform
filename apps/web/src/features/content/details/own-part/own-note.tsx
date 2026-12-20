import { CONTENT_WORK_NOTE_MAX_LENGTH } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib/error-message";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { contentApi } from "../../content-api";
import { useRefreshContent } from "./use-refresh-content";

/** The viewer's note on what they do. Saves on its own when they leave the box. */
export function OwnNote({ postId, note }: { postId: string; note: string | null }) {
  const { t } = useTranslation();
  const refresh = useRefreshContent();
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
