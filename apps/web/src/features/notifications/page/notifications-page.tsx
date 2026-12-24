import type { NotificationCategory } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AnnouncementDialog } from "@/features/announcements/detail/announcement-dialog";
import { SentAnnouncements } from "@/features/announcements/sent/sent-announcements";
import { useCan, useSignedInUser } from "@/features/auth/use-session";
import { Card } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { notificationPageQuery } from "../notifications-queries";
import { NoticeList } from "./notice-list";
import { NoticesEmpty } from "./notices-empty";
import { NoticesToolbar } from "./notices-toolbar";
import { NotificationsHeader } from "./notifications-header";
import { useNoticeActions } from "./use-notice-actions";
import { useOpenFromPush } from "./use-open-from-push";

const STATUSES = ["all", "unread"] as const;
type Tab = (typeof STATUSES)[number] | "sent";

/** Everything that needs the person, newest first, filtered by read state and category. */
export function NotificationsPage() {
  const { t } = useTranslation();
  const side = useSignedInUser().kind;
  const { open, announcement } = useSearch({ from: "/app/notifications" });
  const navigate = useNavigate({ from: "/notifications" });
  useOpenFromPush(open, side);
  const announces = useCan()("announcements.send");
  const [tab, setTab] = useState<Tab>("all");
  const status = tab === "sent" ? "all" : tab;
  const [category, setCategory] = useState<NotificationCategory | null>(null);
  const [page, setPage] = useState(1);
  const notices = useQuery(
    notificationPageQuery({ page, status, category: category ?? undefined }),
  );
  const actions = useNoticeActions();
  const data = notices.data;
  const filter = (next: () => void) => {
    next();
    setPage(1);
  };

  return (
    <Tabs value={tab} onValueChange={(next) => filter(() => setTab(next as Tab))}>
      <NotificationsHeader unread={data?.unread ?? 0} announces={announces} />
      {STATUSES.map((value) => (
        <TabsContent key={value} value={value}>
          <Card aria-label={t("notifications.title")}>
            <NoticesToolbar
              side={side}
              category={category}
              onCategory={(next) => filter(() => setCategory(next))}
              unread={data?.unread ?? 0}
              onReadAll={() => actions.readAll(category ?? undefined)}
              readingAll={actions.readingAll}
            />
            {notices.isError && !data ? (
              <LoadFailure error={notices.error} />
            ) : !data ? (
              <LoadingRows rows={5} />
            ) : data.items.length === 0 ? (
              <NoticesEmpty caughtUp={status === "unread"} />
            ) : (
              <>
                <NoticeList
                  items={data.items}
                  side={side}
                  onOpen={actions.opened}
                  onToggle={actions.toggle}
                />
                <ListPager
                  page={data.page}
                  pageSize={data.pageSize}
                  total={data.total}
                  onPage={setPage}
                  label={t("notifications.title")}
                />
              </>
            )}
          </Card>
        </TabsContent>
      ))}
      {announces && (
        <TabsContent value="sent">
          <SentAnnouncements />
        </TabsContent>
      )}
      {announcement && (
        <AnnouncementDialog
          key={announcement}
          id={announcement}
          onClose={() => void navigate({ search: {}, replace: true })}
        />
      )}
    </Tabs>
  );
}
