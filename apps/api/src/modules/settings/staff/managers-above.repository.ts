import { sql, type TenantTx } from "@cpsdesk/db";

/** Who a person works under, then who that one does, up to the top. */
export async function managersAbove(tx: TenantTx, id: string): Promise<string[]> {
  const { rows } = await tx.execute<{ id: string }>(sql`
    with recursive chain(id, depth) as (
      select reports_to, 1 from users where id = ${id}
      union all
      select u.reports_to, c.depth + 1 from users u join chain c on u.id = c.id
      where c.id is not null and c.depth < 100
    )
    select id from chain where id is not null`);
  return rows.map((row) => row.id);
}
