import type { Meeting, RequestMeeting } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { browserZone } from "@/shared/lib/time/time-zones";
import { toast } from "@/shared/ui/sonner";
import { clientMeetingsApi } from "../meetings-api";
import { MEETINGS, openTimesQuery } from "../meetings-queries";
import { blankRequest, requestFromMeeting, type RequestDraft } from "./request-meeting-draft";
import { useFirstOpenDay } from "./use-first-open-day";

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
  const [draft, setDraft] = useState<RequestDraft>(blankRequest);
  const [errors, setErrors] = useState<{ topic?: string; startsAt?: string }>({});
  useEffect(() => {
    if (open) {
      setDraft(meeting ? requestFromMeeting(meeting) : blankRequest());
      setErrors({});
    }
  }, [open, meeting]);
  const zone = browserZone();
  useFirstOpenDay(open && !meeting, draft.duration, zone, (day) =>
    setDraft((d) => (d.startsAt ? d : { ...d, day })),
  );
  const times = useQuery({
    ...openTimesQuery("client", draft.day, draft.day, draft.duration, zone),
    enabled: open,
  });
  const save = useSaveRequest(meeting, () => onOpenChange(false));

  function changeOpen(next: boolean) {
    if (!next) save.reset();
    onOpenChange(next);
  }

  function change<K extends keyof RequestDraft>(key: K, value: RequestDraft[K]) {
    setDraft((current) => {
      const next = { ...current, [key]: value };
      if (key === "duration" || key === "day") next.startsAt = null;
      return next;
    });
    if (key === "topic" || key === "startsAt")
      setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const topic = draft.topic.trim();
    setErrors({
      topic: topic ? undefined : t("meetings.form.topicRequired"),
      startsAt: draft.startsAt ? undefined : t("meetings.form.timeRequired"),
    });
    if (!topic || !draft.startsAt) return;
    save.mutate({
      topic,
      notes: draft.notes.trim() || null,
      startsAt: draft.startsAt,
      durationMinutes: draft.duration,
      timeZone: zone,
    });
  }

  return {
    draft,
    errors,
    times,
    change,
    changeOpen,
    submit,
    pending: save.isPending,
    error: save.error,
  };
}
