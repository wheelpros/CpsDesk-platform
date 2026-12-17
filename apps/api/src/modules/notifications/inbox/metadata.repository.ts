import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  count,
  desc,
  eq,
  inArray,
  notifications as n,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { noticeCategories, PAGE_SIZE } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";

function recipient(userId: string, announcements: boolean) {
  return and(
    eq(n.userId, userId),
    inArray(
      n.category,
      noticeCategories.filter((category) => announcements || category !== "announcements"),
    ),
  );
}
const unread = sql<boolean>`${n.readAt} is null`;

@Injectable()
export class MetadataRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  page(agencyId: string, userId: string, page: number, announcements: boolean) {
    return withTenant(this.db, agencyId, async (tx) => {
      const where = recipient(userId, announcements);
      const items = await tx
        .select({
          id: n.id,
          category: n.category,
          targetId: n.targetId,
          createdAt: n.createdAt,
          unread,
        })
        .from(n)
        .where(where)
        .orderBy(desc(n.createdAt), desc(n.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(page));
      const [row] = await tx.select({ total: count() }).from(n).where(where);
      return { items, total: row!.total };
    });
  }

  unread(agencyId: string, userId: string, announcements: boolean) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ total: count() })
        .from(n)
        .where(and(recipient(userId, announcements), unread));
      return row!.total;
    });
  }
}
