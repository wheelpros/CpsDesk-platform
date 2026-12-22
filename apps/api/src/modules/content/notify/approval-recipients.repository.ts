import { Inject, Injectable } from "@nestjs/common";
import {
  clientAccounts,
  contentApprovalRounds,
  contentPosts,
  desc,
  eq,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export interface ApprovalPeople {
  title: string;
  clientOwnerId: string | null;
  authorId: string | null;
  askedById: string | null;
  askedUserId: string | null;
}

/** Who hears about a post's approval: who was asked or else the client's owner, its author and whoever asked. */
@Injectable()
export class ApprovalRecipientsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async of(agencyId: string, postId: string): Promise<ApprovalPeople | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [post] = await tx
        .select({
          title: contentPosts.title,
          authorId: contentPosts.createdBy,
          clientOwnerId: clientAccounts.ownerUserId,
        })
        .from(contentPosts)
        .leftJoin(clientAccounts, eq(clientAccounts.id, contentPosts.clientAccountId))
        .where(eq(contentPosts.id, postId));
      if (!post) return null;
      const [round] = await tx
        .select({
          askedById: contentApprovalRounds.askedBy,
          askedUserId: contentApprovalRounds.askedUserId,
        })
        .from(contentApprovalRounds)
        .where(eq(contentApprovalRounds.postId, postId))
        .orderBy(desc(contentApprovalRounds.askedAt))
        .limit(1);
      return {
        ...post,
        askedById: round?.askedById ?? null,
        askedUserId: round?.askedUserId ?? null,
      };
    });
  }
}
