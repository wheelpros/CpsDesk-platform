import type { ContentCard } from "@cpsdesk/contracts";
import { Globe, ImageIcon, Images, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { useFormatDate } from "@/shared/lib/dates";
import type { CollectionView } from "@/shared/ui/view-switch";
import { ApprovalBadge, StageBadge } from "../content-labels";

interface ContentCollectionProps {
  posts: readonly ContentCard[];
  view: CollectionView;
  label: string;
  onOpen: (post: ContentCard) => void;
}

/** The posts as cards with their picture, or as compact rows. */
export function ContentCollection({ posts, view, label, onOpen }: ContentCollectionProps) {
  return view === "grid" ? (
    <ul
      aria-label={label}
      className="grid grid-cols-1 gap-3 min-[30rem]:grid-cols-2 tablet:grid-cols-[repeat(auto-fill,minmax(14.5rem,1fr))]"
    >
      {posts.map((post) => (
        <PostCard key={post.id} post={post} onOpen={onOpen} />
      ))}
    </ul>
  ) : (
    <ul
      aria-label={label}
      className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface"
    >
      {posts.map((post) => (
        <PostRow key={post.id} post={post} onOpen={onOpen} />
      ))}
    </ul>
  );
}

interface ItemProps {
  post: ContentCard;
  onOpen: (post: ContentCard) => void;
}

function PostCard({ post, onOpen }: ItemProps) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={() => onOpen(post)}
        className="flex size-full flex-col overflow-hidden rounded-panel border border-line bg-surface text-start transition-shadow outline-none hover:shadow-card focus-visible:ring-3 focus-visible:ring-focus/30"
      >
        <Cover post={post} className="aspect-[4/3] w-full" />
        <div className="grid flex-1 content-start gap-2 p-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <StageBadge stage={post.stage} size="sm" />
            <ApprovalBadge approval={post.approval} size="sm" />
          </div>
          <h3 className="line-clamp-2 text-[15px] font-bold">
            <bdi>{post.title}</bdi>
          </h3>
          <Facts post={post} />
        </div>
      </button>
    </li>
  );
}

function PostRow({ post, onOpen }: ItemProps) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(post)}
        className="flex w-full items-center gap-3 px-3.5 py-3 text-start outline-none hover:bg-nav-hover focus-visible:bg-nav-hover"
      >
        <Cover post={post} className="size-14 shrink-0 rounded-control" small />
        <div className="grid min-w-0 flex-1 gap-1">
          <span className="truncate text-[14px] font-bold">
            <bdi>{post.title}</bdi>
          </span>
          <Facts post={post} />
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 max-tablet:hidden">
          <StageBadge stage={post.stage} size="sm" />
          <ApprovalBadge approval={post.approval} size="sm" />
        </div>
      </button>
    </li>
  );
}

function Cover({
  post,
  className,
  small,
}: {
  post: ContentCard;
  className: string;
  small?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className={cn("relative overflow-hidden bg-field", className)}>
      {post.coverUrl ? (
        <img src={post.coverUrl} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <div className="grid size-full place-items-center text-ink-faint">
          <ImageIcon className={small ? "size-5" : "size-9"} aria-hidden />
        </div>
      )}
      {!small && post.imageCount > 1 && (
        <span className="absolute end-2 top-2 inline-flex items-center gap-1 rounded-full bg-surface/90 px-2 py-0.5 text-[11px] font-bold tabular-nums">
          <Images className="size-3" aria-hidden />
          <span className="sr-only">{t("content.card.images", { count: post.imageCount })}</span>
          <span aria-hidden>{post.imageCount}</span>
        </span>
      )}
    </div>
  );
}

/** Client, type and platform, the date, and how far the team is. */
function Facts({ post }: { post: ContentCard }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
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
        <span className="tabular-nums">
          {post.date ? (
            <>
              {formatDate(post.date)}
              {post.time && (
                <>
                  {" · "}
                  <span dir="ltr">{post.time}</span>
                </>
              )}
            </>
          ) : (
            t("content.card.noDate")
          )}
        </span>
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
