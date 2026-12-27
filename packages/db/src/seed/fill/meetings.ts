import { and, eq, sql } from "drizzle-orm";
import { clientAccounts, meetings, staffAvailability, users } from "../../schema";
import { withTenant, type Db, type TenantTx } from "../../client";
import { demoEmail } from "../data/demo-agencies";
import type { AgencySample } from "./fill-agency";

/** A day from today at a whole UTC hour, so the demo stays in the near future whenever it runs. */
function daysFromNow(days: number, hourUtc: number): Date {
  const at = new Date();
  at.setUTCDate(at.getUTCDate() + days);
  at.setUTCHours(hourUtc, 0, 0, 0);
  return at;
}

/**
 * Demo meetings: the Account Manager's hours, then for the first client a
 * confirmed meeting, their own request and one waiting on them, and for the
 * client nobody is assigned to a request only the Director sees. Only on an
 * agency with no meetings yet, so reseeding never piles them up.
 */
export async function seedMeetings(
  db: Db,
  agencyId: string,
  { meetings: demo, mailDomain, cast }: AgencySample,
) {
  if (!demo) return;
  const { zone, week: hours, topics } = demo;
  await withTenant(db, agencyId, async (tx) => {
    const manager = await staffByEmail(tx, demoEmail("account_manager", mailDomain));
    if (!manager) return;
    await tx
      .insert(staffAvailability)
      .values({ agencyId, userId: manager, timeZone: zone, weekly: hours })
      .onConflictDoNothing();

    const [existing] = await tx.select({ n: sql<number>`count(*)::int` }).from(meetings);
    if ((existing?.n ?? 0) > 0) return;

    const [first, second] = await accountsInListedOrder(
      tx,
      cast.clients.map((client) => client.name),
    );
    if (!first?.owner) return;
    const base = { agencyId, timeZone: zone, durationMinutes: 30 };
    await tx.insert(meetings).values([
      {
        ...base,
        clientAccountId: first.id,
        hostUserId: manager,
        requestedBy: "staff",
        source: "direct",
        requestedByUserId: manager,
        topic: topics[0],
        startsAt: daysFromNow(2, 9),
        status: "confirmed",
      },
      {
        ...base,
        clientAccountId: first.id,
        requestedBy: "client",
        source: "request",
        requestedByUserId: first.owner,
        topic: topics[1],
        notes: demo.requestNote,
        startsAt: daysFromNow(3, 12),
      },
      {
        ...base,
        clientAccountId: first.id,
        hostUserId: manager,
        requestedBy: "staff",
        source: "proposal",
        requestedByUserId: manager,
        topic: topics[2],
        startsAt: daysFromNow(4, 11),
      },
      ...(second?.owner
        ? [
            {
              ...base,
              clientAccountId: second.id,
              requestedBy: "client" as const,
              source: "request" as const,
              requestedByUserId: second.owner,
              topic: topics[3],
              startsAt: daysFromNow(5, 14),
            },
          ]
        : []),
    ]);
  });
}

/**
 * The demo's own clients in their listed order, then any others by age. The
 * seed creates its clients in one transaction, so their created_at values tie
 * and can't order them.
 */
async function accountsInListedOrder(tx: TenantTx, clientNames: readonly string[]) {
  const accounts = await tx
    .select({
      id: clientAccounts.id,
      name: clientAccounts.name,
      owner: clientAccounts.ownerUserId,
    })
    .from(clientAccounts)
    .orderBy(clientAccounts.createdAt);
  const position = (name: string) => {
    const index = clientNames.indexOf(name);
    return index === -1 ? clientNames.length : index;
  };
  return accounts.sort((a, b) => position(a.name) - position(b.name));
}

async function staffByEmail(tx: TenantTx, email: string): Promise<string | undefined> {
  const [row] = await tx
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.kind, "staff"), sql`lower(${users.email}) = ${email}`));
  return row?.id;
}
