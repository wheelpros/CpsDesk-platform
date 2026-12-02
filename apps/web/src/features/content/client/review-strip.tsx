import type { ContentCard } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ImageIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { contentPageQuery } from "../content-queries";

/** Posts waiting for the client's answer, first and apart from the rest. Nothing when none wait. */
export function ReviewStrip({ onOpen }: { onOpen: (post: ContentCard) => void }) {
  const { t } = useTranslation();
  const waiting = useQuery(contentPageQuery({ page: 1, sort: "newest", stage: "awaiting" }));
  const posts = waiting.data?.items ?? [];
  if (!posts.length) return null;
  return (
    <section
      aria-labelledby="content-review"
      className="mb-5 grid gap-3 rounded-panel border border-line bg-warn-soft p-4"
    >
      <div className="grid gap-0.5">
        <h2 id="content-review" className="text-[15px] font-bold">
          {t("content.client.review", { count: waiting.data?.total ?? posts.length })}
        </h2>
        <p className="text-[13px] text-ink-muted">{t("content.client.reviewHint")}</p>
      </div>
      <ul className="grid gap-2 tablet:grid-cols-2">
        {posts.map((post) => (
          <li key={post.id}>
            <button
              type="button"
              onClick={() => onOpen(post)}
              className="flex w-full items-center gap-3 rounded-control bg-surface p-2.5 text-start outline-none hover:shadow-card focus-visible:ring-3 focus-visible:ring-focus/30"
            >
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-field text-ink-faint">
                {post.coverUrl ? (
                  <img src={post.coverUrl} alt="" className="size-full object-cover" />
                ) : (
                  <ImageIcon className="size-5" aria-hidden />
                )}
              </span>
              <span className="grid min-w-0 flex-1">
                <bdi className="truncate text-[14px] font-bold">{post.title}</bdi>
                <span className="text-xs text-ink-muted">{t(`content.type.${post.type}`)}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-brand">
                {t("content.client.reviewAction")}
                <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
