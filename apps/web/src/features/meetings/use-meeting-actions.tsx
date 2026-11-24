import type { Meeting, MeetingAction } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Label } from "@/shared/ui/label";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { meetingError } from "./meeting-errors";
import { clientMeetingsApi, staffMeetingsApi, type MeetingSide } from "./meetings-api";
import { MEETINGS } from "./meetings-queries";

type Answerable = Exclude<MeetingAction, "edit">;

const COPY: Record<Answerable, { title: string; body: string; confirm: string; field: string }> = {
  confirm: {
    title: "meetings.answer.confirmTitle",
    body: "meetings.answer.confirmBody",
    confirm: "meetings.actions.confirm",
    field: "meetings.answer.message",
  },
  decline: {
    title: "meetings.answer.declineTitle",
    body: "meetings.answer.declineBody",
    confirm: "meetings.actions.decline",
    field: "meetings.answer.message",
  },
  cancel: {
    title: "meetings.cancel.title",
    body: "meetings.cancel.body",
    confirm: "meetings.actions.cancel",
    field: "meetings.cancel.reason",
  },
  withdraw: {
    title: "meetings.cancel.withdrawTitle",
    body: "meetings.cancel.withdrawBody",
    confirm: "meetings.actions.withdraw",
    field: "meetings.cancel.reason",
  },
};

const TOAST: Record<Answerable, string> = {
  confirm: "meetings.toast.confirmed",
  decline: "meetings.toast.declined",
  cancel: "meetings.toast.cancelled",
  withdraw: "meetings.toast.withdrawn",
};

function write(side: MeetingSide, action: Answerable, meeting: Meeting, text: string) {
  const note = text.trim() || null;
  const { version } = meeting;
  if (action === "confirm" || action === "decline") {
    const api = side === "staff" ? staffMeetingsApi : clientMeetingsApi;
    return api.answer(meeting.id, { answer: action, message: note, version });
  }
  if (action === "withdraw")
    return clientMeetingsApi.withdraw(meeting.id, { reason: note, version });
  const api = side === "staff" ? staffMeetingsApi : clientMeetingsApi;
  return api.cancel(meeting.id, { reason: note, version });
}

/**
 * Every action on a meeting, from a row's menu or the details dialog. The
 * answers and cancellations go through one confirmation with an optional
 * note; editing is the caller's, since staff and clients edit differently.
 */
export function useMeetingActions(side: MeetingSide, onEdit: (meeting: Meeting) => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<{ action: Answerable; meeting: Meeting } | null>(null);
  const [text, setText] = useState("");
  const fieldId = useId();
  const mutation = useMutation({
    mutationFn: ({ action, meeting }: { action: Answerable; meeting: Meeting }) =>
      write(side, action, meeting, text),
    onSuccess: (_, { action, meeting }) => {
      const message = t(TOAST[action], { topic: isolate(meeting.topic) });
      if (action === "confirm") toast.success(message);
      else toast.warning(message);
      setPending(null);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
    },
  });

  function act(action: MeetingAction, meeting: Meeting) {
    if (action === "edit") return onEdit(meeting);
    mutation.reset();
    setText("");
    setPending({ action, meeting });
  }

  const copy = pending && COPY[pending.action];
  const dialogs: ReactNode = pending && copy && (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && setPending(null)}
      title={t(copy.title, { topic: isolate(pending.meeting.topic) })}
      description={t(copy.body)}
      confirmLabel={t(copy.confirm)}
      cancelLabel={t("meetings.cancel.keep")}
      variant={pending.action === "confirm" ? "success" : "danger"}
      pending={mutation.isPending}
      onConfirm={() => mutation.mutate(pending)}
    >
      <div className="grid gap-2">
        <Label htmlFor={fieldId}>{t(copy.field)}</Label>
        <Textarea
          id={fieldId}
          dir="auto"
          rows={3}
          maxLength={pending.action === "cancel" || pending.action === "withdraw" ? 500 : 1000}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      {mutation.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {meetingError(mutation.error, t)}
        </p>
      )}
    </ConfirmDialog>
  );

  return { act, dialogs };
}
