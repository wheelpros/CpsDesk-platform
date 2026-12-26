import { contentPosts, eq, sql, type TenantTx } from "@cpsdesk/db";
import { postIsLive } from "../content-scope";

/**
 * Once a client was asked to approve a post, its rounds hold their names and
 * comments, so it can't move to anyone else. Nor can one its client sees now.
 * A live public post may still be narrowed to one client.
 */
export async function isClientLocked(tx: TenantTx, postId: string): Promise<boolean> {
  const [row] = await tx
    .select({
      locked: sql<boolean>`(
        exists (select 1 from content_approval_rounds r where r.post_id = "content_posts"."id")
        or ("content_posts"."client_account_id" is not null and ${postIsLive}))`,
    })
    .from(contentPosts)
    .where(eq(contentPosts.id, postId));
  return Boolean(row?.locked);
}
