import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type ClientForm } from "@cpsdesk/contracts";
import {
  and,
  clientAccounts,
  count,
  desc,
  eq,
  formResponses,
  forms,
  sql,
  users,
  withTenant,
  type Db,
  type SQL,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { offsetOf } from "../../../core/http/paging";
import { actionsOn } from "../form-rules";
import { authoredBy, clientInScope, listedFor, responseOpenTo } from "../form-scope";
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
          version: forms.version,
          client: { id: clientAccounts.id, name: clientAccounts.name },
          author: { id: users.id, name: users.name },
          submittedBy: formResponses.submittedByName,
          facts: factsFor(viewer),
        })
        .from(forms)
        .innerJoin(clientAccounts, eq(clientAccounts.id, forms.clientAccountId))
        .innerJoin(users, eq(users.id, forms.authorUserId))
        .leftJoin(formResponses, eq(formResponses.formId, forms.id))
        .where(where)
        .orderBy(desc(filter.answered ? forms.statusSince : forms.createdAt), desc(forms.id))
        .limit(PAGE_SIZE)
        .offset(offsetOf(filter.page));
      const [total] = await tx.select({ n: count() }).from(forms).where(where);
      return {
        items: rows.map(({ facts, ...row }) => ({
          ...row,
          since: row.since.toISOString(),
          can: viewer && facts.listed ? actionsOn({ status: row.status, ...facts }, viewer) : null,
        })),
        total: total!.n,
      };
    });
  }
}

/** What the viewer's actions depend on. Nothing holds for someone without Forms. */
function factsFor(viewer: StaffFormsViewer | null) {
  const when = (fact: (viewer: StaffFormsViewer) => SQL<boolean>) =>
    viewer ? fact(viewer) : sql<boolean>`false`;
  return {
    listed: when(listedFor),
    authored: when(authoredBy),
    inScope: when(clientInScope),
    responseOpen: when(responseOpenTo),
  };
}
