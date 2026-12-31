import type { NotificationItem } from "@cpsdesk/contracts";
import { Trans, useTranslation } from "react-i18next";
import { noticeWhen } from "../format/notice-time";
import { sentenceKeyOf } from "../format/notice-sentence";

/** Values the sentence uses beyond the notice's own: the moment it speaks of, how many it stands for. */
function valuesOf(item: NotificationItem, language: string) {
  const count = item.type === "files.shared" ? Number(item.params.count) : item.count;
  return {
    ...item.params,
    when: noticeWhen(item.params, language),
    count,
    others: item.count - 1,
  };
}

/** What the other side wrote with it, such as why they cancelled. */
export function NoticeNote({ item }: { item: NotificationItem }) {
  const { note } = item.params;
  if (!note) return null;
  return <bdi className="mt-1 line-clamp-2 text-[13px] text-ink-muted">{note}</bdi>;
}

/** The notice's sentence in the reader's language, with names and titles in bold and isolated. */
export function NoticeText({ item }: { item: NotificationItem }) {
  const { i18n } = useTranslation();
  return (
    <Trans
      i18nKey={sentenceKeyOf(item)}
      values={valuesOf(item, i18n.language)}
      components={{ b: <bdi className="font-bold text-ink" />, t: <bdi /> }}
    />
  );
}
