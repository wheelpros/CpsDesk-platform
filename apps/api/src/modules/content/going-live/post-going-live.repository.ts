import { Inject, Injectable } from "@nestjs/common";
import {
  activeAgencyIds,
  and,
  contentPosts,
  eq,
  isNotNull,
  isNull,
  sql,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { Waiting } from "../../../core/jobs/going-live-schedule";
import { postGoesLiveAt } from "../content-scope";
import { claimPostNotice } from "./post-notice.repository";

/** Clients' posts waiting for their time, whose client hasn't been told yet. */
@Injectable()
export class PostGoingLiveRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  agencyIds(): Promise<string[]> {
    return activeAgencyIds(this.db);
  }

  async waiting(agencyId: string, from: Date, to: Date, id?: string): Promise<Waiting[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: contentPosts.id,
          goesLiveAt: sql`${postGoesLiveAt}`.mapWith(contentPosts.createdAt),
        })
        .from(contentPosts)
        .where(
          and(
            id ? eq(contentPosts.id, id) : undefined,
            eq(contentPosts.status, "published"),
            isNotNull(contentPosts.clientAccountId),
            isNull(contentPosts.clientNotifiedAt),
            sql`${postGoesLiveAt} between ${from} and ${to}`,
          ),
        ),
    );
    return rows as Waiting[];
  }

  claim(agencyId: string, postId: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, (tx) => claimPostNotice(tx, agencyId, postId, actor));
  }
}
