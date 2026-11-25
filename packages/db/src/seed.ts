import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { hash } from "@node-rs/argon2";
import { and, eq, isNull, notExists, sql } from "drizzle-orm";
import {
  agencies,
  agencyLogos,
  clientAccounts,
  clientStaff,
  signUpRequests,
  users,
  USER_ROLES,
} from "./schema";
import { withTenant, type Db, type TenantTx } from "./client";
import { seedDashboard } from "./seed-dashboard";
import { seedMeetings } from "./seed-meetings";
import { seedProjects } from "./seed-projects";

/** Development and test only. Never used outside a seeded local or test database. */
export const DEMO_PASSWORD = "demo-password-1";

type StaffRoleName = (typeof USER_ROLES)[number];

type DemoPerson = {
  role: StaffRoleName | "client";
  name: string;
};

type DemoClientPerson = { name: string; email: string; phone?: string; whatsapp?: string };

type DemoClient = {
  name: string;
  website?: string;
  description?: string;
  owner: DemoClientPerson;
  teammates: DemoClientPerson[];
  /** Staff on the client's team, by demo role. */
  team: StaffRoleName[];
};

/**
 * Two demo agencies, so the isolation boundary is visible from day one. Each
 * has one staff member per role (their email comes from demoEmail()) and two
 * client companies; client@<agency>.test owns the first.
 */
export const demoAgencies = [
  {
    subdomain: "acme",
    name: "Acme Agency",
    nameAr: "وكالة أكمي",
    defaultLocale: "en" as const,
    timeZone: "Europe/London",
    // The original portal's navy, with a logo for each theme.
    brandColor: null,
    logos: { light: "acme-logo.png", dark: "acme-logo-dark.png" },
    people: [
      { role: "director", name: "Acme Director" },
      { role: "account_manager", name: "Sara Account Manager" },
      { role: "super_admin", name: "Omar Super Admin" },
      { role: "admin", name: "Lina Admin" },
    ] satisfies DemoPerson[],
    clients: [
      {
        name: "Northwind Trading",
        website: "https://northwind.example",
        description: "Office supplies for small businesses.",
        owner: {
          name: "Northwind Owner",
          email: "client@acme.test",
          phone: "+44 20 7946 0000",
          whatsapp: "+44 7700 900000",
        },
        teammates: [{ name: "Nora Teammate", email: "teammate@acme.test" }],
        team: ["account_manager", "super_admin", "admin"],
      },
      {
        name: "Blue Dune Cafe",
        owner: { name: "Blue Dune Owner", email: "blue-dune@acme.test" },
        teammates: [],
        team: [],
      },
    ] satisfies DemoClient[],
    signUp: { name: "Grace Owen", email: "grace@brightpath.test", company: "Brightpath Studio" },
    // Invited but not yet signed up: no password until they accept.
    invitee: { role: "admin" as const, name: "Nadia New Hire" },
  },
  {
    subdomain: "beta",
    name: "Beta Studio",
    nameAr: "استوديو بيتا",
    defaultLocale: "ar" as const,
    timeZone: "Asia/Riyadh",
    // Its own colour and no logo, so the name stands in for one.
    brandColor: "#0f766e",
    logos: {},
    people: [
      { role: "director", name: "مدير بيتا" },
      { role: "account_manager", name: "مديرة الحسابات" },
      { role: "super_admin", name: "المشرف العام" },
      { role: "admin", name: "المسؤول" },
    ] satisfies DemoPerson[],
    clients: [
      {
        name: "مطاعم الواحة",
        owner: { name: "صاحب مطاعم الواحة", email: "client@beta.test" },
        teammates: [],
        team: ["account_manager"],
      },
      {
        name: "Falcon Logistics",
        owner: { name: "Falcon Owner", email: "falcon@beta.test" },
        teammates: [],
        team: [],
      },
    ] satisfies DemoClient[],
    signUp: { name: "هدى علي", email: "huda@oasis-sweets.test", company: "حلويات الواحة" },
    invitee: { role: "admin" as const, name: "نادية الموظفة الجديدة" },
  },
];

/** new-hire@acme.test: the demo person with a pending invitation. */
export const inviteeEmail = (subdomain: string) => `new-hire@${subdomain}.test`;

/** director@acme.test, account-manager@acme.test, client@acme.test (Northwind's owner), ... */
export const demoEmail = (role: DemoPerson["role"], subdomain: string) =>
  `${role.replaceAll("_", "-")}@${subdomain}.test`;

type DemoAgency = (typeof demoAgencies)[number];

