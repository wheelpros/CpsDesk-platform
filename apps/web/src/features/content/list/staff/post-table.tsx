import type { ContentCard } from "@cpsdesk/contracts";
import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { ApprovalBadge, StageBadge } from "../../content-labels";
import { PostCover } from "../collection/post-cover";
import { PostWhen } from "../collection/post-facts";
import { PostRowMenu } from "./post-row-menu";

interface PostTableProps {
  posts: readonly ContentCard[];
}

/** The Projects list's layout: a table on wide screens, one card per post on a phone. */
export function PostTable({ posts }: PostTableProps) {
  const isPhone = useIsPhone();
  return isPhone ? <PostCards posts={posts} /> : <PostRows posts={posts} />;
}

function PostRows({ posts }: PostTableProps) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("content.columns.post")}</TableHead>
          <TableHead>{t("content.columns.client")}</TableHead>
          <TableHead>{t("content.columns.type")}</TableHead>
          <TableHead>{t("content.columns.date")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("content.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {posts.map((post) => (
          <TableRow key={post.id}>
            <TableCell>
              <span className="flex items-center gap-3">
                <PostCover post={post} className="size-10 shrink-0 rounded-control" small />
                <span className="grid min-w-0 gap-1">
                  <span className="truncate font-bold">
                    <bdi>{post.title}</bdi>
                  </span>
                  <PostBadges post={post} />
                </span>
              </span>
            </TableCell>
            <TableCell>
              <PostClient post={post} />
            </TableCell>
            <TableCell className="text-ink-muted">{t(`content.type.${post.type}`)}</TableCell>
            <TableCell className="text-ink-muted">
              <PostWhen date={post.date} time={post.time} />
            </TableCell>
            <TableCell>
              <span className="flex items-center justify-end gap-1.5">
                <ViewLink post={post} />
                <PostRowMenu post={post} />
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function PostCards({ posts }: PostTableProps) {
  const { t } = useTranslation();
  return (
    <ul className="grid gap-2.5 px-4 pt-3 pb-4">
      {posts.map((post) => (
        <li key={post.id} className="grid gap-2 rounded-xl border border-line p-3.5">
          <span className="flex items-start gap-3">
            <PostCover post={post} className="size-12 shrink-0 rounded-control" small />
            <span className="grid min-w-0 flex-1 gap-1">
              <span className="text-start text-[15px] font-bold">
                <bdi>{post.title}</bdi>
              </span>
              <span className="text-start text-xs text-ink-muted">
                <PostClient post={post} /> · {t(`content.type.${post.type}`)}
              </span>
            </span>
          </span>
          <PostBadges post={post} />
          <span className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <PostWhen date={post.date} time={post.time} />
            <span className="flex items-center gap-1.5">
              <ViewLink post={post} />
              <PostRowMenu post={post} />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function PostBadges({ post }: { post: ContentCard }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <StageBadge stage={post.stage} size="sm" />
      <ApprovalBadge approval={post.approval} size="sm" />
    </span>
  );
}

function PostClient({ post }: { post: ContentCard }) {
  const { t } = useTranslation();
  if (post.client) return <bdi>{post.client.name}</bdi>;
  return (
    <span className="inline-flex items-center gap-1">
      <Globe className="size-3.5" aria-hidden />
      {t("content.public")}
    </span>
  );
}

function ViewLink({ post }: { post: ContentCard }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/content/$id"
      params={{ id: post.id }}
      className={buttonVariants({ size: "sm" })}
      aria-label={t("content.viewNamed", { name: post.title })}
    >
      {t("content.view")}
    </Link>
  );
}
