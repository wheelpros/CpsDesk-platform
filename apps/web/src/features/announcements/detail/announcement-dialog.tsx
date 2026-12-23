import type { Announcement } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { dateLocaleOf, useFormatDate } from "@/shared/lib/time/dates";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { announcementQuery } from "../announcements-api";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs font-bold text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Details({ announcement }: { announcement: Announcement }) {
  const { t, i18n } = useTranslation();
  const formatDate = useFormatDate();
  const at = (instant: string) =>
    new Intl.DateTimeFormat(dateLocaleOf(i18n.language), {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(instant));
  return (
    <>
      {announcement.imageUrl && (
        <img
          src={announcement.imageUrl}
          alt=""
          className="aspect-video w-full rounded-xl bg-canvas object-cover"
        />
      )}
      <bdi className="block whitespace-pre-line text-ink">{announcement.body}</bdi>
      <dl className="grid gap-3 border-t border-line pt-4 tablet:grid-cols-3">
        {announcement.eventDate && (
          <Fact label={t("announcements.detail.eventDate")}>
            {formatDate(announcement.eventDate)}
          </Fact>
        )}
        <Fact label={t("announcements.detail.sentBy")}>
          <bdi>{announcement.sentBy}</bdi>
        </Fact>
        <Fact label={t("announcements.detail.sentOn")}>{at(announcement.createdAt)}</Fact>
        {announcement.editedAt && (
          <Fact label={t("announcements.detail.editedOn")}>{at(announcement.editedAt)}</Fact>
        )}
      </dl>
    </>
  );
}

interface AnnouncementDialogProps {
  id: string | undefined;
  onClose: () => void;
}

/** One announcement in full, over the Notifications page. */
export function AnnouncementDialog({ id, onClose }: AnnouncementDialogProps) {
  const { t } = useTranslation();
  const announcement = useQuery({ ...announcementQuery(id ?? ""), enabled: Boolean(id) });
  const data = announcement.data;
  return (
    <Dialog open={Boolean(id)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t("shared.close")} className="max-w-140">
        <DialogHeader>
          <DialogDescription className="text-xs font-bold text-brand">
            {t("announcements.detail.eyebrow")}
          </DialogDescription>
          <DialogTitle>
            {data ? <bdi>{data.title}</bdi> : t("announcements.detail.eyebrow")}
          </DialogTitle>
        </DialogHeader>
        {data ? (
          <Details announcement={data} />
        ) : announcement.isError ? (
          <p role="alert" className="text-ink-muted">
            {t("announcements.detail.gone")}
          </p>
        ) : (
          <LoadingRows rows={4} />
        )}
      </DialogContent>
    </Dialog>
  );
}
