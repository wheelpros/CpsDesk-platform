import {
  saveAvailabilitySchema,
  SLOT_MINUTES,
  WEEKDAYS,
  type Availability,
} from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { allZones } from "@/shared/lib/time/time-zones";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { DialogFooter } from "@/shared/ui/dialog";
import { FormField } from "@/shared/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { meetingError } from "../meeting-errors";
import { staffMeetingsApi } from "../meetings-api";
import { availabilityQuery, MEETINGS } from "../meetings-queries";
import type { Weekday, AvailabilityDraft } from "./availability-draft";
import { DayHours } from "./day-hours";
import { TimeOffList } from "./time-off-list";

const BUFFERS = [0, 5, 10, 15, 30, 45, 60];
const NOTICE_HOURS = [0, 1, 2, 4, 12, 24, 48, 72, 168];
const HORIZON_DAYS = [7, 14, 30, 60, 90];

const draftOf = ({ saved: _saved, ...hours }: Availability): AvailabilityDraft => hours;

export function AvailabilityForm({ saved, onDone }: { saved: Availability; onDone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<AvailabilityDraft>(() => draftOf(saved));
  const [invalid, setInvalid] = useState(false);
  useEffect(() => setDraft(draftOf(saved)), [saved]);
  const zones = useMemo(allZones, []);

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

  const numberSelect = (
    id: string,
    value: number,
    options: readonly number[],
    label: (n: number) => string,
    onChange: (n: number) => void,
  ) => (
    <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((n) => (
          <SelectItem key={n} value={String(n)}>
            {label(n)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  const minutes = (n: number) =>
    n === 0 ? t("meetings.availabilityForm.none") : t("meetings.minutes", { count: n });

  return (
    <form noValidate className="grid gap-5" onSubmit={submit}>
      {!saved.saved && (
        <p className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn">
          {t("meetings.availabilityForm.notSaved")}
        </p>
      )}
      <div className="grid gap-4 tablet:grid-cols-2">
        <FormField label={t("meetings.availabilityForm.zone")}>
          {({ id }) => (
            <Combobox
              id={id}
              placeholder={draft.timeZone}
              label={t("meetings.availabilityForm.zone")}
              searchPlaceholder={t("meetings.availabilityForm.searchZones")}
              emptyText={t("meetings.availabilityForm.noZones")}
              options={zones.map((zone) => ({ value: zone, label: zone }))}
              onSelect={(option) => set("timeZone", option.value)}
            />
          )}
        </FormField>
        <FormField label={t("meetings.availabilityForm.slot")}>
          {({ id }) =>
            numberSelect(id, draft.slotMinutes, SLOT_MINUTES, minutes, (n) =>
              set("slotMinutes", n as AvailabilityDraft["slotMinutes"]),
            )
          }
        </FormField>
        <FormField label={t("meetings.availabilityForm.buffer")}>
          {({ id }) =>
            numberSelect(id, draft.bufferMinutes, BUFFERS, minutes, (n) => set("bufferMinutes", n))
          }
        </FormField>
        <FormField label={t("meetings.availabilityForm.notice")}>
          {({ id }) =>
            numberSelect(
              id,
              draft.noticeHours,
              NOTICE_HOURS,
              (n) =>
                n === 0 ? t("meetings.availabilityForm.none") : t("meetings.hoursN", { count: n }),
              (n) => set("noticeHours", n),
            )
          }
        </FormField>
        <FormField label={t("meetings.availabilityForm.horizon")}>
          {({ id }) =>
            numberSelect(
              id,
              draft.horizonDays,
              HORIZON_DAYS,
              (n) => t("meetings.daysN", { count: n }),
              (n) => set("horizonDays", n),
            )
          }
        </FormField>
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-[13px] font-bold">
          {t("meetings.availabilityForm.hours")}
        </legend>
        {WEEKDAYS.map((day) => (
          <DayHours
            key={day}
            day={day}
            ranges={draft.weekly[day]}
            onChange={(ranges) => setDay(day, ranges)}
          />
        ))}
      </fieldset>

      <TimeOffList value={draft.timeOff} onChange={(timeOff) => set("timeOff", timeOff)} />

      {(invalid || save.isError) && (
        <p role="alert" className="text-[13px] text-danger">
          {invalid ? t("meetings.availabilityForm.badRange") : meetingError(save.error, t)}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("shared.cancel")}
        </Button>
        <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
          {t("meetings.availabilityForm.save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
