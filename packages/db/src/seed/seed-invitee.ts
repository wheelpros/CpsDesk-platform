import { eq } from "drizzle-orm";
import { users } from "../schema";
import { withTenant, type Db } from "../client";
import { inviteeEmail, type DemoAgency } from "./data/demo-agencies";
import { agencyIdOf } from "./agency-id";

/** The invitee starts every run as if they had never signed in, so the invitation can be accepted again. */
export async function seedInvitee(db: Db, demo: DemoAgency) {
  const agencyId = await agencyIdOf(db, demo.subdomain);
  await withTenant(db, agencyId, async (tx) => {
    const person = {
      kind: "staff" as const,
      role: demo.invitee.role,
      name: demo.invitee.name,
      passwordHash: null,
      passwordChangedAt: null,
      googleSubject: null,
      lastSignInAt: null,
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
