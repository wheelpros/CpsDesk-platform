import { sql } from "drizzle-orm";
import type { TenantTx } from "../client";

interface Reference extends Record<string, unknown> {
  child: string;
  parent: string;
  /** Deleting the parent deals with the child: it cascades, or lets go of it. */
  yields: boolean;
}

/**
 * The agency-owned tables, each before the ones it refers to. It is read from
 * the database, so a table added later is never forgotten.
 */
export async function deleteOrder(tx: TenantTx): Promise<string[]> {
  const tables = await tx.execute<{ name: string }>(sql`
    select c.relname as name from pg_class c
    join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
    join pg_attribute a on a.attrelid = c.oid and a.attname = 'agency_id' and not a.attisdropped
    where c.relkind = 'r' order by 1`);
  const references = await tx.execute<Reference>(sql`
    select child.relname as child, parent.relname as parent, k.confdeltype in ('c', 'n') as yields
    from pg_constraint k
    join pg_class child on child.oid = k.conrelid
    join pg_class parent on parent.oid = k.confrelid
    where k.contype = 'f' and k.conrelid <> k.confrelid`);
  return sortTables(
    tables.rows.map((row) => row.name),
    references.rows,
  );
}

/** Where tables refer to each other in a circle, it is broken at a reference that yields. */
export function sortTables(tables: string[], references: Reference[]): string[] {
  const left = new Set(tables);
  const sorted: string[] = [];
  const blockers = (table: string) =>
    references.filter((ref) => ref.parent === table && left.has(ref.child));
  while (left.size) {
    const next =
      [...left].find((table) => blockers(table).length === 0) ??
      [...left].find((table) => blockers(table).every((ref) => ref.yields));
    if (!next) throw new Error(`No order deletes these tables: ${[...left].join(", ")}`);
    left.delete(next);
    sorted.push(next);
  }
  return sorted;
}
