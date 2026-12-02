import type { ContentCard } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { useCollectionView } from "@/shared/ui/view-switch";
import { contentPageQuery } from "../content-queries";
import { PostDialog } from "../details/post-dialog";
import { ContentCollection } from "../list/collection/content-collection";
import { ContentEmpty, ContentSkeleton } from "../list/content-empty";
import { ContentToolbar } from "../list/filters/content-toolbar";
import { useContentFilters } from "../list/filters/use-content-filters";
import { useOpenPost } from "../list/use-open-post";
import { groupByMonth } from "./months";
import { ReviewStrip } from "./review-strip";

/** A client's posts: what waits for their answer first, then everything they see, by month. */
export function ClientContentPage() {
  const { t, i18n } = useTranslation();
  const filters = useContentFilters("date");
  const [view, setView] = useCollectionView("cpsdesk.content-view");
  const [opened, open] = useOpenPost();
  const posts = useQuery(contentPageQuery(filters.query));
  const items = posts.data?.items ?? [];
  const openPost = (post: ContentCard) => open(post.id);

  return (
    <section>
      <PageHeader title={t("nav.content")} description={t("content.client.subtitle")} />
      <ReviewStrip onOpen={openPost} />
      <ContentToolbar filters={filters} total={posts.data?.total} view={view} onView={setView} />
      <div aria-busy={posts.isFetching} aria-live="polite" className="grid gap-6">
        {posts.isPending && <ContentSkeleton />}
        {posts.isError && !posts.data && <LoadFailure error={posts.error} />}
        {posts.data && items.length === 0 && (
          <ContentEmpty
            filtered={filters.isFiltered}
            onClear={filters.clear}
            hint={t("content.empty.clientHint")}
          />
        )}
        {groupByMonth(items, i18n.language).map((group) => (
          <section key={group.key} aria-labelledby={`month-${group.key}`} className="grid gap-3">
            <h2 id={`month-${group.key}`} className="text-[15px] font-bold">
              {group.label}
            </h2>
            <ContentCollection
              posts={group.posts}
              view={view}
              label={group.label}
              onOpen={openPost}
            />
          </section>
        ))}
      </div>
      {posts.data && (
        <div className="mt-4">
          <ListPager
            page={posts.data.page}
            pageSize={posts.data.pageSize}
            total={posts.data.total}
            onPage={filters.setPage}
            label={t("content.pager")}
          />
        </div>
      )}
      <PostDialog postId={opened} onClose={() => open(null)} />
    </section>
  );
}
