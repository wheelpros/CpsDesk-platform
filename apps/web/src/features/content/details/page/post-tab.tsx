import type { Post } from "@cpsdesk/contracts";
import { ExternalLink, Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { FileList } from "@/shared/ui/file-list";
import { PictureGrid } from "@/shared/ui/lightbox";
import { DetailFact, DetailPanel } from "@/shared/ui/detail-panel";

/** What the client sees of a post, the same for staff and client: pictures and words, then its facts and files. */
export function PostTab({ post }: { post: Post }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 wide:grid-cols-[minmax(0,1fr)_20rem] wide:gap-5.5">
      <Card
        aria-label={t("content.details.tabs.post")}
        className="grid gap-4 px-4 py-5 tablet:px-6"
      >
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
      </Card>
      <div className="grid content-start gap-4 wide:gap-5.5">
        <DetailPanel id="post-about" title={t("content.details.about")}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
            <DetailFact label={t("content.form.client")}>
              {post.client ? (
                <bdi>{post.client.name}</bdi>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Globe className="size-3.5" aria-hidden />
                  {t("content.public")}
                </span>
              )}
            </DetailFact>
            <DetailFact label={t("content.form.type")}>{t(`content.type.${post.type}`)}</DetailFact>
            <DetailFact label={t("content.form.platform")}>
              {post.platform ? <bdi>{post.platform}</bdi> : "—"}
            </DetailFact>
            <DetailFact label={t("content.form.shape")}>
              {t(`content.shape.${post.shape}`)}
            </DetailFact>
          </dl>
        </DetailPanel>
        {post.clientFiles.length > 0 && (
          <DetailPanel id="post-client-files" title={t("content.details.files")}>
            <FileList files={post.clientFiles} empty="" />
          </DetailPanel>
        )}
      </div>
    </div>
  );
}
