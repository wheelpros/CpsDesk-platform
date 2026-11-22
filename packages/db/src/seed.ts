import { hash } from "@node-rs/argon2";
import { agencies, clientAccounts, users } from "./schema";
import { withTenant, type Db } from "./client";

/** Development and test only. Never used outside a seeded local or test database. */
export const DEMO_PASSWORD = "demo-password-1";

/** Two demo agencies, so the isolation boundary is visible from day one. */
export const demoAgencies = [
  {
    subdomain: "acme",
    name: "Acme Agency",
    nameAr: "وكالة أكمي",
    defaultLocale: "en" as const,
    clients: ["Northwind Trading", "Blue Dune Cafe"],
    staff: { email: "director@acme.test", name: "Acme Director" },
  },
  {
    subdomain: "beta",
    name: "Beta Studio",
    nameAr: "استوديو بيتا",
    defaultLocale: "ar" as const,
    clients: ["مطاعم الواحة", "Falcon Logistics"],
    staff: { email: "director@beta.test", name: "مدير بيتا" },
  },
];

/** Inserts the demo agencies. Run as cps_owner; idempotent on subdomain. */
export async function seedDemo(db: Db, password = DEMO_PASSWORD): Promise<Record<string, string>> {
  const ids: Record<string, string> = {};
  const passwordHash = await hash(password);
  for (const a of demoAgencies) {
    const [row] = await db
      .insert(agencies)
      .values({
        subdomain: a.subdomain,
        name: a.name,
        nameAr: a.nameAr,
        defaultLocale: a.defaultLocale,
      })
      .onConflictDoNothing({ target: agencies.subdomain })
      .returning({ id: agencies.id });
    if (!row) continue;
    ids[a.subdomain] = row.id;
    await withTenant(db, row.id, async (tx) => {
      await tx.insert(users).values({ agencyId: row.id, kind: "staff", passwordHash, ...a.staff });
      await tx.insert(clientAccounts).values(a.clients.map((name) => ({ agencyId: row.id, name })));
    });
  }
  return ids;
}
