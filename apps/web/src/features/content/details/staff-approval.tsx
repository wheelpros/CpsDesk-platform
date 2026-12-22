import { CONTENT_APPROVAL_TEXT_MAX_LENGTH, type StaffPost } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { contentApi } from "../content-api";
import { CONTENT } from "../content-queries";
import { ApprovalRounds, shownRounds } from "./approval-rounds";

/**
 * Asking the client to approve, or taking an ask back. Only for a post with a
 * client; approving never publishes it.
 */
export function StaffApproval({ post }: { post: StaffPost }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [approver, setApprover] = useState<PickedMember | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: CONTENT });
  const ask = useMutation({
    mutationFn: () =>
      contentApi.askApproval(post.id, {
        note: note.trim() || null,
        memberId: approver?.id ?? null,
      }),
    onSuccess: async (asked) => {
      const name = asked.waitingFor ?? post.client?.name ?? "";
      toast.success(t("content.approval.asked", { name: isolate(name) }));
      setNote("");
      setApprover(null);
      await refresh();
    },
    onError: (error) =>
      toast.error(errorMessage(error, t, { 409: "content.approval.alreadyAsked" })),
  });
  const withdraw = useMutation({
    mutationFn: () => contentApi.withdrawApproval(post.id),
    onSuccess: async () => {
      toast.warning(t("content.approval.withdrawn"));
      await refresh();
    },
    onError: (error) => toast.error(errorMessage(error, t)),
  });

  if (!post.client) return null;
  const waiting = post.approval === "pending";
  return (
    <section aria-labelledby="post-approval" className="grid gap-3">
      <h3 id="post-approval" className="text-[13px] font-bold">
        {t("content.approval.title")}
      </h3>
      {waiting && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-warn-soft px-3.5 py-3 text-[13px]">
          <span>
            {t("content.approval.waiting", { name: isolate(post.waitingFor ?? post.client.name) })}
          </span>
          {post.can.askApproval && (
            <Button
              size="sm"
              variant="secondary"
              disabled={withdraw.isPending}
              onClick={() => withdraw.mutate()}
            >
              <Undo2 aria-hidden />
              {t("content.approval.withdraw")}
            </Button>
          )}
        </div>
      )}
      {!waiting && post.can.askApproval && (
        <div className="grid gap-3">
          <ApproverField clientId={post.client.id} picked={approver} onPick={setApprover} />
          <Textarea
            dir="auto"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={CONTENT_APPROVAL_TEXT_MAX_LENGTH}
            placeholder={t("content.approval.notePlaceholder")}
            aria-label={t("content.approval.note")}
            className="min-h-16"
          />
          <Button
            className="justify-self-start"
            disabled={ask.isPending}
            onClick={() => ask.mutate()}
          >
            <Send aria-hidden className="rtl:-scale-x-100" />
            {t("content.approval.ask")}
          </Button>
        </div>
      )}
      {!waiting && !post.can.askApproval && shownRounds(post.rounds).length === 0 && (
        <p className="text-[13px] text-ink-muted">{t("content.approval.notAsked")}</p>
      )}
      <ApprovalRounds rounds={post.rounds} />
    </section>
  );
}
