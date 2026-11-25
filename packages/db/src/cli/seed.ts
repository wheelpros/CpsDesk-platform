import { createDb } from "../client";
import { seedDemo } from "../seed/seed";

const url = process.env.DATABASE_OWNER_URL;
if (!url) {
  console.error("DATABASE_OWNER_URL is not set (see .env.example).");
  process.exit(1);
}

const { db, pool } = createDb(url, 1);
try {
  const ids = await seedDemo(db, process.env.SEED_PASSWORD || undefined);
  const made = Object.keys(ids);
  console.log(made.length ? `Seeded: ${made.join(", ")}` : "Demo agencies already exist.");
} finally {
  await pool.end();
}
