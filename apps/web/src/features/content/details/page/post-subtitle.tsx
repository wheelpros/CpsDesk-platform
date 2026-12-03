import type { Post } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";

/** Under the title: who the post is for, and where it goes out. */
export function PostSubtitle({ post }: { post: Post }) {
  const { t } = useTranslation();
  return (
    <>
      {post.client ? <bdi>{post.client.name}</bdi> : t("content.public")}
      {post.platform && (
        <>
          {" · "}
          <bdi>{post.platform}</bdi>
        </>
      )}
    </>
  );
}
