import { APPROVAL_TEXT_MAX_LENGTH, type AnswerApproval } from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { Check, MessageSquareWarning } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";

interface ClientAnswerProps {
  canAnswer: boolean;
  /** Who else at the client was asked, when it isn't the viewer. */
  waitingFor: string | null;
  onAnswer: (answer: AnswerApproval) => Promise<unknown>;
  onChanged: () => Promise<unknown>;
}

/** The client's answer to an ask: approve, or say what to change. */
export function ClientAnswer({ canAnswer, waitingFor, onAnswer, onChanged }: ClientAnswerProps) {
  const { t } = useTranslation();
  const [comment, setComment] = useState("");
  const [missing, setMissing] = useState(false);
  const answer = useMutation({
    mutationFn: (approved: boolean) =>
      onAnswer(
        approved
          ? { answer: "approved", comment: comment.trim() || null }
          : { answer: "changes_requested", comment: comment.trim() },
      ),
    onSuccess: async (_, approved) => {
      if (approved) toast.success(t("approvals.answer.approved"));
      else toast.warning(t("approvals.answer.changesSent"));
      setComment("");
      await onChanged();
    },
    onError: (error) =>
      toast.error(errorMessage(error, t, { 409: "approvals.answer.alreadyAnswered" })),
  });

  const requestChanges = () => {
    if (!comment.trim()) {
      setMissing(true);
      return;
    }
    answer.mutate(false);
  };

  if (!canAnswer) {
    if (!waitingFor) return null;
    return (
      <p className="rounded-control bg-warn-soft px-3.5 py-3 text-[13px]">
        {t("approvals.waiting", { name: isolate(waitingFor) })}
      </p>
    );
  }
  return (
    <section
      aria-labelledby="client-answer"
      className="grid gap-3 rounded-control border border-line bg-warn-soft p-3.5"
    >
      <div className="grid gap-1">
        <h3 id="client-answer" className="text-[14px] font-bold">
          {t("approvals.answer.title")}
        </h3>
        <p className="text-[13px] text-ink-muted">{t("approvals.answer.hint")}</p>
      </div>
      <Textarea
        dir="auto"
        value={comment}
        onChange={(event) => {
          setComment(event.target.value);
          setMissing(false);
        }}
        maxLength={APPROVAL_TEXT_MAX_LENGTH}
        placeholder={t("approvals.answer.commentPlaceholder")}
        aria-label={t("approvals.answer.comment")}
        aria-invalid={missing || undefined}
        aria-describedby={missing ? "client-answer-missing" : undefined}
        className="min-h-20 bg-surface"
      />
      {missing && (
        <p id="client-answer-missing" role="alert" className="text-[13px] text-danger">
          {t("approvals.answer.commentRequired")}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button disabled={answer.isPending} onClick={() => answer.mutate(true)}>
          <Check aria-hidden />
          {t("approvals.answer.approve")}
        </Button>
        <Button variant="secondary" disabled={answer.isPending} onClick={requestChanges}>
          <MessageSquareWarning aria-hidden />
          {t("approvals.answer.requestChanges")}
        </Button>
      </div>
    </section>
  );
}
