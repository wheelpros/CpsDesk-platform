import { Inject, Injectable } from "@nestjs/common";
import { activeAgencyIds, type Db } from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

@Injectable()
export class ActiveAgenciesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  ids(): Promise<string[]> {
    return activeAgencyIds(this.db);
  }
}
