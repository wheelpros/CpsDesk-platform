import type { NotificationCategory } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Megaphone, Settings2 } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ComposeDialog } from "@/features/announcements/compose/compose-dialog";
import { useCan, useSignedInUser } from "@/features/auth/use-session";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { HEADER_TABS } from "@/shared/ui/header-tabs";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { notificationPageQuery } from "../notifications-queries";
import { PreferencesDialog } from "../preferences/preferences-dialog";
import { NoticeList } from "./notice-list";
import { NoticesEmpty } from "./notices-empty";
import { NoticesToolbar } from "./notices-toolbar";
import { useNoticeActions } from "./use-notice-actions";
import { useOpenFromPush } from "./use-open-from-push";

type Status = "all" | "unread";

/** Everything that needs the person, newest first, filtered by read state and category. */
export function NotificationsPage() {
  const { t } = useTranslation();
  const side = useSignedInUser().kind;
  const { open } = useSearch({ from: "/app/notifications" });
  useOpenFromPush(open, side);
  const [status, setStatus] = useState<Status>("all");
  const [category, setCategory] = useState<NotificationCategory | null>(null);
  const [page, setPage] = useState(1);
  const [preferences, setPreferences] = useState(false);
  const [composing, setComposing] = useState(false);
  const announces = useCan()("announcements.send");
  const notices = useQuery(
    notificationPageQuery({ page, status, category: category ?? undefined }),
  );
  const actions = useNoticeActions();
  const data = notices.data;
  const unread = data?.unread ?? 0;
  const filter = (next: () => void) => {
    next();
    setPage(1);
  };

  return (
    <Tabs value={status} onValueChange={(next) => filter(() => setStatus(next as Status))}>
      <PageHeader
        title={t("notifications.title")}
        description={t("notifications.subtitle")}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 tablet:w-auto">
            <TabsList aria-label={t("notifications.tabs.label")} className={HEADER_TABS}>
              <TabsTrigger value="all">{t("notifications.tabs.all")}</TabsTrigger>
              <TabsTrigger value="unread">
                {t("notifications.tabs.unread")}
                {unread > 0 && (
                  <Badge variant="count" size="sm" className="tabular-nums">
                    {unread}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
            <Button
              variant="secondary"
              className="w-full tablet:w-auto"
              onClick={() => setPreferences(true)}
            >
              <Settings2 aria-hidden />
              {t("notifications.preferences.open")}
            </Button>
            {announces && (
              <Button className="w-full tablet:w-auto" onClick={() => setComposing(true)}>
                <Megaphone aria-hidden />
                {t("announcements.new")}
              </Button>
            )}
          </div>
        }
      />
      <Card aria-label={t("notifications.title")}>
        <NoticesToolbar
          side={side}
          category={category}
          onCategory={(next) => filter(() => setCategory(next))}
          unread={unread}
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
      <PreferencesDialog open={preferences} onOpenChange={setPreferences} />
      {announces && <ComposeDialog open={composing} onOpenChange={setComposing} />}
    </Tabs>
  );
}
