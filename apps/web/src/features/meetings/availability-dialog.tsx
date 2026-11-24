import {
  saveAvailabilitySchema,
  SLOT_MINUTES,
  WEEKDAYS,
  type Availability,
  type SaveAvailability,
} from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { today } from "@/features/projects/calendar/calendar-grid";
import { LoadFailure } from "@/features/projects/load-failure";
import { Button } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { DatePicker } from "@/shared/ui/date-picker";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/sonner";
import { meetingError } from "./meeting-errors";
import { staffMeetingsApi } from "./meetings-api";
import { availabilityQuery, MEETINGS } from "./meetings-queries";

type Weekday = (typeof WEEKDAYS)[number];
type Draft = SaveAvailability;

const BUFFERS = [0, 5, 10, 15, 30, 45, 60];
const NOTICE_HOURS = [0, 1, 2, 4, 12, 24, 48, 72, 168];
const HORIZON_DAYS = [7, 14, 30, 60, 90];

const zones = (): string[] => {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["UTC"];
  }
};

const draftOf = ({ saved: _saved, ...hours }: Availability): Draft => hours;

/** When clients and guests can book this staff member: weekly hours, rules and days off. */
export function AvailabilityDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const availability = useQuery({ ...availabilityQuery, enabled: open });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t("shared.close")}
        className="max-h-[90dvh] overflow-y-auto tablet:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>{t("meetings.availabilityForm.title")}</DialogTitle>
          <DialogDescription>{t("meetings.availabilityForm.description")}</DialogDescription>
        </DialogHeader>
        {availability.isError ? (
          <LoadFailure error={availability.error} />
        ) : availability.data ? (
          <AvailabilityForm saved={availability.data} onDone={() => onOpenChange(false)} />
        ) : (
          <Skeleton className="h-80" />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AvailabilityForm({ saved, onDone }: { saved: Availability; onDone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft>(() => draftOf(saved));
  const [invalid, setInvalid] = useState(false);
  useEffect(() => setDraft(draftOf(saved)), [saved]);
  const ids = { zone: useId(), slot: useId(), buffer: useId(), notice: useId(), horizon: useId() };
  const allZones = useMemo(zones, []);

  const save = useMutation({
    mutationFn: staffMeetingsApi.saveAvailability,
    onSuccess: (next) => {
      queryClient.setQueryData(availabilityQuery.queryKey, next);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
      toast.success(t("meetings.toast.availability"));
      onDone();
    },
  });

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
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
          {() => (
            <Combobox
              id={ids.zone}
              placeholder={draft.timeZone}
              label={t("meetings.availabilityForm.zone")}
              searchPlaceholder={t("meetings.availabilityForm.searchZones")}
              emptyText={t("meetings.availabilityForm.noZones")}
              options={allZones.map((zone) => ({ value: zone, label: zone }))}
              onSelect={(option) => set("timeZone", option.value)}
            />
          )}
        </FormField>
        <FormField label={t("meetings.availabilityForm.slot")}>
          {({ id }) =>
            numberSelect(id, draft.slotMinutes, SLOT_MINUTES, minutes, (n) =>
              set("slotMinutes", n as Draft["slotMinutes"]),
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

function DayHours({
  day,
  ranges,
  onChange,
}: {
  day: Weekday;
  ranges: [string, string][];
  onChange: (ranges: [string, string][]) => void;
}) {
  const { t } = useTranslation();
  const name = t(`meetings.weekdays.${day}`);
  const update = (index: number, edge: 0 | 1, value: string) =>
    onChange(
      ranges.map((range, i) =>
        i === index ? (edge === 0 ? [value, range[1]] : [range[0], value]) : range,
      ),
    );
  const lastEnd = ranges.at(-1)?.[1];
  const next: [string, string] =
    lastEnd && lastEnd < "22:00" ? [lastEnd, "23:00"] : ["09:00", "17:00"];
  return (
    <div className="grid gap-2 rounded-xl border border-line px-3 py-2.5 tablet:grid-cols-[7rem_1fr_auto] tablet:items-center">
      <span className="text-[13px] font-bold">{name}</span>
      <div className="grid gap-2">
        {ranges.length === 0 && (
          <span className="text-[13px] text-ink-muted">
            {t("meetings.availabilityForm.closed")}
          </span>
        )}
        {ranges.map(([from, to], index) => (
          <div key={index} className="flex items-center gap-2">
            <Input
              type="time"
              dir="ltr"
              step={900}
              aria-label={`${name} · ${t("meetings.availabilityForm.from")}`}
              value={from}
              onChange={(event) => update(index, 0, event.target.value)}
              className="w-32"
            />
            <span aria-hidden className="text-ink-muted">
              –
            </span>
            <Input
              type="time"
              dir="ltr"
              step={900}
              aria-label={`${name} · ${t("meetings.availabilityForm.to")}`}
              value={to}
              onChange={(event) => update(index, 1, event.target.value)}
              className="w-32"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("meetings.availabilityForm.removeRange", { day: name })}
              onClick={() => onChange(ranges.filter((_, i) => i !== index))}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={ranges.length >= 4}
        onClick={() => onChange([...ranges, next])}
        aria-label={t("meetings.availabilityForm.addRange", { day: name })}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  );
}

function TimeOffList({
  value,
  onChange,
}: {
  value: Draft["timeOff"];
  onChange: (value: Draft["timeOff"]) => void;
}) {
  const { t } = useTranslation();
  const update = (index: number, patch: Partial<Draft["timeOff"][number]>) =>
    onChange(value.map((off, i) => (i === index ? { ...off, ...patch } : off)));
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-[13px] font-bold">
        {t("meetings.availabilityForm.timeOff")}
      </legend>
      {value.length === 0 && (
        <p className="text-[13px] text-ink-muted">{t("meetings.availabilityForm.noTimeOff")}</p>
      )}
      {value.map((off, index) => (
        <div
          key={index}
          className="grid items-end gap-2 rounded-xl border border-line p-3 tablet:grid-cols-[1fr_1fr_1fr_auto]"
        >
          <FormField label={t("meetings.availabilityForm.firstDay")}>
            {({ id }) => (
              <DatePicker
                id={id}
                value={off.dateFrom}
                onChange={(dateFrom) =>
                  update(index, { dateFrom, dateTo: off.dateTo < dateFrom ? dateFrom : off.dateTo })
                }
                placeholder={t("meetings.form.choose")}
              />
            )}
          </FormField>
          <FormField label={t("meetings.availabilityForm.lastDay")}>
            {({ id }) => (
              <DatePicker
                id={id}
                value={off.dateTo}
                min={off.dateFrom}
                onChange={(dateTo) => update(index, { dateTo })}
                placeholder={t("meetings.form.choose")}
              />
            )}
          </FormField>
          <FormField label={t("meetings.availabilityForm.label")}>
            {({ id }) => (
              <Input
                id={id}
                dir="auto"
                maxLength={120}
                value={off.label ?? ""}
                onChange={(event) => update(index, { label: event.target.value })}
              />
            )}
          </FormField>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("meetings.availabilityForm.removeTimeOff")}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="justify-self-start"
        disabled={value.length >= 50}
        onClick={() => onChange([...value, { dateFrom: today(), dateTo: today(), label: null }])}
      >
        <Plus aria-hidden />
        {t("meetings.availabilityForm.addTimeOff")}
      </Button>
    </fieldset>
  );
}
