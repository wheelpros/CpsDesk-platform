import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type ContentListQuery, type ContentStage } from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  contentFiles,
  contentPosts,
  count,
  desc,
  eq,
  sql,
  users,
  withTenant,
  type Db,
  type SQL,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { isOnClientTeam, isOnPost, postScope, postStage } from "../content-scope";
import type { ContentViewer } from "../content-viewer";
import { CARD_ORDER, cardsWhere, filtersOf, toCard } from "./post-cards.repository";
import type { RoundRow } from "../../approvals/approval-round";
import { isClientLocked } from "./post-client-lock.repository";
import { roundsOf } from "./post-rounds.repository";
import { teammatesOf, type PostTeammateRow } from "./post-teammates.repository";

export type PostRow = typeof contentPosts.$inferSelect;
export type ContentFileRow = typeof contentFiles.$inferSelect;

export interface PostRecord {
  post: PostRow;
  stage: ContentStage;
  clientName: string | null;
  author: string | null;
  isOnPost: boolean;
  isOnClientTeam: boolean;
  clientLocked: boolean;
  files: ContentFileRow[];
  teammates: PostTeammateRow[];
  rounds: RoundRow[];
}

/** content_posts with what their cards and pages show. Every query runs inside the agency's transaction. */
@Injectable()
export class PostsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, viewer: ContentViewer, query: ContentListQuery) {
    const visible = postScope(viewer);
    const where = and(visible, ...filtersOf(query, viewer.id));
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await cardsWhere(tx, viewer.id, where)
        .orderBy(...CARD_ORDER[query.sort], desc(contentPosts.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx.select({ n: count() }).from(contentPosts).where(where);
      const [awaiting] = await tx
        .select({ n: count() })
        .from(contentPosts)
        .where(and(visible, eq(contentPosts.approval, "pending")));
      return { rows: rows.map(toCard), total: total!.n, awaiting: awaiting!.n };
    });
  }

  /** Cards matching a condition of the caller's, newest first: the client profile's lists. */
  async cards(agencyId: string, viewerId: string, where: SQL, page?: number) {
    return withTenant(this.db, agencyId, async (tx) => {
      const query = cardsWhere(tx, viewerId, where).orderBy(
        sql`coalesce("content_posts"."date", "content_posts"."created_at"::date) desc`,
        desc(contentPosts.id),
      );
      const rows = page ? await query.limit(PAGE_SIZE).offset(offsetOf(page)) : await query;
      const [total] = await tx.select({ n: count() }).from(contentPosts).where(where);
      return { rows: rows.map(toCard), total: total!.n };
    });
  }

  async find(agencyId: string, viewer: ContentViewer, id: string): Promise<PostRecord | null> {
    const me = viewer.id;
    return withTenant(this.db, agencyId, async (tx) => {
      const [found] = await tx
        .select({
          post: contentPosts,
          stage: postStage,
          clientName: clientAccounts.name,
          author: users.name,
          isOnPost: isOnPost(me),
          isOnClientTeam: isOnClientTeam(me),
        })
        .from(contentPosts)
        .leftJoin(clientAccounts, eq(clientAccounts.id, contentPosts.clientAccountId))
        .leftJoin(users, eq(users.id, contentPosts.createdBy))
        .where(and(eq(contentPosts.id, id), postScope(viewer)));
      if (!found) return null;
      return {
        ...found,
        clientLocked: await isClientLocked(tx, id),
        files: await tx
          .select()
          .from(contentFiles)
          .where(eq(contentFiles.postId, id))
          .orderBy(asc(contentFiles.position), asc(contentFiles.createdAt), asc(contentFiles.id)),
        teammates: await teammatesOf(tx, id),
        rounds: await roundsOf(tx, id),
      };
    });
  }
}
