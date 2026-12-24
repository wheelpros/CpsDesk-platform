import type { Announcement, ManagedAnnouncementDetail } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { dateLocaleOf, useFormatDate } from "@/shared/lib/time/dates";
import { ActionFooter } from "@/shared/ui/actions/action-footer";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { SheetDialog } from "@/shared/ui/sheet-dialog";
import { announcementQuery, managedAnnouncementQuery } from "../announcements-api";
import { DeleteAnnouncementDialog } from "../sent/delete-announcement-dialog";
import { EditAnnouncementDialog } from "../sent/edit/edit-announcement-dialog";
import { useSentActions, type SentTask } from "../sent/use-sent-actions";
import { SentTo } from "./sent-to";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs font-bold text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface DetailsProps {
  announcement: Announcement;
  /** What only whoever manages it sees. */
  managed?: ManagedAnnouncementDetail;
}

function Details({ announcement, managed }: DetailsProps) {
  const { t, i18n } = useTranslation();
  const formatDate = useFormatDate();
  const at = (instant: string) =>
    new Intl.DateTimeFormat(dateLocaleOf(i18n.language), {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(instant));
  return (
    <div className="grid gap-4">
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
        {managed && (
          <>
            <Fact label={t("announcements.sent.columns.audience")}>
              {t(`announcements.compose.${managed.audience}`)}
            </Fact>
            <Fact label={t("announcements.sent.columns.email")}>
              {t(managed.emailed ? "announcements.sent.emailed" : "announcements.sent.notEmailed")}
            </Fact>
          </>
        )}
      </dl>
      {managed && <SentTo announcement={managed} />}
    </div>
  );
}

interface AnnouncementDialogProps {
  id: string;
  onClose: () => void;
}

/** One announcement in full, over the Notifications page, with Edit and Delete for whoever manages it. */
export function AnnouncementDialog({ id, onClose }: AnnouncementDialogProps) {
  const { t } = useTranslation();
  const [task, setTask] = useState<SentTask | null>(null);
  const actions = useSentActions(setTask);
  const { data, isError } = useQuery(announcementQuery(id));
  const canManage = data?.canManage ?? false;
  const managed = useQuery({ ...managedAnnouncementQuery(id), enabled: canManage });
  const back = () => setTask(null);

  return (
    <>
      <SheetDialog
        title={
          data ? (
            <bdi className="[overflow-wrap:anywhere]">{data.title}</bdi>
          ) : (
            t("announcements.detail.eyebrow")
          )
        }
        description={t("announcements.detail.eyebrow")}
        onClose={onClose}
        narrow
        actions={
          canManage &&
          data && <ActionFooter main={actions.edit} more={[actions.delete]} title={data.title} />
        }
      >
        {data ? (
          <Details announcement={data} managed={managed.data} />
        ) : isError ? (
          <p role="alert" className="text-ink-muted">
            {t("announcements.detail.gone")}
          </p>
        ) : (
          <LoadingRows rows={4} />
        )}
      </SheetDialog>
      {task === "edit" && <EditAnnouncementDialog id={id} onClose={back} />}
      {data && task === "delete" && (
        <DeleteAnnouncementDialog announcement={data} onClose={back} onDeleted={onClose} />
      )}
    </>
  );
}
