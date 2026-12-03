import type { ContentCard } from "@cpsdesk/contracts";
import { ApprovalBadge, StageBadge } from "../../content-labels";
import { PostCover } from "./post-cover";
import { PostFacts } from "./post-facts";

interface PostRowProps {
  post: ContentCard;
  onOpen: (post: ContentCard) => void;
}

/** A post in the list: a thumbnail, the title and facts, and where it stands at the end. */
export function PostRow({ post, onOpen }: PostRowProps) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(post)}
        className="flex w-full items-center gap-3 px-3.5 py-3 text-start outline-none hover:bg-nav-hover focus-visible:bg-nav-hover"
      >
        <PostCover post={post} className="size-14 shrink-0 rounded-control" small />
        <div className="grid min-w-0 flex-1 gap-1">
          <span className="truncate text-[14px] font-bold">
            <bdi>{post.title}</bdi>
          </span>
          <PostFacts post={post} />
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 max-tablet:hidden">
          <StageBadge stage={post.stage} size="sm" />
          <ApprovalBadge approval={post.approval} size="sm" />
        </div>
      </button>
    </li>
  );
}
