import { saveAvailabilitySchema, type Availability } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/shared/ui/sonner";
import { meetingError } from "../meeting-errors";
import { staffMeetingsApi } from "../meetings-api";
import { availabilityQuery, MEETINGS } from "../meetings-queries";
import type { Weekday, AvailabilityDraft } from "./availability-draft";

const draftOf = ({ saved: _saved, ...hours }: Availability): AvailabilityDraft => hours;

export function useAvailabilityForm(saved: Availability, onDone: () => void) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<AvailabilityDraft>(() => draftOf(saved));
  const [invalid, setInvalid] = useState(false);
  useEffect(() => setDraft(draftOf(saved)), [saved]);

  const save = useMutation({
    mutationFn: staffMeetingsApi.saveAvailability,
    onSuccess: (next) => {
      queryClient.setQueryData(availabilityQuery.queryKey, next);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
      toast.success(t("meetings.toast.availability"));
      onDone();
    },
  });

  const set = <K extends keyof AvailabilityDraft>(key: K, value: AvailabilityDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const setDay = (day: Weekday, ranges: [string, string][]) =>
    setDraft((d) => ({ ...d, weekly: { ...d.weekly, [day]: ranges } }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = saveAvailabilitySchema.safeParse(draft);
    setInvalid(!parsed.success);
    if (parsed.success) save.mutate(parsed.data);
  }

  const error = invalid
    ? t("meetings.availabilityForm.badRange")
    : save.isError
      ? meetingError(save.error, t)
      : null;

  return { draft, set, setDay, submit, error, pending: save.isPending };
}
