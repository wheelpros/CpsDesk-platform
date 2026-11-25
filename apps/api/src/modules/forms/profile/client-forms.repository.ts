import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type ClientForm } from "@cpsdesk/contracts";
import {
  and,
  count,
  desc,
  eq,
  formResponses,
  forms,
  sql,
  users,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { listedFor } from "../form-scope";
import type { StaffFormsViewer } from "../forms-viewer";

export interface ClientFormsFilter {
  page: number;
  /** Only forms the client has answered. */
  answered: boolean;
}

/** One client's forms, whoever built them. */
@Injectable()
export class ClientFormsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(
    agencyId: string,
    clientAccountId: string,
    viewer: StaffFormsViewer | null,
    filter: ClientFormsFilter,
  ): Promise<{ items: ClientForm[]; total: number }> {
    const where = and(
      eq(forms.clientAccountId, clientAccountId),
      filter.answered ? eq(forms.status, "completed") : undefined,
    );
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select({
          id: forms.id,
          title: forms.title,
          status: forms.status,
          since: forms.statusSince,
          author: { id: users.id, name: users.name },
          submittedBy: formResponses.submittedByName,
          canOpen: viewer ? listedFor(viewer) : sql<boolean>`false`,
        })
        .from(forms)
        .innerJoin(users, eq(users.id, forms.authorUserId))
        .leftJoin(formResponses, eq(formResponses.formId, forms.id))
        .where(where)
        .orderBy(desc(filter.answered ? forms.statusSince : forms.createdAt), desc(forms.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(filter.page));
      const [total] = await tx.select({ n: count() }).from(forms).where(where);
      return {
        items: rows.map((row) => ({ ...row, since: row.since.toISOString() })),
        total: total!.n,
      };
    });
  }
}
