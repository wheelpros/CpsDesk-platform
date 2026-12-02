import type { ContentCard } from "@cpsdesk/contracts";
import { ImageIcon, Images } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";

interface PostCoverProps {
  post: ContentCard;
  className: string;
  /** A list thumbnail: a smaller icon and no image count. */
  small?: boolean;
}

/** The post's first image, or a placeholder; a card also shows how many images there are. */
export function PostCover({ post, className, small }: PostCoverProps) {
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
