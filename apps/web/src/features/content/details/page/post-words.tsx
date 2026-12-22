import type { Post } from "@cpsdesk/contracts";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

/** The post's caption, and the link that goes with it. */
export function PostWords({ post }: { post: Post }) {
  const { t } = useTranslation();
  return (
    <>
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
    </>
  );
}