/**
 * Inserts the demo agencies. Run as cps_owner; idempotent on subdomain, and
 * branding, clients and the invitee are refreshed every run.
 */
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
        timeZone: a.timeZone,
      })
      .onConflictDoNothing({ target: agencies.subdomain })
      .returning({ id: agencies.id });
    await seedBranding(db, a);
    await seedInvitee(db, a);
    if (row) {
      ids[a.subdomain] = row.id;
      await withTenant(db, row.id, (tx) =>
        tx.insert(users).values(
          a.people.map((person) => ({
            agencyId: row.id,
            kind: "staff" as const,
            role: person.role,
            email: demoEmail(person.role, a.subdomain),
            name: person.name,
            passwordHash,
          })),
        ),
      );
    }
    await seedClients(db, a, passwordHash);
    const agencyId = await agencyIdOf(db, a.subdomain);
    await seedProjects(db, agencyId, a.subdomain);
    await seedDashboard(db, agencyId, a.subdomain);
    await seedMeetings(db, agencyId, a.subdomain);
  }
  return ids;
}

async function agencyIdOf(db: Db, subdomain: string): Promise<string> {
  const [agency] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.subdomain, subdomain));
  return agency!.id;
}

const byEmail = (email: string) => sql`lower(${users.email}) = ${email.toLowerCase()}`;

/**
 * The demo clients, their people and staff teams, and one waiting sign-up.
 * People are matched by email, so an older local database and every
 * Playwright run start from the same picture.
 */
async function seedClients(db: Db, demo: DemoAgency, passwordHash: string) {
  const agencyId = await agencyIdOf(db, demo.subdomain);
  await withTenant(db, agencyId, async (tx) => {
    for (const client of demo.clients as DemoClient[]) {
      const accountId = await demoAccountId(tx, agencyId, client.name);
      for (const person of [client.owner, ...client.teammates]) {
        await placePerson(tx, agencyId, accountId, person, passwordHash);
      }
      const [owner] = await tx
        .select({ id: users.id })
        .from(users)
        .where(byEmail(client.owner.email));
      await tx
        .update(clientAccounts)
        .set({
          ownerUserId: owner!.id,
          website: client.website ?? null,
          description: client.description ?? null,
        })
        .where(eq(clientAccounts.id, accountId));
      for (const role of client.team) {
        const [member] = await tx
          .select({ id: users.id })
          .from(users)
          .where(byEmail(demoEmail(role, demo.subdomain)));
        await tx
          .insert(clientStaff)
          .values({ agencyId, clientAccountId: accountId, userId: member!.id })
          .onConflictDoNothing();
      }
    }

    // Accounts an earlier run or the client_people migration left with nobody on them.
    await tx
      .delete(clientAccounts)
      .where(
        and(
          isNull(clientAccounts.ownerUserId),
          notExists(
            tx
              .select({ id: users.id })
              .from(users)
              .where(eq(users.clientAccountId, clientAccounts.id)),
          ),
        ),
      );

    await tx
      .insert(signUpRequests)
      .values({
        agencyId,
        name: demo.signUp.name,
        email: demo.signUp.email,
        companyName: demo.signUp.company,
        locale: demo.defaultLocale,
        passwordHash,
      })
      .onConflictDoNothing();
  });
}

async function demoAccountId(tx: TenantTx, agencyId: string, name: string): Promise<string> {
  const [found] = await tx
    .select({ id: clientAccounts.id })
    .from(clientAccounts)
    .where(eq(clientAccounts.name, name));
  if (found) return found.id;
  const [made] = await tx
    .insert(clientAccounts)
    .values({ agencyId, name })
    .returning({ id: clientAccounts.id });
  return made!.id;
}

/** Puts a demo client person on their account, moving them off any other they owned. */
async function placePerson(
  tx: TenantTx,
  agencyId: string,
  accountId: string,
  person: DemoClientPerson,
  passwordHash: string,
) {
  const values = {
    kind: "client" as const,
    role: null,
    name: person.name,
    clientAccountId: accountId,
    phone: person.phone ?? null,
    whatsapp: person.whatsapp ?? null,
    passwordHash,
    status: "active" as const,
  };
  const [existing] = await tx.select({ id: users.id }).from(users).where(byEmail(person.email));
  if (!existing) {
    await tx.insert(users).values({ agencyId, email: person.email, ...values });
    return;
  }
  await tx
    .update(clientAccounts)
    .set({ ownerUserId: null })
    .where(eq(clientAccounts.ownerUserId, existing.id));
  await tx.update(users).set(values).where(eq(users.id, existing.id));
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
  const agencyId = await agencyIdOf(db, demo.subdomain);
  await withTenant(db, agencyId, async (tx) => {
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
    if (!updated.length) await tx.insert(users).values({ agencyId, email, ...person });
  });
}
