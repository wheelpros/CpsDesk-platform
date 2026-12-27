import { eq } from "drizzle-orm";
import { users } from "../../schema";
import { withTenant, type Db } from "../../client";
import { inviteeEmail } from "../data/demo-agencies";
import type { AgencySample } from "./fill-agency";

/** The invitee starts every run as if they had never signed in, so the invitation can be accepted again. */
export async function seedInvitee(db: Db, agencyId: string, { cast, mailDomain }: AgencySample) {
  await withTenant(db, agencyId, async (tx) => {
    const person = {
      kind: "staff" as const,
      role: cast.invitee.role,
      name: cast.invitee.name,
      passwordHash: null,
      passwordChangedAt: null,
      googleSubject: null,
      lastSignInAt: null,
    };
    const email = inviteeEmail(mailDomain);
    const updated = await tx
      .update(users)
      .set(person)
      .where(eq(users.email, email))
      .returning({ id: users.id });
    if (!updated.length) await tx.insert(users).values({ agencyId, email, ...person });
  });
}
