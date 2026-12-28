import { Inject, Injectable } from "@nestjs/common";
import { canSetContentStatus, postInputState } from "@cpsdesk/contracts";
import {
  and,
  contentFiles,
  contentPosts,
  contentTeammates,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../../core/database/database.module";
import { reviewedPartChanged } from "../../../approvals/approval-flow.repository";
import {
  planOwnPart,
  type OwnPartChange,
  type OwnPartPlan,
  type OwnPartRefusal,
} from "../../../assignments/own-part";
import { ownPartEvents } from "../../../assignments/own-part-events";
import { postApprovalStore } from "../../approval/post-approval-store.repository";
import { postInputLock } from "../../content-rules";
import type { PostRow } from "../posts.repository";

type PostText = "caption" | "link";
export type PostPartChange = OwnPartChange<PostText>;

/** A teammate's own part of a post: the inputs they were given, their progress, estimate and note. */
@Injectable()
export class OwnPartRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Null once saved, or why it wasn't. The post is locked first, like every other save of it. */
  async save(
    agencyId: string,
    postId: string,
    userId: string,
    change: PostPartChange,
    actor: Actor,
  ): Promise<OwnPartRefusal | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [post] = await tx
        .select()
        .from(contentPosts)
        .where(eq(contentPosts.id, postId))
        .for("update");
      const isOwnPart = and(
        eq(contentTeammates.postId, postId),
        eq(contentTeammates.userId, userId),
      );
      const [part] = await tx.select().from(contentTeammates).where(isOwnPart).for("update");
      if (!post || !part) return { refusal: "not_assigned" };
      if (change.status && !canSetContentStatus(part, change.status)) {
        return { refusal: "status_closed" };
      }
      const fileKinds = await fileKindsOf(tx, postId);
      const item = {
        lock: postInputLock(post),
        texts: { caption: post.caption, link: post.link },
        state: ({ caption, link }: Record<PostText, string | null>) =>
          postInputState({ hasCaption: Boolean(caption), hasLink: Boolean(link), fileKinds }),
      };
      const plan = planOwnPart(part, item, change);
      if ("refusal" in plan) return plan;
      await writeTexts(tx, post, plan.texts);
      if (Object.keys(plan.work).length) {
        await tx
          .update(contentTeammates)
          .set({ ...plan.work, updatedAt: new Date() })
          .where(isOwnPart);
      }
      for (const event of ownPartEvents("content", part, plan)) {
        await recordAudit(tx, agencyId, actor, {
          ...event,
          targetType: "content_post",
          targetId: postId,
        });
      }
      return null;
    });
  }
}

async function fileKindsOf(tx: TenantTx, postId: string) {
  const rows = await tx
    .selectDistinct({ kind: contentFiles.purpose })
    .from(contentFiles)
    .where(eq(contentFiles.postId, postId));
  return rows.map((row) => row.kind);
}

/** A new version, so a whole-post save opened before it is told to reload. */
async function writeTexts(
  tx: TenantTx,
  post: PostRow,
  { caption, link }: OwnPartPlan<PostText>["texts"],
) {
  if (caption === undefined && link === undefined) return;
  await tx
    .update(contentPosts)
    .set({
      caption: caption ?? post.caption,
      link: link === undefined ? post.link : link,
      version: post.version + 1,
      lastSaveKey: null,
      updatedAt: new Date(),
    })
    .where(eq(contentPosts.id, post.id));
  await reviewedPartChanged(tx, postApprovalStore, post.id);
}
