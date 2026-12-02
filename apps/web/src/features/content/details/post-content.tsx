import type { Post } from "@cpsdesk/contracts";
import { ExternalLink, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/dates";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";
import { ApprovalBadge, StageBadge } from "../content-labels";

/** What the client sees of a post, the same for staff and client: pictures, words, link, files. */
export function PostContent({ post }: { post: Post }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4">
      <PostFacts post={post} />
      {post.images.length > 0 && (
        <PictureGrid pictures={post.images} label={t("content.details.images")} />
      )}
      {post.caption ? (
        <div
          className="rich-text text-[14px] leading-relaxed"
          // Sanitised by the API on the way in; this is that stored markup.
          dangerouslySetInnerHTML={{ __html: post.caption }}
        />
      ) : (
        <p className="text-[13px] text-ink-muted">{t("content.details.noCaption")}</p>
      )}
      {post.link && (
        <a
          href={post.link}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex max-w-full items-center gap-1.5 text-[13px] font-bold text-brand underline"
        >
          <ExternalLink className="size-4 shrink-0" aria-hidden />
          <span dir="ltr" className="truncate">
            {post.link}
          </span>
        </a>
      )}
      {post.clientFiles.length > 0 && (
        <section aria-labelledby="post-client-files" className="grid gap-2">
          <h3 id="post-client-files" className="text-[13px] font-bold">
            {t("content.details.files")}
          </h3>
          <FileList files={post.clientFiles} empty="" />
        </section>
      )}
    </div>
  );
}

function PostFacts({ post }: { post: Post }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <StageBadge stage={post.stage} />
        <ApprovalBadge approval={post.approval} />
      </div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-muted">
        {post.client ? (
          <bdi className="font-bold text-ink">{post.client.name}</bdi>
        ) : (
          <span className="inline-flex items-center gap-1 font-bold text-ink">
            <Globe className="size-3.5" aria-hidden />
            {t("content.public")}
          </span>
        )}
        <span aria-hidden>·</span>
        <span>{t(`content.type.${post.type}`)}</span>
        {post.platform && (
          <>
            <span aria-hidden>·</span>
            <bdi>{post.platform}</bdi>
          </>
        )}
        <span aria-hidden>·</span>
        <span>{t(`content.shape.${post.shape}`)}</span>
        {post.date && (
          <>
            <span aria-hidden>·</span>
            <span className="tabular-nums">
              {formatDate(post.date)}
              {post.time && (
                <>
                  {" "}
                  <span dir="ltr">{post.time}</span>
                </>
              )}
            </span>
          </>
        )}
      </p>
    </div>
  );
}
