import type { NotificationItem } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { cn } from "@/shared/lib/cn";
import { noticeTime } from "../../format/notice-time";
import { noticeLink } from "../notice-link";
import { NoticeNote, NoticeText } from "../notice-text";
import { CategoryIcon } from "./category-icon";
import { NoticeRowMenu } from "./notice-row-menu";

interface NoticeRowProps {
  item: NotificationItem;
  side: "staff" | "client";
  onOpen: (item: NotificationItem) => void;
  onToggle: (item: NotificationItem) => void;
}

function Meta({ item }: { item: NotificationItem }) {
  const { t, i18n } = useTranslation();
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-muted">
      <span>{t(`notifications.categories.${item.category}`)}</span>
      <span aria-hidden className="size-1 rounded-full bg-ink-faint" />
      <time dateTime={item.createdAt}>{noticeTime(item.createdAt, i18n.language)}</time>
      {Boolean(item.params.edited) && <span>{t("notifications.row.edited")}</span>}
      {item.gone && (
        <span className="inline-flex items-center gap-1 text-warn">
          <CircleAlert className="size-3.5" aria-hidden />
          {t("notifications.row.gone")}
        </span>
      )}
    </span>
  );
}

/** One notice: what happened and when, a dot while unread, and its menu. */
export function NoticeRow({ item, side, onOpen, onToggle }: NoticeRowProps) {
  const { t } = useTranslation();
  const link = noticeLink(item, side, useCan()("clients.details"));
  const body: ReactNode = (
    <>
      <CategoryIcon category={item.category} />
      <span className="min-w-0 flex-1">
        <span className="block text-ink">
          <NoticeText item={item} />
        </span>
        <NoticeNote item={item} />
        <Meta item={item} />
      </span>
    </>
  );
  const open = () => onOpen(item);
  return (
    <li
      className={cn(
        "flex items-start gap-2 border-t border-line px-4 py-3.5 first:border-t-0 tablet:px-6",
        !item.read && "bg-brand-soft/40",
      )}
    >
      {link ? (
        <Link
          {...link}
          onClick={open}
          className="flex min-w-0 flex-1 items-start gap-3.5 rounded-control focus-visible:outline-2 focus-visible:outline-focus"
        >
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3.5">{body}</div>
      )}
      <span className="flex shrink-0 items-center gap-1.5 self-center">
        {!item.read && (
          <span className="size-2.5 rounded-full bg-brand">
            <span className="sr-only">{t("notifications.row.unread")}</span>
          </span>
        )}
        <NoticeRowMenu item={item} link={link} onOpen={open} onToggle={() => onToggle(item)} />
      </span>
    </li>
  );
}
