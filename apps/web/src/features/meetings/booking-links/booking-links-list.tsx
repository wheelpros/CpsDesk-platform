import type { BookingRequest } from "@cpsdesk/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadFailure } from "@/shared/ui/load-failure";
import { isolate } from "@/shared/lib/bidi";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/sonner";
import { meetingError } from "../meeting-errors";
import { staffMeetingsApi } from "../meetings-api";
import { attendeeLabel } from "../details/meeting-labels";
import { bookingRequestsQuery, MEETINGS } from "../meetings-queries";

const statusOf = (request: BookingRequest) => (request.expired ? "expired" : request.status);
const TONE = {
  open: "warn",
  picked: "success",
  closed: "neutral",
  cancelled: "neutral",
  expired: "neutral",
} as const;

/** The booker's sent links, newest first, each withdrawable while open. */
export function BookingLinksList() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const queryClient = useQueryClient();
  const requests = useQuery(bookingRequestsQuery);
  const [withdrawing, setWithdrawing] = useState<BookingRequest | null>(null);
  const withdraw = useMutation({
    mutationFn: (request: BookingRequest) => staffMeetingsApi.cancelBookingRequest(request.id),
    onSuccess: (next, request) => {
      queryClient.setQueryData(bookingRequestsQuery.queryKey, next);
      void queryClient.invalidateQueries({ queryKey: MEETINGS });
      toast.warning(t("meetings.toast.linkWithdrawn", { name: isolate(request.attendee.name) }));
      setWithdrawing(null);
    },
  });

  if (requests.isError) return <LoadFailure error={requests.error} />;
  if (!requests.data) return <Skeleton className="h-32" />;
  if (requests.data.length === 0) {
    return (
      <p className="px-4 py-8 text-center text-[13px] text-ink-muted">
        {t("meetings.empty.links")}
      </p>
    );
  }
  return (
    <>
      <ul className="grid gap-2">
        {requests.data.map((request) => {
          const status = statusOf(request);
          return (
            <li
              key={request.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-3.5 py-3"
            >
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-bold">
                    <bdi>{request.topic}</bdi>
                  </span>
                  <Badge variant={TONE[status]} size="sm">
                    {t(`meetings.link.status.${status}`)}
                  </Badge>
                </span>
                <span className="truncate text-xs text-ink-muted">
                  <bdi>{attendeeLabel(request.attendee)}</bdi>
                  {" · "}
                  {t("meetings.minutes", { count: request.durationMinutes })}
                  {" · "}
                  {t("meetings.link.until", { date: formatDate(request.windowTo) })}
                </span>
              </span>
              {status === "open" && (
                <Button variant="secondary" size="sm" onClick={() => setWithdrawing(request)}>
                  {t("meetings.link.withdraw")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {withdrawing && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setWithdrawing(null)}
          title={t("meetings.link.withdrawTitle", { name: isolate(withdrawing.attendee.name) })}
          description={t("meetings.link.withdrawBody")}
          confirmLabel={t("meetings.link.withdraw")}
          cancelLabel={t("meetings.cancel.keep")}
          pending={withdraw.isPending}
          onConfirm={() => withdraw.mutate(withdrawing)}
        >
          {withdraw.isError && (
            <p role="alert" className="text-[13px] text-danger">
              {meetingError(withdraw.error, t)}
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}
