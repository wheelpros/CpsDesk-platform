import {
  and,
  contentPosts,
  eq,
  isNotNull,
  isNull,
  recordAudit,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import { postIsLive } from "../content-scope";

export async function isPostLive(tx: TenantTx, postId: string): Promise<boolean> {
  const [live] = await tx
    .select({ id: contentPosts.id })
    .from(contentPosts)
    .where(and(eq(contentPosts.id, postId), postIsLive));
  return Boolean(live);
}

/**
 * The client hears about their post once, when it first goes live. The claim
 * is a conditional update in the caller's transaction, so two saves at once
 * can't both announce it. A public post is nobody's in particular: no notice.
 */
export async function claimPostNotice(
  tx: TenantTx,
  agencyId: string,
  postId: string,
  actor: Actor,
): Promise<boolean> {
  const claimed = await tx
    .update(contentPosts)
    .set({ clientNotifiedAt: new Date() })
    .where(
      and(
        eq(contentPosts.id, postId),
        isNull(contentPosts.clientNotifiedAt),
        isNotNull(contentPosts.clientAccountId),
        postIsLive,
      ),
    )
    .returning({ id: contentPosts.id });
  if (!claimed.length) return false;
  await recordAudit(tx, agencyId, actor, {
    action: "content.client_notified",
    targetType: "content_post",
    targetId: postId,
  });
  return true;
}
