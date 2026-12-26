import {
  APPROVAL_TEXT_MAX_LENGTH,
  type AnswerApproval,
  type ApprovalRound,
} from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { Check, MessageSquareWarning } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";

interface ClientAnswerProps {
  canAnswer: boolean;
  /** Who else at the client was asked, when it isn't the viewer. */
  waitingFor: string | null;
  /** What was asked so far; the answer goes to the open one, as it stands on this page. */
  rounds: readonly ApprovalRound[];
  onAnswer: (answer: AnswerApproval) => Promise<unknown>;
  onChanged: () => Promise<unknown>;
}

/** The client's answer to an ask: approve, or say what to change. */
export function ClientAnswer(props: ClientAnswerProps) {
  const { canAnswer, waitingFor, rounds, onAnswer, onChanged } = props;
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const round = rounds.find(({ outcome }) => outcome === null);
  const [comment, setComment] = useState("");
  const [missing, setMissing] = useState(false);
  const answer = useMutation({
    mutationFn: ({ approved, round }: { approved: boolean; round: ApprovalRound }) => {
      const reviewed = { roundId: round.id, revision: round.revision };
      return onAnswer(
        approved
          ? { ...reviewed, answer: "approved", comment: comment.trim() || null }
          : { ...reviewed, answer: "changes_requested", comment: comment.trim() },
      );
    },
    onSuccess: async (_, { approved }) => {
      if (approved) toast.success(t("approvals.answer.approved"));
      else toast.warning(t("approvals.answer.changesSent"));
      setComment("");
      await onChanged();
    },
    onError: async (error) => {
      const isRevised = error instanceof ApiRequestError && error.code === "approval_revised";
      toast.error(
        isRevised
          ? t("approvals.answer.revised")
          : errorMessage(error, t, { 409: "approvals.answer.alreadyAnswered" }),
      );
      // Either way the page is out of date; the comment stays for the new version.
      if (error instanceof ApiRequestError && error.status === 409) await onChanged();
    },
  });

  const requestChanges = () => {
    if (!comment.trim()) {
      setMissing(true);
      return;
    }
    if (round) answer.mutate({ approved: false, round });
  };

  if (!canAnswer || !round) {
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
        {round.revisedAt && (
          <p className="text-[13px] font-bold">
            {t("approvals.answer.updated", { date: formatDate(round.revisedAt.slice(0, 10)) })}
          </p>
        )}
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
        <Button
          disabled={answer.isPending}
          onClick={() => answer.mutate({ approved: true, round })}
        >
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
