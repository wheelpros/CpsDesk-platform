import {
  APPROVAL_TEXT_MAX_LENGTH,
  type ApprovalRound,
  type ApprovalState,
  type AskApproval,
} from "@cpsdesk/contracts";
import { useMutation } from "@tanstack/react-query";
import { Send, Undo2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApproverField } from "@/features/clients/approver-field";
import type { PickedMember } from "@/features/clients/client-member-picker";
import { isolate } from "@/shared/lib/bidi";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { ApprovalRounds, shownRounds } from "./approval-rounds";

interface StaffApprovalProps {
  client: { id: string; name: string };
  /** The post or the phase, as far as approval goes. */
  subject: { approval: ApprovalState | null; rounds: ApprovalRound[]; waitingFor: string | null };
  canAsk: boolean;
  onAsk: (ask: AskApproval) => Promise<{ waitingFor: string | null }>;
  onWithdraw: () => Promise<unknown>;
  /** Reloads what shows the approval, after either change. */
  onChanged: () => Promise<unknown>;
}

/** Asking the client to approve, taking an ask back, and the history. Approving never publishes. */
export function StaffApproval(props: StaffApprovalProps) {
  const { client, subject, canAsk, onAsk, onWithdraw, onChanged } = props;
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const [approver, setApprover] = useState<PickedMember | null>(null);
  const ask = useMutation({
    mutationFn: () => onAsk({ note: note.trim() || null, memberId: approver?.id ?? null }),
    onSuccess: async (asked) => {
      toast.success(t("approvals.asked", { name: isolate(asked.waitingFor ?? client.name) }));
      setNote("");
      setApprover(null);
      await onChanged();
    },
    onError: (error) => toast.error(errorMessage(error, t, { 409: "approvals.alreadyAsked" })),
  });
  const withdraw = useMutation({
    mutationFn: onWithdraw,
    onSuccess: async () => {
      toast.warning(t("approvals.withdrawn"));
      await onChanged();
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });

  const waiting = subject.approval === "pending";
  return (
    <section aria-labelledby="staff-approval" className="grid gap-3">
      <h3 id="staff-approval" className="text-[13px] font-bold">
        {t("approvals.title")}
      </h3>
      {waiting && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-warn-soft px-3.5 py-3 text-[13px]">
          <span>
            {t("approvals.waiting", { name: isolate(subject.waitingFor ?? client.name) })}
          </span>
          {canAsk && (
            <Button
              size="sm"
              variant="secondary"
              disabled={withdraw.isPending}
              onClick={() => withdraw.mutate()}
            >
              <Undo2 aria-hidden />
              {t("approvals.withdraw")}
            </Button>
          )}
        </div>
      )}
      {!waiting && canAsk && (
        <div className="grid gap-3">
          <ApproverField clientId={client.id} picked={approver} onPick={setApprover} />
          <Textarea
            dir="auto"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={APPROVAL_TEXT_MAX_LENGTH}
            placeholder={t("approvals.notePlaceholder")}
            aria-label={t("approvals.note")}
            className="min-h-16"
          />
          <Button
            className="justify-self-start"
            disabled={ask.isPending}
            onClick={() => ask.mutate()}
          >
            <Send aria-hidden className="rtl:-scale-x-100" />
            {t("approvals.ask")}
          </Button>
        </div>
      )}
      {!waiting && !canAsk && shownRounds(subject.rounds).length === 0 && (
        <p className="text-[13px] text-ink-muted">{t("approvals.notAsked")}</p>
      )}
      <ApprovalRounds rounds={subject.rounds} />
    </section>
  );
}
