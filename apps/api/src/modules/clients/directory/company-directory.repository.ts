import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import { and, asc, clientAccounts, count, eq, ilike, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf, type PageRequest } from "../../../core/http/paging";
import { visibleTo, type ClientScope } from "../client-scope";

const company = { id: clientAccounts.id, name: clientAccounts.name };

@Injectable()
export class CompanyDirectoryRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  page(agencyId: string, scope: ClientScope, request: PageRequest) {
    // Matching people would let company-only callers infer contact details.
    const search = request.search && ilike(company.name, containsPattern(request.search));
    const where = and(visibleTo(scope), search || undefined);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select(company)
        .from(clientAccounts)
        .where(where)
        .orderBy(asc(sql`lower(${company.name})`), asc(company.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(request.page));
      const [total] = await tx.select({ n: count() }).from(clientAccounts).where(where);
      return { rows, total: total!.n };
    });
  }

  find(agencyId: string, scope: ClientScope, id: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({ ...company, createdAt: clientAccounts.createdAt })
        .from(clientAccounts)
        .where(and(visibleTo(scope), eq(company.id, id)));
      return row;
    });
  }
}
