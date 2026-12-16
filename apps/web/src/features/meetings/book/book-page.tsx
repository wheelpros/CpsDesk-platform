import type { PublicBooking } from "@cpsdesk/contracts";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { AuthLayout } from "@/features/auth/layout/auth-layout";
import { useLinkToken } from "@/features/auth/use-link-token";
import { today } from "@/shared/calendar/calendar-grid";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { meetingError } from "../meeting-errors";
import { browserZone } from "@/shared/lib/time/time-zones";
import { dayOf, whenOf } from "../meeting-time";
import { publicBookingApi } from "../meetings-api";
import { SlotPicker } from "../pickers/slot-picker";

/** The page behind an emailed booking link: pick one of the host's open times, no account needed. */
export function BookPage() {
  const { t } = useTranslation();
  const token = useLinkToken();
  const booking = useQuery({
    queryKey: ["booking", token],
    queryFn: () => publicBookingApi.view(token!),
    enabled: Boolean(token),
    retry: false,
  });
  const title = t("meetings.book.title");
  if (!token || booking.isError) {
    return <AuthLayout title={t("meetings.book.invalid")} lede={t("meetings.book.invalidBody")} />;
  }
  if (!booking.data) return <AuthLayout title={title} lede={t("loading")} />;
  return <Booking token={token} booking={booking.data} />;
}

function Booking({ token, booking }: { token: string; booking: PublicBooking }) {
  const { t, i18n } = useTranslation();
  const locale = dateLocaleOf(i18n.language);
  if (booking.state === "picked" && booking.meetingStartsAt) {
    const ends = new Date(
      Date.parse(booking.meetingStartsAt) + booking.durationMinutes * 60_000,
    ).toISOString();
    return (
      <AuthLayout
        title={t("meetings.book.picked")}
        lede={t("meetings.book.pickedBody", {
          when: isolate(whenOf(booking.meetingStartsAt, ends, locale)),
        })}
      />
    );
  }
  if (booking.state !== "open") {
    return (
      <AuthLayout
        title={t("meetings.book.closed")}
        lede={t("meetings.book.closedBody", { agency: isolate(booking.agencyName) })}
      />
    );
  }
  return (
    <AuthLayout
      title={t("meetings.book.title")}
      lede={
        <>
          <p className="wrap-anywhere">
            {t("meetings.book.hello", { name: isolate(booking.attendeeName) })}
          </p>
          <p className="mt-2 wrap-anywhere">
            {t("meetings.book.intro", {
              host: isolate(booking.hostName),
              agency: isolate(booking.agencyName),
            })}
          </p>
          <p className="mt-2 font-bold text-ink">
            <bdi className="wrap-anywhere">{booking.topic}</bdi> ·{" "}
            {t("meetings.minutes", { count: booking.durationMinutes })}
          </p>
          {booking.notes && (
            <p className="mt-1 whitespace-pre-line">
              <bdi className="wrap-anywhere">{booking.notes}</bdi>
            </p>
          )}
        </>
      }
    >
      <PickTime token={token} booking={booking} />
    </AuthLayout>
  );
}

function PickTime({ token, booking }: { token: string; booking: PublicBooking }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const messageId = useId();
  const first = booking.windowFrom > today() ? booking.windowFrom : today();
  const [day, setDay] = useState(first);
  const [chosen, setChosen] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const zone = browserZone();
  const ahead = useQuery({
    queryKey: ["booking", token, "open-times", first, booking.windowTo, zone],
    queryFn: () => publicBookingApi.openTimes({ token, from: first, to: booking.windowTo, zone }),
  });
  const firstOpen = ahead.data?.slots[0]?.startsAt;
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    // Open on the first day with a free time, until the reader picks a day themselves.
    if (firstOpen && !moved) setDay(dayOf(firstOpen));
  }, [firstOpen, moved]);
  const times = useQuery({
    queryKey: ["booking", token, "open-times", day, zone],
    queryFn: () => publicBookingApi.openTimes({ token, from: day, to: day, zone }),
    placeholderData: keepPreviousData,
  });
  const pick = useMutation({
    mutationFn: () =>
      publicBookingApi.pick({
        token,
        startsAt: chosen!,
        timeZone: zone,
        message: message.trim() || null,
      }),
    onSuccess: (next) => queryClient.setQueryData(["booking", token], next),
  });
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (chosen) pick.mutate();
      }}
    >
      <SlotPicker
        day={day}
        onDay={(next) => {
          setMoved(true);
          setDay(next);
          setChosen(null);
        }}
        min={first}
        max={booking.windowTo}
        times={times.data}
        loading={times.isFetching}
        value={chosen}
        onChange={setChosen}
      />
      <div className="grid gap-1.5">
        <Label htmlFor={messageId}>{t("meetings.answer.message")}</Label>
        <Textarea
          id={messageId}
          dir="auto"
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
      </div>
      {pick.isError && (
        <p role="alert" className="text-[13px] text-danger">
          {meetingError(pick.error, t)}
        </p>
      )}
      <Button type="submit" disabled={!chosen || pick.isPending} aria-busy={pick.isPending}>
        {t("meetings.book.pick")}
      </Button>
    </form>
  );
}
