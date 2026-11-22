import { hash } from "@node-rs/argon2";
import { agencies, clientAccounts, users, USER_ROLES } from "./schema";
import { withTenant, type Db } from "./client";

/** Development and test only. Never used outside a seeded local or test database. */
export const DEMO_PASSWORD = "demo-password-1";

type DemoPerson = {
  role: (typeof USER_ROLES)[number] | "client";
  name: string;
};

/**
 * Two demo agencies, so the isolation boundary is visible from day one. Each
 * has one person per role; their email comes from demoEmail().
 */
export const demoAgencies = [
  {
    subdomain: "acme",
    name: "Acme Agency",
    nameAr: "وكالة أكمي",
    defaultLocale: "en" as const,
    clients: ["Northwind Trading", "Blue Dune Cafe"],
    people: [
      { role: "director", name: "Acme Director" },
      { role: "account_manager", name: "Sara Account Manager" },
      { role: "super_admin", name: "Omar Super Admin" },
      { role: "admin", name: "Lina Admin" },
      { role: "client", name: "Northwind Owner" },
    ] satisfies DemoPerson[],
  },
  {
    subdomain: "beta",
    name: "Beta Studio",
    nameAr: "استوديو بيتا",
    defaultLocale: "ar" as const,
    clients: ["مطاعم الواحة", "Falcon Logistics"],
    people: [
      { role: "director", name: "مدير بيتا" },
      { role: "account_manager", name: "مديرة الحسابات" },
      { role: "super_admin", name: "المشرف العام" },
      { role: "admin", name: "المسؤول" },
      { role: "client", name: "صاحب مطاعم الواحة" },
    ] satisfies DemoPerson[],
  },
];

/** director@acme.test, account-manager@acme.test, client@acme.test, ... */
export const demoEmail = (role: DemoPerson["role"], subdomain: string) =>
  `${role.replaceAll("_", "-")}@${subdomain}.test`;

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
      await tx.insert(users).values(
        a.people.map((person) => ({
          agencyId: row.id,
          kind: person.role === "client" ? ("client" as const) : ("staff" as const),
          role: person.role === "client" ? null : person.role,
          email: demoEmail(person.role, a.subdomain),
          name: person.name,
          passwordHash,
        })),
      );
      await tx.insert(clientAccounts).values(a.clients.map((name) => ({ agencyId: row.id, name })));
    });
  }
  return ids;
}
