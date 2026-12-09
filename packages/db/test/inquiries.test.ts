import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { withTenant } from "../src/client";
import {
  clientAccounts,
  inquiries,
  inquiryLeadAnswers,
  inquiryLeads,
  inquiryQuestions,
  users,
} from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

let slugs = 0;

async function staff(agencyId: string) {
  return withTenant(db.owner.db, agencyId, (tx) =>
    tx.select().from(users).where(eq(users.kind, "staff")),
  );
}

function newInquiry(
  agencyId: string,
  ownerUserId: string,
  values: Partial<typeof inquiries.$inferInsert> = {},
) {
  slugs += 1;
  return withTenant(db.owner.db, agencyId, async (tx) => {
    const [row] = await tx
      .insert(inquiries)
      .values({
        agencyId,
        ownerUserId,
        title: "Free audit",
        slug: `free-audit-${slugs}`,
        ...values,
      })
      .returning();
    return row!;
  });
}

async function leadWithAnswer(agencyId: string, inquiryId: string) {
  return withTenant(db.owner.db, agencyId, async (tx) => {
    const [question] = await tx
      .insert(inquiryQuestions)
      .values({ agencyId, inquiryId, position: 0, type: "text", prompt: "Company" })
      .returning();
    const [lead] = await tx
      .insert(inquiryLeads)
      .values({ agencyId, inquiryId, name: "Karim", email: "karim@example.com" })
      .returning();
    await tx.insert(inquiryLeadAnswers).values({
      agencyId,
      leadId: lead!.id,
      position: 0,
      questionId: question!.id,
      prompt: "Company",
      text: "Nile Fresh",
    });
    return { question: question!, lead: lead! };
  });
}

describe("inquiries", () => {
  it("keep one slug per agency, in link form", async () => {
    const [owner] = await staff(db.acme);
    await newInquiry(db.acme, owner!.id, { slug: "spring-offer" });
    expect(await postgresError(newInquiry(db.acme, owner!.id, { slug: "spring-offer" }))).toMatch(
      /inquiries_slug_key/,
    );
    expect(await postgresError(newInquiry(db.acme, owner!.id, { slug: "Spring Offer" }))).toMatch(
      /inquiries_slug_check/,
    );
    const [betaOwner] = await staff(db.beta);
    await expect(
      newInquiry(db.beta, betaOwner!.id, { slug: "spring-offer" }),
    ).resolves.toBeTruthy();
  });

  it("ask for an email or a phone number, never neither", async () => {
    const [owner] = await staff(db.acme);
    const neither = newInquiry(db.acme, owner!.id, { emailRule: "off", phoneRule: "off" });
    expect(await postgresError(neither)).toMatch(/inquiries_contact_check/);
  });

  it("keep a lead's answers when the question goes, and drop them with the inquiry", async () => {
    const [owner] = await staff(db.acme);
    const inquiry = await newInquiry(db.acme, owner!.id);
    const { question, lead } = await leadWithAnswer(db.acme, inquiry.id);
    await withTenant(db.owner.db, db.acme, (tx) =>
      tx.delete(inquiryQuestions).where(eq(inquiryQuestions.id, question.id)),
    );
    const answers = () =>
      withTenant(db.owner.db, db.acme, (tx) =>
        tx.select().from(inquiryLeadAnswers).where(eq(inquiryLeadAnswers.leadId, lead.id)),
      );
    expect(await answers()).toEqual([
      expect.objectContaining({ questionId: null, prompt: "Company", text: "Nile Fresh" }),
    ]);
    await withTenant(db.owner.db, db.acme, (tx) =>
      tx.delete(inquiries).where(eq(inquiries.id, inquiry.id)),
    );
    expect(await answers()).toEqual([]);
  });

  it("keep a lead when the client made from it is deleted", async () => {
    const [owner] = await staff(db.acme);
    const inquiry = await newInquiry(db.acme, owner!.id);
    const { lead } = await leadWithAnswer(db.acme, inquiry.id);
    const after = await withTenant(db.owner.db, db.acme, async (tx) => {
      const [account] = await tx
        .insert(clientAccounts)
        .values({ agencyId: db.acme, name: "Nile Fresh" })
        .returning();
      await tx
        .update(inquiryLeads)
        .set({ status: "client", clientAccountId: account!.id })
        .where(eq(inquiryLeads.id, lead.id));
      await tx.delete(clientAccounts).where(eq(clientAccounts.id, account!.id));
      const [row] = await tx.select().from(inquiryLeads).where(eq(inquiryLeads.id, lead.id));
      return row!;
    });
    expect(after).toMatchObject({ status: "client", clientAccountId: null });
  });

  it("go to the Director when their account manager's account is deleted", async () => {
    const people = await staff(db.acme);
    const director = people.find((person) => person.role === "director")!;
    const manager = people.find((person) => person.role !== "director")!;
    const inquiry = await newInquiry(db.acme, manager.id);
    await withTenant(db.owner.db, db.acme, (tx) =>
      tx.delete(users).where(eq(users.id, manager.id)),
    );
    const [row] = await withTenant(db.owner.db, db.acme, (tx) =>
      tx.select().from(inquiries).where(eq(inquiries.id, inquiry.id)),
    );
    expect(row!.ownerUserId).toBe(director.id);
  });
});
