import { zodResolver } from "@hookform/resolvers/zod";
import type { Meeting } from "@cpsdesk/contracts";
import { MEETING_NOTES_MAX_LENGTH, MEETING_TOPIC_MAX_LENGTH } from "@cpsdesk/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { emailField } from "@/features/auth/fields";
import { today } from "@/features/projects/calendar/calendar-grid";
import { isolate } from "@/shared/lib/bidi";
import { Button } from "@/shared/ui/button";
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
import { toast } from "@/shared/ui/sonner";
import { Textarea } from "@/shared/ui/textarea";
import { ChoiceCards } from "@/shared/ui/choice-cards";
import { ClientPicker } from "./client-picker";
import { DurationSelect, type Duration } from "./duration-select";
import { isClash, meetingError } from "./meeting-errors";
import { addDays, browserZone, clockOf, dayOf, instantOf } from "./meeting-time";
import { staffMeetingsApi } from "./meetings-api";
import { MEETINGS } from "./meetings-queries";

const form = z
  .object({
    mode: z.enum(["direct", "proposal"]),
    kind: z.enum(["client", "guest"]),
    client: z.object({ id: z.string(), name: z.string() }).nullable(),
    guestName: z.string().trim().max(150, "meetings.form.tooLong"),
    guestEmail: z.string(),
    topic: z
      .string()
      .trim()
      .min(1, "meetings.form.topicRequired")
      .max(MEETING_TOPIC_MAX_LENGTH, "meetings.form.tooLong"),
    notes: z.string().max(MEETING_NOTES_MAX_LENGTH, "meetings.form.tooLong"),
    date: z.string().min(1, "meetings.form.dateRequired"),
    time: z.string().regex(/^\d{2}:\d{2}$/, "meetings.form.timeRequired"),
    duration: z.custom<Duration>(),
  })
  .superRefine((values, ctx) => {
    if (values.kind === "client" && !values.client) {
      ctx.addIssue({ code: "custom", path: ["client"], message: "meetings.form.clientRequired" });
    }
    if (values.kind === "guest") {
      if (!values.guestName.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["guestName"],
          message: "meetings.form.nameRequired",
        });
      }
      const email = emailField.safeParse(values.guestEmail);
      if (!email.success) {
        ctx.addIssue({
          code: "custom",
          path: ["guestEmail"],
          message: email.error.issues[0]!.message,
        });
      }
    }
  });
type Form = z.infer<typeof form>;

const blank = (): Form => ({
  mode: "direct",
  kind: "client",
  client: null,
  guestName: "",
  guestEmail: "",
  topic: "",
  notes: "",
  date: addDays(today(), 1),
  time: "10:00",
  duration: 30,
});

function fromMeeting(meeting: Meeting): Form {
  return {
    ...blank(),
    topic: meeting.topic,
    notes: meeting.notes ?? "",
    date: dayOf(meeting.startsAt),
    time: clockOf(meeting.startsAt),
    duration: meeting.durationMinutes as Duration,
  };
}

/** A day and time chosen on the calendar. */
export interface MeetingStart {
  date: string;
  time: string;
}

interface MeetingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The meeting being edited; a new one otherwise. */
  meeting?: Meeting | null;
  /** When a new one starts, if that was chosen already. */
  start?: MeetingStart | null;
}

/**
 * Staff book a meeting outright or send it to a client's owner to confirm.
 * When the time overlaps one of theirs, they're told and can book it anyway.
 */
