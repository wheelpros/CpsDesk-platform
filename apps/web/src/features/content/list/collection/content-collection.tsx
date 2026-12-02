import type { ContentCard } from "@cpsdesk/contracts";
import type { CollectionView } from "@/shared/ui/view-switch";
import { PostCard } from "./post-card";
import { PostRow } from "./post-row";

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
