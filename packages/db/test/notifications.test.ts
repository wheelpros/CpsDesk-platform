import { describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { withTenant } from "../src/client";
import { announcements, notifications, users } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

async function staffMember(agencyId: string) {
  const [person] = await withTenant(db.owner.db, agencyId, (tx) =>
    tx.select().from(users).where(eq(users.kind, "staff")),
  );
  return person!;
}

function notify(agencyId: string, values: Partial<typeof notifications.$inferInsert>) {
  return withTenant(db.owner.db, agencyId, (tx) =>
    tx
      .insert(notifications)
      .values({
        agencyId,
        userId: "",
        type: "forms.answered",
        category: "forms",
        targetType: "form",
        targetId: crypto.randomUUID(),
        ...values,
      })
      .returning(),
  );
}

describe("notifications", () => {
  it("keep one unread row per group, and a new one once it is read", async () => {
    const person = await staffMember(db.acme);
    const group = { userId: person.id, groupKey: `forms.answered:${crypto.randomUUID()}` };
    const [first] = await notify(db.acme, group);
    expect(await postgresError(notify(db.acme, group))).toMatch(/notifications_open_group_key/);

    await withTenant(db.owner.db, db.acme, (tx) =>
      tx
        .update(notifications)
        .set({ readAt: sql`now()` })
        .where(eq(notifications.id, first!.id)),
    );
    await expect(notify(db.acme, group)).resolves.toHaveLength(1);
  });

  it("only use the known categories", async () => {
    const person = await staffMember(db.acme);
    const write = notify(db.acme, { userId: person.id, category: "chat" as "forms" });
    expect(await postgresError(write)).toMatch(/notifications_category_check/);
  });

  it("can't be addressed to someone in another agency", async () => {
    const outsider = await staffMember(db.beta);
    expect(await postgresError(notify(db.acme, { userId: outsider.id }))).toMatch(
      /notifications_user_fk/,
    );
  });
});

describe("announcements", () => {
  it("keep the sender's name when the sender's account is deleted", async () => {
    const [sender] = await withTenant(db.owner.db, db.acme, (tx) =>
      tx
        .insert(users)
        .values({
          agencyId: db.acme,
          kind: "staff",
          role: "admin",
          email: "leaving@acme.test",
          name: "Leaving Admin",
        })
        .returning(),
    );
    const [announcement] = await withTenant(db.owner.db, db.acme, (tx) =>
      tx
        .insert(announcements)
        .values({
          agencyId: db.acme,
          audience: "team",
          title: "Office closed",
          body: "Closed on Thursday.",
          sentByUserId: sender!.id,
          sentByName: sender!.name,
        })
        .returning(),
    );
    await withTenant(db.owner.db, db.acme, (tx) =>
      tx.delete(users).where(eq(users.id, sender!.id)),
    );
    const [kept] = await withTenant(db.owner.db, db.acme, (tx) =>
      tx.select().from(announcements).where(eq(announcements.id, announcement!.id)),
    );
    expect(kept).toMatchObject({ sentByUserId: null, sentByName: "Leaving Admin" });
  });
});
