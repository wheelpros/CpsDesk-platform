import type { NotificationItem } from "@cpsdesk/contracts";
import { Trans, useTranslation } from "react-i18next";
import { meetingWhen } from "../format/notice-time";

/** Values the sentence uses beyond the notice's own: the meeting time, how many it stands for. */
function valuesOf(item: NotificationItem, language: string) {
  const count = item.type === "files.shared" ? Number(item.params.count) : item.count;
  return {
    ...item.params,
    when: meetingWhen(item.params, language),
    count,
    others: item.count - 1,
  };
}

/** The notice's sentence in the reader's language, with names and titles in bold and isolated. */
export function NoticeText({ item }: { item: NotificationItem }) {
  const { i18n } = useTranslation();
  return (
    <Trans
      i18nKey={`notifications.kinds.${item.type}`}
      values={valuesOf(item, i18n.language)}
      components={{ b: <bdi className="font-bold text-ink" />, t: <bdi /> }}
    />
  );
}
