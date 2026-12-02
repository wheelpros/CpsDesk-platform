import type { ContentCard } from "@cpsdesk/contracts";
import { ApprovalBadge, StageBadge } from "../../content-labels";
import { PostCover } from "./post-cover";
import { PostFacts } from "./post-facts";

interface PostCardProps {
  post: ContentCard;
  onOpen: (post: ContentCard) => void;
}

/** A post in the grid: its cover, where it stands, its title and facts. */
export function PostCard({ post, onOpen }: PostCardProps) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={() => onOpen(post)}
        className="flex size-full flex-col overflow-hidden rounded-panel border border-line bg-surface text-start transition-shadow outline-none hover:shadow-card focus-visible:ring-3 focus-visible:ring-focus/30"
      >
        <PostCover post={post} className="aspect-[4/3] w-full" />
        <div className="grid flex-1 content-start gap-2 p-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <StageBadge stage={post.stage} size="sm" />
            <ApprovalBadge approval={post.approval} size="sm" />
          </div>
          <h3 className="line-clamp-2 text-[15px] font-bold">
            <bdi>{post.title}</bdi>
          </h3>
          <PostFacts post={post} />
        </div>
      </button>
    </li>
  );
}
