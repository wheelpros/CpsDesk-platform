import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { PageHeader } from "@/shared/ui/page-header";
import { useCollectionView } from "@/shared/ui/view-switch";
import { contentOptionsQuery, contentPageQuery } from "../content-queries";
import { PostDialog } from "../details/post-dialog";
import { ContentCollection } from "./collection/content-collection";
import { ContentEmpty, ContentSkeleton } from "./content-empty";
import { useContentFilters } from "./filters/use-content-filters";
import { PostTable } from "./staff/post-table";
import { StaffContentFilters } from "./staff/staff-content-filters";
import { useOpenPost } from "./use-open-post";

/** The grid of cards sits inside the list card, away from its edges. */
function GridPadding({ children }: { children: ReactNode }) {
  return <div className="px-4 py-4 tablet:px-6">{children}</div>;
}

/** Every post the staff member may see, laid out like the Projects list, as cards or a table. */
export function StaffContentPage() {
  const { t } = useTranslation();
  const filters = useContentFilters();
  const [opened, open] = useOpenPost();
  const [view, setView] = useCollectionView("cpsdesk.content-view");
  const grid = view === "grid";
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
      <Card aria-labelledby="content-list">
        <h2 id="content-list" className="sr-only">
          {t("nav.content")}
        </h2>
        <StaffContentFilters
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
          {posts.isPending &&
            (grid ? (
              <GridPadding>
                <ContentSkeleton />
              </GridPadding>
            ) : (
              <LoadingRows />
            ))}
          {posts.isError && !posts.data && <LoadFailure error={posts.error} />}
          {posts.data && items.length === 0 && (
            <ContentEmpty
              filtered={filters.isFiltered}
              onClear={filters.clear}
              hint={t("content.empty.staffHint")}
              bare
            />
          )}
          {items.length > 0 &&
            (grid ? (
              <GridPadding>
                <ContentCollection
                  posts={items}
                  view="grid"
                  label={t("nav.content")}
                  onOpen={(post) => open(post.id)}
                />
              </GridPadding>
            ) : (
              <PostTable posts={items} onOpen={(post) => open(post.id)} />
            ))}
        </div>
        {posts.data && (
          <ListPager
            page={posts.data.page}
            pageSize={posts.data.pageSize}
            total={posts.data.total}
            onPage={filters.setPage}
            label={t("content.pager")}
          />
        )}
      </Card>
      <PostDialog postId={opened} onClose={() => open(null)} />
    </section>
  );
}
