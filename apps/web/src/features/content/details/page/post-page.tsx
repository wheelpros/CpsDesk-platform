import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AskManagerButton } from "@/features/messages/ask-manager/ask-manager-button";
import { LoadFailure } from "@/shared/ui/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Skeleton } from "@/shared/ui/skeleton";
import { postQuery } from "../../content-queries";
import { ClientAnswer } from "../client-answer";
import { FactsStrip } from "./facts-strip";
import type { PostPageTab } from "./post-page-tabs";
import { PostSubtitle } from "./post-subtitle";
import { PostTab } from "./post-tab";
import { StaffPostView } from "./staff-post-view";

/** One address for both: staff get the whole post in tabs, a client what they see and their answer. */
export function PostPage() {
  const { t } = useTranslation();
  const { id } = useParams({ from: "/app/content/$id" });
  const { tab = "post" } = useSearch({ from: "/app/content/$id" });
  const navigate = useNavigate({ from: "/content/$id" });
  const post = useQuery(postQuery(id));
  const back = { to: "/content" as const, label: t("content.backToContent") };
  const setTab = (next: PostPageTab) =>
    void navigate({ search: { tab: next === "post" ? undefined : next }, replace: true });

  if (post.data?.view === "staff") {
    return <StaffPostView post={post.data} tab={tab} onTab={setTab} />;
  }
  return (
    <section className="grid gap-4 wide:gap-5.5">
      <PageHeader
        title={post.data?.title ?? t("content.details.title")}
        description={post.data && <PostSubtitle post={post.data} />}
        back={back}
        actions={
          post.data && (
            <AskManagerButton
              link={{ type: "post", id, projectId: null, title: post.data.title }}
            />
          )
        }
        className="mb-0"
      />
      {post.data?.view === "client" && (
        <>
          <ClientAnswer post={post.data} />
          <FactsStrip post={post.data} />
          <PostTab post={post.data} />
        </>
      )}
      {post.isPending && <Skeleton className="h-72 rounded-panel" />}
      {post.isError && <LoadFailure error={post.error} />}
    </section>
  );
}
