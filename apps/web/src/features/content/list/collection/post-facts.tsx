import type { ContentCard } from "@cpsdesk/contracts";
import { Globe, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";

/** Client, type and platform, the date, and how far the team is. */
export function PostFacts({ post }: { post: ContentCard }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-1 text-xs text-ink-muted">
      <span className="flex min-w-0 items-center gap-1.5">
        {post.client ? (
          <bdi className="truncate font-bold text-ink">{post.client.name}</bdi>
        ) : (
          <span className="inline-flex items-center gap-1 font-bold text-ink">
            <Globe className="size-3.5" aria-hidden />
            {t("content.public")}
          </span>
        )}
        <span aria-hidden>·</span>
        <span className="truncate">
          {t(`content.type.${post.type}`)}
          {post.platform && (
            <>
              {" · "}
              <bdi>{post.platform}</bdi>
            </>
          )}
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <PostWhen date={post.date} time={post.time} />
        {post.progress && post.progress.total > 0 && (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Users className="size-3.5" aria-hidden />
            {t("content.card.progress", post.progress)}
          </span>
        )}
      </span>
    </div>
  );
}

export function PostWhen({ date, time }: { date: string | null; time: string | null }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  if (!date) return <span>{t("content.card.noDate")}</span>;
  return (
    <span className="tabular-nums">
      {formatDate(date)}
      {time && (
        <>
          {" · "}
          <span dir="ltr">{time}</span>
        </>
      )}
    </span>
  );
}
