import type { Post } from "@cpsdesk/contracts";
import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { FileList } from "@/shared/ui/file-list";
import { DetailFact, DetailPanel } from "@/shared/ui/detail-panel";
import { PostGallery } from "../../shape/post-gallery";
import { ShapeLayout } from "../../shape/shape-layout";
import { PostBrief } from "./post-brief";
import { PostWords } from "./post-words";

/** What the client sees of a post: pictures and words, then its facts and files. Staff also get the brief. */
export function PostTab({ post }: { post: Post }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 wide:grid-cols-[minmax(0,1fr)_20rem] wide:gap-5.5">
      <Card
        aria-label={t("content.details.tabs.post")}
        className="grid gap-4 px-4 py-5 tablet:px-6"
      >
        {post.images.length > 0 ? (
          <ShapeLayout
            shape={post.shape}
            pictures={<PostGallery images={post.images} shape={post.shape} />}
            words={<PostWords post={post} />}
          />
        ) : (
          <PostWords post={post} />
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
        {post.view === "staff" && <PostBrief post={post} />}
        {post.clientFiles.length > 0 && (
          <DetailPanel id="post-client-files" title={t("content.details.files")}>
            <FileList files={post.clientFiles} empty="" />
          </DetailPanel>
        )}
      </div>
    </div>
  );
}
