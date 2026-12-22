import { CONTENT_APPROVAL_TEXT_MAX_LENGTH, type ClientPost } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, MessageSquareWarning } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { contentApi } from "../content-api";
import { CONTENT } from "../content-queries";

/** The client's answer to an ask: approve, or say what to change. */
export function ClientAnswer({ post }: { post: ClientPost }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState("");
  const [missing, setMissing] = useState(false);
  const answer = useMutation({
    mutationFn: (approved: boolean) =>
      contentApi.answer(
        post.id,
        approved
          ? { answer: "approved", comment: comment.trim() || null }
          : { answer: "changes_requested", comment: comment.trim() },
      ),
    onSuccess: async (_, approved) => {
      if (approved) toast.success(t("content.answer.approved"));
      else toast.warning(t("content.answer.changesSent"));
      setComment("");
      await queryClient.invalidateQueries({ queryKey: CONTENT });
    },
    onError: (error) =>
      toast.error(errorMessage(error, t, { 409: "content.answer.alreadyAnswered" })),
  });

  const requestChanges = () => {
    if (!comment.trim()) {
      setMissing(true);
      return;
    }
    answer.mutate(false);
  };

  if (!post.can.answer) {
    if (!post.waitingFor) return null;
    return (
      <p className="rounded-control bg-warn-soft px-3.5 py-3 text-[13px]">
        {t("content.approval.waiting", { name: isolate(post.waitingFor) })}
      </p>
    );
  }
  return (
    <section
      aria-labelledby="post-answer"
      className="grid gap-3 rounded-control border border-line bg-warn-soft p-3.5"
    >
      <div className="grid gap-1">
        <h3 id="post-answer" className="text-[14px] font-bold">
          {t("content.answer.title")}
        </h3>
        <p className="text-[13px] text-ink-muted">{t("content.answer.hint")}</p>
      </div>
      <Textarea
        dir="auto"
        value={comment}
        onChange={(event) => {
          setComment(event.target.value);
          setMissing(false);
        }}
        maxLength={CONTENT_APPROVAL_TEXT_MAX_LENGTH}
        placeholder={t("content.answer.commentPlaceholder")}
        aria-label={t("content.answer.comment")}
        aria-invalid={missing || undefined}
        aria-describedby={missing ? "post-answer-missing" : undefined}
        className="min-h-20 bg-surface"
      />
      {missing && (
        <p id="post-answer-missing" role="alert" className="text-[13px] text-danger">
          {t("content.answer.commentRequired")}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button disabled={answer.isPending} onClick={() => answer.mutate(true)}>
          <Check aria-hidden />
          {t("content.answer.approve")}
        </Button>
        <Button variant="secondary" disabled={answer.isPending} onClick={requestChanges}>
          <MessageSquareWarning aria-hidden />
          {t("content.answer.requestChanges")}
        </Button>
      </div>
    </section>
  );
}
