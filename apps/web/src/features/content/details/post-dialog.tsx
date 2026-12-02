import type { Post } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/shared/ui/dialog";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Skeleton } from "@/shared/ui/skeleton";
import { postQuery } from "../content-queries";
import { ClientAnswer } from "./client-answer";
import { DeletePostDialog } from "./delete-post-dialog";
import { PostContent } from "./post-content";
import { StaffApproval } from "./staff-approval";
import { TeamPart } from "./team-part";

interface PostDialogProps {
  /** The post to show; none keeps the dialog closed. */
  postId: string | null;
  onClose: () => void;
}

/** One post: what the client sees, then for staff the approval and the team's part. */
export function PostDialog({ postId, onClose }: PostDialogProps) {
  const { t } = useTranslation();
  const post = useQuery({ ...postQuery(postId ?? ""), enabled: Boolean(postId) });
  return (
    <Dialog open={postId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        closeLabel={t("shared.close")}
        className="max-w-[min(46rem,calc(100%-2rem))] gap-5"
        aria-describedby={undefined}
      >
        {post.isPending && (
          <>
            <DialogTitle className="sr-only">{t("content.details.loading")}</DialogTitle>
            <Skeleton className="h-72" />
          </>
        )}
        {post.isError && (
          <>
            <DialogTitle className="sr-only">{t("content.details.title")}</DialogTitle>
            <LoadFailure error={post.error} />
          </>
        )}
        {post.data && <PostView post={post.data} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function PostView({ post, onClose }: { post: Post; onClose: () => void }) {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <div className="grid gap-1 pe-8">
        <DialogTitle className="text-[18px]">
          <bdi>{post.title}</bdi>
        </DialogTitle>
        <DialogDescription className="sr-only">{t("content.details.title")}</DialogDescription>
      </div>
      {post.view === "client" && <ClientAnswer post={post} />}
      <PostContent post={post} />
      {post.view === "staff" && (
        <>
          <StaffApproval post={post} />
          <TeamPart post={post} />
          {(post.can.edit || post.can.manage) && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              {post.can.manage ? (
                <Button variant="ghost" className="text-danger" onClick={() => setDeleting(true)}>
                  <Trash2 aria-hidden />
                  {t("content.delete.action")}
                </Button>
              ) : (
                <span />
              )}
              {post.can.edit && (
                <Link to="/content/$id/edit" params={{ id: post.id }} className={buttonVariants()}>
                  <Pencil aria-hidden />
                  {t("content.details.edit")}
                </Link>
              )}
            </div>
          )}
          <DeletePostDialog
            post={post}
            open={deleting}
            onOpenChange={setDeleting}
            onDeleted={onClose}
          />
        </>
      )}
    </>
  );
}
