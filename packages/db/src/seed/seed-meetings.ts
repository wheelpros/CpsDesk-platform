import { and, eq, sql } from "drizzle-orm";
import { clientAccounts, meetings, staffAvailability, users, type WeeklyHours } from "../schema";
import { withTenant, type Db, type TenantTx } from "../client";

const WORK_WEEK: Record<string, WeeklyHours> = {
  acme: {
    mon: [["09:00", "17:00"]],
    tue: [["09:00", "17:00"]],
    wed: [["09:00", "17:00"]],
    thu: [["09:00", "17:00"]],
    fri: [["09:00", "13:00"]],
    sat: [],
    sun: [],
  },
  // The Gulf week: Sunday to Thursday.
  beta: {
    sun: [["09:00", "17:00"]],
    mon: [["09:00", "17:00"]],
    tue: [["09:00", "17:00"]],
    wed: [["09:00", "17:00"]],
    thu: [["09:00", "17:00"]],
    fri: [],
    sat: [],
  },
};

const ZONE: Record<string, string> = { acme: "Europe/London", beta: "Asia/Riyadh" };

const TOPICS: Record<string, string[]> = {
  acme: ["Q1 campaign kickoff", "Website copy review", "Ad budget sign-off", "New season offers"],
  beta: [
    "انطلاق حملة الربع الأول",
    "مراجعة نصوص الموقع",
    "اعتماد ميزانية الإعلانات",
    "عروض الموسم الجديد",
  ],
};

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
export async function seedMeetings(db: Db, agencyId: string, subdomain: string) {
  const hours = WORK_WEEK[subdomain];
  const topics = TOPICS[subdomain];
  const zone = ZONE[subdomain];
  if (!hours || !topics || !zone) return;
  await withTenant(db, agencyId, async (tx) => {
    const manager = await staffByEmail(tx, `account-manager@${subdomain}.test`);
    if (!manager) return;
    await tx
      .insert(staffAvailability)
      .values({ agencyId, userId: manager, timeZone: zone, weekly: hours })
      .onConflictDoNothing();

    const [existing] = await tx.select({ n: sql<number>`count(*)::int` }).from(meetings);
    if ((existing?.n ?? 0) > 0) return;

    const accounts = await tx
      .select({ id: clientAccounts.id, owner: clientAccounts.ownerUserId })
      .from(clientAccounts)
      .orderBy(clientAccounts.createdAt);
    const [first, second] = accounts;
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
        topic: topics[0]!,
        startsAt: daysFromNow(2, 9),
        status: "confirmed",
      },
      {
        ...base,
        clientAccountId: first.id,
        requestedBy: "client",
        source: "request",
        requestedByUserId: first.owner,
        topic: topics[1]!,
        notes: subdomain === "beta" ? "الصفحة الرئيسية وصفحة من نحن." : "Homepage and About page.",
        startsAt: daysFromNow(3, 12),
      },
      {
        ...base,
        clientAccountId: first.id,
        hostUserId: manager,
        requestedBy: "staff",
        source: "proposal",
        requestedByUserId: manager,
        topic: topics[2]!,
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
              topic: topics[3]!,
              startsAt: daysFromNow(5, 14),
            },
          ]
        : []),
    ]);
  });
}

async function staffByEmail(tx: TenantTx, email: string): Promise<string | undefined> {
  const [row] = await tx
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.kind, "staff"), sql`lower(${users.email}) = ${email}`));
  return row?.id;
}
