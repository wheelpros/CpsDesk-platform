import { eq, users, withTenant, type Db } from "@cpsdesk/db";

/** Makes this person someone who joined through Google and never chose a password. */
export async function joinedThroughGoogle(db: Db, agencyId: string, email: string): Promise<void> {
  await withTenant(db, agencyId, (tx) =>
    tx
      .update(users)
      .set({ passwordHash: null, googleSubject: `google-${email}` })
      .where(eq(users.email, email)),
  );
}
