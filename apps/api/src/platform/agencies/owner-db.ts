import { createDb, type Db } from "@cpsdesk/db";

/** One short-lived connection as cps_owner, the only role that may create or change agencies. */
export async function withOwnerDb<T>(ownerUrl: string, work: (db: Db) => Promise<T>): Promise<T> {
  const { db, pool } = createDb(ownerUrl, 1);
  try {
    return await work(db);
  } finally {
    await pool.end();
  }
}
