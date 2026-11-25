import type { Meeting } from "@cpsdesk/contracts";
import { MEETING_NOTES_MAX_LENGTH, MEETING_TOPIC_MAX_LENGTH } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { today } from "@/shared/calendar/calendar-grid";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { DurationSelect, type Duration } from "../pickers/duration-select";
import { meetingError } from "../meeting-errors";
import { browserZone } from "@/shared/lib/time-zones";
import { addDays, dayOf } from "../meeting-time";
import { clientMeetingsApi } from "../meetings-api";
import { MEETINGS, openTimesQuery } from "../meetings-queries";
import { SlotPicker } from "../pickers/slot-picker";

interface Draft {
  topic: string;
  notes: string;
  duration: Duration;
  day: string;
  startsAt: string | null;
}

const blank = (): Draft => ({
  topic: "",
  notes: "",
  duration: 30,
  day: addDays(today(), 1),
  startsAt: null,
});
const fromMeeting = (meeting: Meeting): Draft => ({
  topic: meeting.topic,
  notes: meeting.notes ?? "",
  duration: meeting.durationMinutes as Duration,
  day: dayOf(meeting.startsAt),
  startsAt: meeting.startsAt,
});

/** Starts a new request on the first day the team has open times, within the next two weeks. */
function useFirstOpenDay(
  enabled: boolean,
  duration: number,
  zone: string,
  onFound: (day: string) => void,
) {
  const from = addDays(today(), 1);
  const ahead = useQuery({
    ...openTimesQuery("client", from, addDays(from, 13), duration, zone),
    enabled,
  });
  const first = ahead.data?.slots[0]?.startsAt;
  const found = first ? dayOf(first) : null;
  useEffect(() => {
    if (enabled && found) onFound(found);
    // Only when a first day turns up; the reader's own choice wins after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, found]);
}

interface RequestMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The client's own pending request, when editing it. */
  meeting?: Meeting | null;
}

/** A client asks for one of the team's open times, or changes a request still waiting. */
export function RequestMeetingDialog({
  open,
  onOpenChange,
  meeting = null,
}: RequestMeetingDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft>(blank);
  const [errors, setErrors] = useState<{ topic?: string; startsAt?: string }>({});
  useEffect(() => {
    if (open) {
      setDraft(meeting ? fromMeeting(meeting) : blank());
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
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const save = useMutation({
    mutationFn: () => {
      const input = {
        topic: draft.topic.trim(),
        notes: draft.notes.trim() || null,
        startsAt: draft.startsAt!,
        durationMinutes: draft.duration,
        timeZone: zone,
      };
      return meeting
        ? clientMeetingsApi.edit(meeting.id, { ...input, version: meeting.version })
        : clientMeetingsApi.request(input);
    },
    onSuccess: () => {
      const key = meeting ? "meetings.toast.saved" : "meetings.toast.requested";
      toast.success(t(key, { topic: isolate(draft.topic.trim()) }));
      onOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
    },
  });

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const found = {
      topic: draft.topic.trim() ? undefined : t("meetings.form.topicRequired"),
      startsAt: draft.startsAt ? undefined : t("meetings.form.timeRequired"),
    };
    setErrors(found);
    if (!found.topic && !found.startsAt) save.mutate();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) save.reset();
      }}
    >
      <DialogContent closeLabel={t("shared.close")} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {t(meeting ? "meetings.requestForm.editTitle" : "meetings.requestForm.title")}
          </DialogTitle>
          <DialogDescription>{t("meetings.requestForm.description")}</DialogDescription>
        </DialogHeader>
        <form noValidate className="grid gap-4" onSubmit={submit}>
          <FormField label={t("meetings.topic")} error={errors.topic}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                maxLength={MEETING_TOPIC_MAX_LENGTH}
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                value={draft.topic}
                onChange={(event) => {
                  set("topic", event.target.value);
                  setErrors((e) => ({ ...e, topic: undefined }));
                }}
              />
            )}
          </FormField>
          <FormField label={t("meetings.duration")}>
            {({ id }) => (
              <DurationSelect
                id={id}
                value={draft.duration}
                onChange={(duration) => setDraft((d) => ({ ...d, duration, startsAt: null }))}
              />
            )}
          </FormField>
          <SlotPicker
            day={draft.day}
            onDay={(day) => setDraft((d) => ({ ...d, day, startsAt: null }))}
            min={today()}
            times={times.data}
            loading={times.isFetching}
            value={draft.startsAt}
            onChange={(startsAt) => {
              set("startsAt", startsAt);
              setErrors((e) => ({ ...e, startsAt: undefined }));
            }}
            invalid={Boolean(errors.startsAt)}
          />
          {errors.startsAt && <p className="-mt-2 text-[13px] text-danger">{errors.startsAt}</p>}
          <FormField label={t("meetings.notes")}>
            {({ id }) => (
              <Textarea
                id={id}
                dir="auto"
                rows={3}
                maxLength={MEETING_NOTES_MAX_LENGTH}
                value={draft.notes}
                onChange={(event) => set("notes", event.target.value)}
              />
            )}
          </FormField>
          {save.isError && (
            <p role="alert" className="text-[13px] text-danger">
              {meetingError(save.error, t)}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
              {t(meeting ? "meetings.form.save" : "meetings.requestForm.send")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
