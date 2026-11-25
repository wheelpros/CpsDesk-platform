import { Inject, Injectable } from "@nestjs/common";
import { sql, type Db } from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

/** Asks the database for an answer, outside any agency. */
@Injectable()
export class HealthRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async ping(): Promise<void> {
    await this.db.execute(sql`select 1`);
  }
}
