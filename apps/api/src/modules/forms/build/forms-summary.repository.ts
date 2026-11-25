import { FORM_STATUSES, type FormStatusCounts } from "@cpsdesk/contracts";
import { and, asc, clientAccounts, count, eq, forms, type SQL, type TenantTx } from "@cpsdesk/db";
import type { NamedRow } from "./forms.repository";

export async function countsOf(tx: TenantTx, where: SQL | undefined): Promise<FormStatusCounts> {
  const rows = await tx
    .select({ status: forms.status, n: count() })
    .from(forms)
    .where(where)
    .groupBy(forms.status);
  const counts = Object.fromEntries(FORM_STATUSES.map((status) => [status, 0]));
  return {
    ...counts,
    ...Object.fromEntries(rows.map((row) => [row.status, row.n])),
  } as FormStatusCounts;
}

export async function longestInReview(tx: TenantTx, where: SQL | undefined) {
  const [row] = await tx
    .select({
      id: forms.id,
      title: forms.title,
      clientName: clientAccounts.name,
      since: forms.statusSince,
    })
    .from(forms)
    .innerJoin(clientAccounts, eq(clientAccounts.id, forms.clientAccountId))
    .where(and(where, eq(forms.status, "review")))
    .orderBy(asc(forms.statusSince), asc(forms.id))
    .limit(1);
  return row ? { ...row, since: row.since.toISOString() } : null;
}

export async function clientsListed(tx: TenantTx, listed: SQL): Promise<NamedRow[]> {
  return tx
    .selectDistinct({
      id: clientAccounts.id,
      name: clientAccounts.name,
    })
    .from(forms)
    .innerJoin(clientAccounts, eq(clientAccounts.id, forms.clientAccountId))
    .where(listed)
    .orderBy(asc(clientAccounts.name), asc(clientAccounts.id));
}
