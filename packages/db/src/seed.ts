import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { hash } from "@node-rs/argon2";
import { eq } from "drizzle-orm";
import { agencies, agencyLogos, clientAccounts, users, USER_ROLES } from "./schema";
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
    // The original portal's navy, with a logo for each theme.
    brandColor: null,
    logos: { light: "acme-logo.png", dark: "acme-logo-dark.png" },
    clients: ["Northwind Trading", "Blue Dune Cafe"],
    people: [
      { role: "director", name: "Acme Director" },
      { role: "account_manager", name: "Sara Account Manager" },
      { role: "super_admin", name: "Omar Super Admin" },
      { role: "admin", name: "Lina Admin" },
      { role: "client", name: "Northwind Owner" },
    ] satisfies DemoPerson[],
    // Invited but not yet signed up: no password until they accept.
    invitee: { role: "admin" as const, name: "Nadia New Hire" },
  },
  {
    subdomain: "beta",
    name: "Beta Studio",
    nameAr: "استوديو بيتا",
    defaultLocale: "ar" as const,
    // Its own colour and no logo, so the name stands in for one.
    brandColor: "#0f766e",
    logos: {},
    clients: ["مطاعم الواحة", "Falcon Logistics"],
    people: [
      { role: "director", name: "مدير بيتا" },
      { role: "account_manager", name: "مديرة الحسابات" },
      { role: "super_admin", name: "المشرف العام" },
      { role: "admin", name: "المسؤول" },
      { role: "client", name: "صاحب مطاعم الواحة" },
    ] satisfies DemoPerson[],
    invitee: { role: "admin" as const, name: "نادية الموظفة الجديدة" },
  },
];

/** new-hire@acme.test: the demo person with a pending invitation. */
export const inviteeEmail = (subdomain: string) => `new-hire@${subdomain}.test`;

/** director@acme.test, account-manager@acme.test, client@acme.test, ... */
export const demoEmail = (role: DemoPerson["role"], subdomain: string) =>
  `${role.replaceAll("_", "-")}@${subdomain}.test`;

type DemoAgency = (typeof demoAgencies)[number];

/** Inserts the demo agencies. Run as cps_owner; idempotent on subdomain, and branding is refreshed. */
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
    await seedBranding(db, a);
    await seedInvitee(db, a);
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

const assetUrl = (file: string) => new URL(`../assets/${file}`, import.meta.url);

/** The demo colour and logos, written every run so an older local database picks them up. */
async function seedBranding(db: Db, demo: DemoAgency) {
  const [agency] = await db
    .update(agencies)
    .set({ brandColor: demo.brandColor })
    .where(eq(agencies.subdomain, demo.subdomain))
    .returning({ id: agencies.id });
  await withTenant(db, agency!.id, async (tx) => {
    for (const [variant, file] of Object.entries(demo.logos) as ["light" | "dark", string][]) {
      const content = await readFile(assetUrl(file));
      const logo = {
        contentType: "image/png" as const,
        content,
        sha256: createHash("sha256").update(content).digest("hex"),
      };
      await tx
        .insert(agencyLogos)
        .values({ agencyId: agency!.id, variant, ...logo })
        .onConflictDoUpdate({ target: [agencyLogos.agencyId, agencyLogos.variant], set: logo });
    }
  });
}

/** The invitee starts every run without a password, so the invitation can be accepted again. */
async function seedInvitee(db: Db, demo: DemoAgency) {
  const [agency] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.subdomain, demo.subdomain));
  await withTenant(db, agency!.id, async (tx) => {
    const person = {
      kind: "staff" as const,
      role: demo.invitee.role,
      name: demo.invitee.name,
      passwordHash: null,
      passwordChangedAt: null,
    };
    const email = inviteeEmail(demo.subdomain);
    const updated = await tx
      .update(users)
      .set(person)
      .where(eq(users.email, email))
      .returning({ id: users.id });
    if (!updated.length) await tx.insert(users).values({ agencyId: agency!.id, email, ...person });
  });
}
