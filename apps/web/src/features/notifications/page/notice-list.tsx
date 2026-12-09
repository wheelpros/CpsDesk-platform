import type { NotificationItem } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { noticeDay, type NoticeDay } from "../format/notice-time";
import { NoticeRow } from "./row/notice-row";

const DAYS: readonly NoticeDay[] = ["today", "yesterday", "earlier"];

interface NoticeListProps {
  items: readonly NotificationItem[];
  side: "staff" | "client";
  onOpen: (item: NotificationItem) => void;
  onToggle: (item: NotificationItem) => void;
}

/** Notices under Today, Yesterday and Earlier, newest first. */
export function NoticeList({ items, ...row }: NoticeListProps) {
  const { t } = useTranslation();
  const now = new Date();
  return DAYS.map((day) => {
    const group = items.filter((item) => noticeDay(item.createdAt, now) === day);
    if (group.length === 0) return null;
    return (
      <section key={day} aria-labelledby={`notices-${day}`}>
        <h2
          id={`notices-${day}`}
          className="border-t border-line bg-canvas/50 px-4 py-2 text-xs font-bold text-ink-muted first:border-t-0 tablet:px-6"
        >
          {t(`notifications.days.${day}`)}
        </h2>
        <ul>
          {group.map((item) => (
            <NoticeRow key={item.id} item={item} {...row} />
          ))}
        </ul>
      </section>
    );
  });
}
