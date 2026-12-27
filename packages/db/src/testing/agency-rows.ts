import { sql } from "drizzle-orm";
import { withTenant, type Db } from "../client";

/** Every table that holds an agency's rows, by the column all of them carry. */
async function agencyTables(db: Db): Promise<string[]> {
  const found = await db.execute<{ name: string }>(sql`
    select c.table_name as name from information_schema.columns c
    join information_schema.tables t using (table_schema, table_name)
    where c.table_schema = 'public' and c.column_name = 'agency_id' and t.table_type = 'BASE TABLE'
    order by 1`);
  return found.rows.map((row) => row.name);
}

/**
 * A fingerprint of an agency's rows in each table that has any: two equal
 * answers mean nothing in the agency changed, and an empty one that nothing is left.
 */
export async function agencyRows(db: Db, agencyId: string): Promise<Record<string, string>> {
  const tables = await agencyTables(db);
  return withTenant(db, agencyId, async (tx) => {
    const prints: Record<string, string> = {};
    for (const table of tables) {
      const rows = await tx.execute<{ print: string | null }>(sql`
        select md5(string_agg(t::text, '|' order by t::text)) as print
        from ${sql.identifier(table)} t where agency_id = ${agencyId}`);
      if (rows.rows[0]?.print) prints[table] = rows.rows[0].print;
    }
    return prints;
  });
}
