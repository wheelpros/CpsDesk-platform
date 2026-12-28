import { Inject, Injectable } from "@nestjs/common";
import { demoCopies, eq, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { CountedDemoChange } from "./demo-rules";

/** What a visitor has added and deleted, on their copy's own row. */
@Injectable()
export class DemoCountsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Adds one, unless that would pass the limit. One statement, so two at once can't both get the last. */
  async addOne(copyId: string, change: CountedDemoChange, limit: number): Promise<boolean> {
    const rows = await this.change(copyId, change, 1, sql`${countOf(change)} < ${limit}`);
    return rows.length > 0;
  }

  async takeOneBack(copyId: string, change: CountedDemoChange): Promise<void> {
    await this.change(copyId, change, -1, sql`${countOf(change)} > 0`);
  }

  private change(
    copyId: string,
    change: CountedDemoChange,
    by: 1 | -1,
    condition: ReturnType<typeof sql>,
  ) {
    const column = demoCopies[change.count];
    return withTenant(this.db, copyId, (tx) =>
      tx
        .update(demoCopies)
        .set({
          [change.count]: sql`jsonb_set(${column}, array[${change.counter}]::text[], to_jsonb(${countOf(change)} + ${by}::int))`,
        })
        .where(sql`${eq(demoCopies.agencyId, copyId)} and ${condition}`)
        .returning({ id: demoCopies.id }),
    );
  }
}

const countOf = ({ count, counter }: CountedDemoChange) =>
  sql`coalesce((${demoCopies[count]} ->> ${counter}::text)::int, 0)`;
