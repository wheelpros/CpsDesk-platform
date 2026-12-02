import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";
import { Combobox } from "@/shared/ui/combobox";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { useCollectionView } from "@/shared/ui/view-switch";
import { contentOptionsQuery, contentPageQuery } from "../content-queries";
import { PostDialog } from "../details/post-dialog";
import { ContentCollection } from "./collection/content-collection";
import { ContentEmpty, ContentSkeleton } from "./content-empty";
import { ContentToolbar } from "./filters/content-toolbar";
import { useContentFilters } from "./filters/use-content-filters";
import { useOpenPost } from "./use-open-post";

/** Every post the staff member may see, with the Files page's search and filters. */
export function StaffContentPage() {
  const { t } = useTranslation();
  const filters = useContentFilters();
  const [view, setView] = useCollectionView("cpsdesk.content-view");
  const [opened, open] = useOpenPost();
  const options = useQuery(contentOptionsQuery);
  const posts = useQuery(contentPageQuery(filters.query));
  const items = posts.data?.items ?? [];
  const clients = options.data?.clients ?? [];
  const chosenClient = filters.values.client;
  const clientLabel =
    chosenClient === "public"
      ? t("content.public")
      : (clients.find((item) => item.id === chosenClient)?.name ?? t("content.filters.client"));

  return (
    <section>
      <PageHeader
        title={t("nav.content")}
        description={
          posts.data?.awaiting
            ? t("content.staff.awaiting", { count: posts.data.awaiting })
            : t("content.staff.subtitle")
        }
        actions={
          options.data?.can.create && (
            <Link to="/content/new" className={buttonVariants()}>
              <Plus aria-hidden />
              {t("content.staff.new")}
            </Link>
          )
        }
        className="flex-nowrap"
        actionsClassName="shrink-0"
      />
      <ContentToolbar
        filters={filters}
        total={posts.data?.total}
        view={view}
        onView={setView}
        client={
          <Combobox
            label={t("content.filters.client")}
            placeholder={clientLabel}
            searchPlaceholder={t("content.filters.searchClients")}
            emptyText={t("content.filters.noClients")}
            options={[
              { value: "", label: t("content.filters.anyClient") },
              { value: "public", label: t("content.public") },
              ...clients.map((item) => ({ value: item.id, label: item.name })),
            ]}
            onSelect={(option) => filters.set({ client: option.value || null })}
            className="font-bold text-ink tablet:w-auto tablet:max-w-56"
          />
        }
      />
      <div aria-busy={posts.isFetching} aria-live="polite">
        {posts.isPending && <ContentSkeleton />}
        {posts.isError && !posts.data && <LoadFailure error={posts.error} />}
        {posts.data && items.length === 0 && (
          <ContentEmpty
            filtered={filters.isFiltered}
            onClear={filters.clear}
            hint={t("content.empty.staffHint")}
          />
        )}
        {items.length > 0 && (
          <ContentCollection
            posts={items}
            view={view}
            label={t("nav.content")}
            onOpen={(post) => open(post.id)}
          />
        )}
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