export function MeetingFormDialog({
  open,
  onOpenChange,
  meeting = null,
  start = null,
}: MeetingFormDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const editing = meeting !== null;
  const values = useForm<Form>({
    resolver: zodResolver(form),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: blank(),
  });
  useEffect(() => {
    if (open) values.reset(meeting ? fromMeeting(meeting) : { ...blank(), ...start });
  }, [open, meeting, start, values]);

  const save = useMutation({
    mutationFn: async ({ input, force }: { input: Form; force: boolean }) => {
      const timing = {
        topic: input.topic,
        notes: input.notes,
        startsAt: instantOf(input.date, input.time),
        durationMinutes: input.duration,
        timeZone: browserZone(),
        force,
      };
      if (meeting)
        return staffMeetingsApi.edit(meeting.id, { ...timing, version: meeting.version });
      const attendee =
        input.kind === "client"
          ? { kind: "client" as const, clientAccountId: input.client!.id }
          : { kind: "guest" as const, name: input.guestName, email: input.guestEmail };
      return staffMeetingsApi.create({ ...timing, mode: input.mode, attendee });
    },
    onSuccess: (_, { input }) => {
      const key = editing ? "saved" : input.mode === "direct" ? "booked" : "proposed";
      toast.success(t(`meetings.toast.${key}`, { topic: isolate(input.topic) }));
      onOpenChange(false);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
    },
  });

  const { errors } = values.formState;
  const errorOf = (name: keyof Form) => {
    const message = errors[name]?.message;
    return message ? t(message) : undefined;
  };
  const kind = values.watch("kind");
  const submit = (force: boolean) => values.handleSubmit((input) => save.mutate({ input, force }));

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
            {t(editing ? "meetings.form.titleEdit" : "meetings.form.titleNew")}
          </DialogTitle>
          <DialogDescription>{t("meetings.form.description")}</DialogDescription>
        </DialogHeader>
        <form noValidate className="grid gap-4" onSubmit={submit(false)}>
          {!editing && (
            <>
              <Controller
                control={values.control}
                name="kind"
                render={({ field }) => (
                  <ChoiceCards
                    legend={t("meetings.form.attendee")}
                    value={field.value}
                    onChange={(next) => {
                      field.onChange(next);
                      if (next === "guest") values.setValue("mode", "direct");
                    }}
                    choices={[
                      { value: "client", label: t("meetings.form.client") },
                      { value: "guest", label: t("meetings.form.guest") },
                    ]}
                  />
                )}
              />
              {kind === "client" ? (
                <Controller
                  control={values.control}
                  name="client"
                  render={({ field }) => (
                    <FormField label={t("meetings.form.client")} error={errorOf("client")}>
                      {({ id }) => (
                        <ClientPicker
                          id={id}
                          picked={field.value}
                          onPick={(client) => {
                            field.onChange(client);
                            values.clearErrors("client");
                          }}
                        />
                      )}
                    </FormField>
                  )}
                />
              ) : (
                <div className="grid gap-4 tablet:grid-cols-2">
                  <FormField label={t("meetings.form.guestName")} error={errorOf("guestName")}>
                    {({ id, describedBy, isInvalid }) => (
                      <Input
                        id={id}
                        dir="auto"
                        autoComplete="off"
                        aria-describedby={describedBy}
                        aria-invalid={isInvalid || undefined}
                        {...values.register("guestName")}
                      />
                    )}
                  </FormField>
                  <FormField label={t("meetings.form.guestEmail")} error={errorOf("guestEmail")}>
                    {({ id, describedBy, isInvalid }) => (
                      <Input
                        id={id}
                        type="email"
                        dir="ltr"
                        autoComplete="off"
                        aria-describedby={describedBy}
                        aria-invalid={isInvalid || undefined}
                        {...values.register("guestEmail")}
                      />
                    )}
                  </FormField>
                </div>
              )}
              <Controller
                control={values.control}
                name="mode"
                render={({ field }) => (
                  <ChoiceCards
                    legend={t("meetings.form.mode")}
                    value={field.value}
                    onChange={field.onChange}
                    choices={[
                      {
                        value: "direct",
                        label: t("meetings.form.direct"),
                        hint: t("meetings.form.directHint"),
                      },
                      {
                        value: "proposal",
                        label: t("meetings.form.proposal"),
                        hint: t("meetings.form.proposalHint"),
                        disabled: kind === "guest",
                      },
                    ]}
                  />
                )}
              />
            </>
          )}
          <FormField label={t("meetings.topic")} error={errorOf("topic")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...values.register("topic")}
              />
            )}
          </FormField>
          <div className="grid gap-4 tablet:grid-cols-3">
            <Controller
              control={values.control}
              name="date"
              render={({ field }) => (
                <FormField label={t("meetings.date")} error={errorOf("date")}>
                  {({ id, describedBy, isInvalid }) => (
                    <DatePicker
                      id={id}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={t("meetings.form.choose")}
                      min={today()}
                      invalid={isInvalid}
                      describedBy={describedBy}
                    />
                  )}
                </FormField>
              )}
            />
            <FormField label={t("meetings.time")} error={errorOf("time")}>
              {({ id, describedBy, isInvalid }) => (
                <Input
                  id={id}
                  type="time"
                  dir="ltr"
                  step={300}
                  aria-describedby={describedBy}
                  aria-invalid={isInvalid || undefined}
                  {...values.register("time")}
                />
              )}
            </FormField>
            <Controller
              control={values.control}
              name="duration"
              render={({ field }) => (
                <FormField label={t("meetings.duration")}>
                  {({ id }) => (
                    <DurationSelect id={id} value={field.value} onChange={field.onChange} />
                  )}
                </FormField>
              )}
            />
          </div>
          <p className="-mt-2 text-xs text-ink-muted">
            {t("meetings.timesIn", { zone: browserZone() })}
          </p>
          <FormField label={t("meetings.notes")} error={errorOf("notes")}>
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                dir="auto"
                rows={3}
                aria-describedby={describedBy}
                {...values.register("notes")}
              />
            )}
          </FormField>
          {save.isError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-[13px] text-danger">
              <span className="flex-1">{meetingError(save.error, t)}</span>
              {isClash(save.error) && (
                <Button type="button" variant="secondary" size="sm" onClick={submit(true)}>
                  {t("meetings.form.bookAnyway")}
                </Button>
              )}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              {t("shared.cancel")}
            </Button>
            <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
              {t(
                editing
                  ? "meetings.form.save"
                  : values.watch("mode") === "direct"
                    ? "meetings.form.book"
                    : "meetings.form.send",
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
