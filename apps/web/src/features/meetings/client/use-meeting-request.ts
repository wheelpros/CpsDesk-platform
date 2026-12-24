import type { Meeting, RequestMeeting } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { toast } from "@/shared/ui/sonner";
import { clientMeetingsApi } from "../meetings-api";
import { MEETINGS } from "../meetings-queries";

const draftOf = (meeting: Meeting | null) => ({
  topic: meeting?.topic ?? "",
  notes: meeting?.notes ?? "",
});
type RequestDraft = ReturnType<typeof draftOf>;

function useSaveRequest(meeting: Meeting | null, onSaved: () => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RequestMeeting) =>
      meeting
        ? clientMeetingsApi.edit(meeting.id, { ...input, version: meeting.version })
        : clientMeetingsApi.request(input),
    onSuccess: (_, input) => {
      const key = meeting ? "meetings.toast.saved" : "meetings.toast.requested";
      toast.success(t(key, { topic: isolate(input.topic) }));
      onSaved();
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
    },
  });
}

export function useMeetingRequest(
  open: boolean,
  meeting: Meeting | null,
  onOpenChange: (open: boolean) => void,
) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<RequestDraft>(() => draftOf(meeting));
  const [topicError, setTopicError] = useState<string>();
  useEffect(() => {
    if (open) {
      setDraft(draftOf(meeting));
      setTopicError(undefined);
    }
  }, [open, meeting]);
  const save = useSaveRequest(meeting, () => onOpenChange(false));

  function changeOpen(next: boolean) {
    if (!next) save.reset();
    onOpenChange(next);
  }

  function change(key: keyof RequestDraft, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === "topic") setTopicError(undefined);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const topic = draft.topic.trim();
    if (!topic) return setTopicError(t("meetings.form.topicRequired"));
    save.mutate({ topic, notes: draft.notes.trim() || null });
  }

  const saved = draftOf(meeting);
  return {
    draft,
    isChanged: draft.topic !== saved.topic || draft.notes !== saved.notes,
    topicError,
    change,
    changeOpen,
    submit,
    pending: save.isPending,
    error: save.error,
  };
}
