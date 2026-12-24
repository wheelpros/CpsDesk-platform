import { useQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { sentAnnouncementsQuery } from "../announcements-api";
import { SentList } from "./sent-list";

/** What the person sent, or for a Director what everyone sent, to correct or take away. */
export function SentAnnouncements() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const sent = useQuery(sentAnnouncementsQuery(page));
  const data = sent.data;
  const isPastEnd = data !== undefined && data.items.length === 0 && data.page > 1;

  // Deleting the last one on a page leaves it empty.
  useEffect(() => {
    if (isPastEnd) setPage((current) => Math.max(1, current - 1));
  }, [isPastEnd]);

  return (
    <Card aria-label={t("announcements.sent.label")}>
      {sent.isError && !data ? (
        <LoadFailure error={sent.error} />
      ) : !data || isPastEnd ? (
        <LoadingRows rows={5} />
      ) : data.items.length === 0 ? (
        <NothingSent />
      ) : (
        <>
          <SentList items={data.items} />
          <ListPager
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={setPage}
            label={t("announcements.sent.label")}
          />
        </>
      )}
    </Card>
  );
}

function NothingSent() {
  const { t } = useTranslation();
  return (
    <div className="grid justify-items-center gap-2 px-6 py-14 text-center">
      <span className="mb-1 grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
        <Megaphone className="size-5.5" aria-hidden />
      </span>
      <h2 className="text-base font-bold">{t("announcements.sent.empty.title")}</h2>
      <p className="max-w-sm text-ink-muted">{t("announcements.sent.empty.body")}</p>
    </div>
  );
}
