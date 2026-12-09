import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { announcementRecipientsQuery } from "../announcements-api";
import type { AnnouncementDraft } from "./announcement-draft";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-line py-3 first:border-t-0 tablet:grid-cols-[9rem_1fr] tablet:gap-4">
      <dt className="text-[13px] font-bold text-ink-muted">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}

/** Everything about to go out, to check before sending. */
export function ReviewStep({ draft }: { draft: AnnouncementDraft }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const options = useQuery(announcementRecipientsQuery(draft.audience)).data?.items ?? [];
  const names = options.filter((option) => draft.recipientIds.includes(option.id));
  return (
    <dl>
      <Row label={t("announcements.compose.audience")}>
        {t(`announcements.compose.${draft.audience}`)}
      </Row>
      <Row label={t("announcements.compose.who")}>
        {draft.everyone ? (
          t("announcements.compose.everyone")
        ) : (
          <span className="flex flex-wrap gap-x-2 gap-y-1">
            {names.map((option) => (
              <bdi key={option.id} className="rounded-full bg-brand-soft px-2 py-0.5 text-[13px]">
                {option.name}
              </bdi>
            ))}
          </span>
        )}
      </Row>
      <Row label={t("announcements.compose.title")}>
        <bdi className="font-bold">{draft.title.trim()}</bdi>
      </Row>
      <Row label={t("announcements.compose.body")}>
        <bdi className="whitespace-pre-line">{draft.body.trim()}</bdi>
      </Row>
      {draft.eventDate && (
        <Row label={t("announcements.compose.eventDate")}>{formatDate(draft.eventDate)}</Row>
      )}
      {draft.image && (
        <Row label={t("announcements.compose.image")}>
          <bdi>{draft.image.name}</bdi>
        </Row>
      )}
      <Row label={t("announcements.compose.emailShort")}>
        {t(draft.email ? "announcements.compose.yes" : "announcements.compose.no")}
      </Row>
    </dl>
  );
}
