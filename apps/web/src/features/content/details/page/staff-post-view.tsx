import type { StaffPost } from "@cpsdesk/contracts";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { mayOpenForm } from "@/features/work-form/own-part/may-open-form";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { DeletePostDialog } from "../delete-post-dialog";
import { PostApproval } from "../post-approval";
import { FactsStrip } from "./facts-strip";
import { EditPostLink, PhoneEditBar, PostMenu } from "./post-actions";
import { PostTab } from "./post-tab";
import type { PostPageTab } from "./post-page-tabs";
import { PostSubtitle } from "./post-subtitle";
import { TeamTab } from "./team-tab";

interface StaffPostViewProps {
  post: StaffPost;
  tab: PostPageTab;
  onTab: (tab: PostPageTab) => void;
}

/** A post for staff: the facts across the top, then the post, the team and the approval in tabs. */
export function StaffPostView({ post, tab, onTab }: StaffPostViewProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const [deleting, setDeleting] = useState(false);
  const canOpenForm = mayOpenForm(post.can);
  // Only a client's post goes for approval, so a public one has no such tab.
  const shown = !post.client && tab === "approval" ? "post" : tab;
  const menu = <PostMenu post={post} onDelete={() => setDeleting(true)} withEdit={isPhone} />;

  return (
    <section className={cn("grid gap-4 wide:gap-5.5", isPhone && canOpenForm && "pb-24")}>
      <PageHeader
        title={post.title}
        description={<PostSubtitle post={post} />}
        back={{ to: "/content", label: t("content.backToContent") }}
        className={cn("mb-0", isPhone && "flex-nowrap")}
        actions={
          isPhone ? (
            menu
          ) : (
            <>
              {canOpenForm && <EditPostLink post={post} />}
              {menu}
            </>
          )
        }
      />
      <FactsStrip post={post} />
      <Tabs
        value={shown}
        onValueChange={(next) => onTab(next as PostPageTab)}
        className="grid gap-4"
      >
        <TabsList
          aria-label={t("content.details.tabs.label")}
          className="max-w-full justify-self-start overflow-x-auto"
        >
          <TabsTrigger value="post">{t("content.details.tabs.post")}</TabsTrigger>
          <TabsTrigger value="team">{t("content.details.tabs.team")}</TabsTrigger>
          {post.client && <TabsTrigger value="approval">{t("approvals.tab")}</TabsTrigger>}
        </TabsList>
        <TabsContent value="post">
          <PostTab post={post} />
        </TabsContent>
        <TabsContent value="team">
          <TeamTab post={post} />
        </TabsContent>
        {post.client && (
          <TabsContent value="approval">
            <Card className="px-4 py-5 tablet:px-6">
              <PostApproval post={post} />
            </Card>
          </TabsContent>
        )}
      </Tabs>
      {isPhone && canOpenForm && <PhoneEditBar post={post} />}
      <DeletePostDialog
        post={post}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => void navigate({ to: "/content" })}
      />
    </section>
  );
}
