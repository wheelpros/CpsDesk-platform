import type { ContentCard } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { clientContentQuery } from "../content-queries";
import { PostDialog } from "../details/post-dialog";
import { ContentCollection } from "../list/collection/content-collection";

/** On a client's profile: what waits for the client's answer, and the posts they can see. */
export function ClientContentPanel({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<string | null>(null);
  const content = useQuery(clientContentQuery(clientId, page));
  const open = (post: ContentCard) => setOpened(post.id);
  const awaiting = content.data?.awaiting ?? [];
  const items = content.data?.items ?? [];

  return (
    <Card aria-labelledby="client-content-title" className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id="client-content-title">{t("content.profile.title")}</CardTitle>
          <CardDescription>{t("content.profile.hint")}</CardDescription>
        </div>
      </CardHeader>
      <div className="grid gap-4 px-4 py-4 tablet:px-6">
        {content.isPending && <Skeleton className="h-24" />}
        {content.isError && !content.data && <LoadFailure error={content.error} />}
        {awaiting.length > 0 && (
          <section aria-labelledby="client-content-awaiting" className="grid gap-2">
            <h3 id="client-content-awaiting" className="text-[13px] font-bold">
              {t("content.profile.awaiting", { count: awaiting.length })}
            </h3>
            <ContentCollection
              posts={awaiting}
              view="list"
              label={t("content.profile.awaitingLabel")}
              onOpen={open}
            />
          </section>
        )}
        {content.data && items.length === 0 && (
          <p className="text-[13px] text-ink-muted">{t("content.profile.none")}</p>
        )}
        {items.length > 0 && (
          <ContentCollection
            posts={items}
            view="list"
            label={t("content.profile.title")}
            onOpen={open}
          />
        )}
      </div>
      {content.data && (
        <ListPager
          page={content.data.page}
          pageSize={content.data.pageSize}
          total={content.data.total}
          onPage={setPage}
          label={t("content.pager")}
        />
      )}
      <PostDialog postId={opened} onClose={() => setOpened(null)} />
    </Card>
  );
}
