import { afterAll, beforeAll } from "vitest";
import { createDb, type Db } from "../../src/client";
import { seedDemo } from "../../src/seed/seed";
import { startTestDatabase, type TestDatabase } from "../../src/testing";

interface Connection {
  db: Db;
  pool: { end: () => Promise<void> };
}

interface SeededDatabase {
  database: TestDatabase;
  /** The API's role, under row-level security. */
  app: Connection;
  /** The migration role. */
  owner: Connection;
  /** The demo agencies' ids. */
  acme: string;
  beta: string;
}

/** A seeded database for one test file. Read its fields inside tests: they are set before the first. */
export function seededDatabase(folder?: string): SeededDatabase {
  const seeded = {} as SeededDatabase;

  beforeAll(async () => {
    seeded.database = await startTestDatabase(folder);
    seeded.owner = createDb(seeded.database.ownerUrl, 2);
    seeded.app = createDb(seeded.database.appUrl, 4);
    const ids = await seedDemo(seeded.owner.db);
    seeded.acme = ids.acme!;
    seeded.beta = ids.beta!;
  }, 120_000);

  afterAll(async () => {
    await seeded.app?.pool.end();
    await seeded.owner?.pool.end();
    await seeded.database?.stop();
  });

  return seeded;
}
