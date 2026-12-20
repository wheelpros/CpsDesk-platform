import { and, eq, isNull, notExists, sql } from "drizzle-orm";
import { clientAccounts, clientStaff, signUpRequests, users } from "../schema";
import { withTenant, type Db, type TenantTx } from "../client";
import {
  demoEmail,
  type DemoClientPerson,
  type DemoClient,
  type DemoAgency,
} from "./data/demo-agencies";
import { agencyIdOf } from "./agency-id";

const byEmail = (email: string) => sql`lower(${users.email}) = ${email.toLowerCase()}`;

/**
 * The demo clients, their people and staff teams, and one waiting sign-up.
 * People are matched by email, so an older local database and every
 * Playwright run start from the same picture.
 */
export async function seedClients(db: Db, demo: DemoAgency, passwordHash: string) {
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
          legalName: client.legalName ?? null,
          phone: client.phone ?? null,
          whatsapp: client.whatsapp ?? null,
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
