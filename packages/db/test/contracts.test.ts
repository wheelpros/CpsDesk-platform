import { describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { withTenant } from "../src/client";
import { clientAccounts, contracts, contractSignatures, users } from "../src/schema";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();

const party = { name: "", legalStatus: "", registration: "", address: "", email: "", phone: "" };
let number = 0;

describe("contracts", () => {
  async function contract(agencyId: string, values: Partial<typeof contracts.$inferInsert> = {}) {
    return withTenant(db.owner.db, agencyId, async (tx) => {
      const [account] = await tx.select().from(clientAccounts);
      const [director] = await tx.select().from(users).where(eq(users.role, "director"));
      const [row] = await tx
        .insert(contracts)
        .values({
          agencyId,
          number: ++number,
          clientAccountId: account!.id,
          authorUserId: director!.id,
          source: "written",
          type: "project",
          title: "Website",
          language: "en",
          startsOn: "2027-01-01",
          endsOn: "2027-06-30",
          firstParty: party,
          secondParty: party,
          wording: { fields: {}, sections: [], own: [] },
          ...values,
        })
        .returning();
      return row!;
    });
  }

  const staff = (agencyId: string, name: string) =>
    withTenant(db.owner.db, agencyId, async (tx) => {
      const [row] = await tx
        .insert(users)
        .values({
          agencyId,
          kind: "staff",
          role: "admin",
          name,
          email: `${crypto.randomUUID()}@acme.test`,
        })
        .returning();
      return row!;
    });

  it("can't leave the team without a name and both dates", async () => {
    const sent = { status: "waiting", releasedAt: new Date() } as const;
    for (const missing of [
      { title: "" },
      { startsOn: null },
      { endsOn: null },
      { endsOn: "2026-12-31" },
    ]) {
      expect(await postgresError(contract(db.acme, { ...sent, ...missing }))).toMatch(
        /contracts_sent_check/,
      );
    }
    expect((await contract(db.acme, { title: "", startsOn: null, endsOn: null })).status).toBe(
      "draft",
    );
  });

  it("keep a file exactly when they were uploaded", async () => {
    expect(await postgresError(contract(db.acme, { source: "pdf" }))).toMatch(
      /contracts_file_check/,
    );
    expect(await postgresError(contract(db.acme, { fileName: "contract.pdf" }))).toMatch(
      /contracts_file_check/,
    );
  });

  it("count up within one agency", async () => {
    const mine = await contract(db.acme);
    expect(await postgresError(contract(db.acme, { number: mine.number }))).toMatch(
      /contracts_number_key/,
    );
    await contract(db.beta, { number: mine.number });
  });

  it("can't belong to another agency's client, nor be signed by its staff", async () => {
    const [betaAccount] = await withTenant(db.owner.db, db.beta, (tx) =>
      tx.select().from(clientAccounts),
    );
    const outsider = await staff(db.beta, "Outsider");
    expect(await postgresError(contract(db.acme, { clientAccountId: betaAccount!.id }))).toMatch(
      /contracts_client_fk/,
    );
    expect(await postgresError(contract(db.acme, { staffSignerUserId: outsider.id }))).toMatch(
      /contracts_staff_signer_fk/,
    );
  });

  it("hold one signature for each side", async () => {
    const row = await contract(db.acme);
    const sign = () =>
      withTenant(db.owner.db, db.acme, (tx) =>
        tx.insert(contractSignatures).values({
          agencyId: db.acme,
          contractId: row.id,
          side: "client",
          signerUserId: row.authorUserId,
          signerEmail: "someone@acme.test",
          fullName: "Someone",
          jobTitle: "Owner",
        }),
      );
    await sign();
    expect(await postgresError(sign())).toMatch(/contract_signatures_side_key/);
  });

  it("go to the Director when their author or signer is deleted", async () => {
    const leaver = await staff(db.acme, "Leaver");
    const row = await contract(db.acme, { authorUserId: leaver.id, staffSignerUserId: leaver.id });
    const [left] = await withTenant(db.owner.db, db.acme, async (tx) => {
      await tx.delete(users).where(eq(users.id, leaver.id));
      return tx
        .select({ author: users.role, signer: contracts.staffSignerUserId, id: users.id })
        .from(contracts)
        .innerJoin(users, eq(users.id, contracts.authorUserId))
        .where(eq(contracts.id, row.id));
    });
    expect(left).toMatchObject({ author: "director", signer: left!.id });
  });

  it("stay when their client signer leaves", async () => {
    const signer = await withTenant(db.owner.db, db.acme, async (tx) => {
      const [account] = await tx.select().from(clientAccounts);
      const [row] = await tx
        .insert(users)
        .values({
          agencyId: db.acme,
          kind: "client",
          clientAccountId: account!.id,
          name: "Signer",
          email: `${crypto.randomUUID()}@client.test`,
        })
        .returning();
      return row!;
    });
    const row = await contract(db.acme, { clientSignerUserId: signer.id });
    const [left] = await withTenant(db.owner.db, db.acme, async (tx) => {
      await tx.delete(users).where(and(eq(users.id, signer.id), eq(users.kind, "client")));
      return tx.select().from(contracts).where(eq(contracts.id, row.id));
    });
    expect(left).toMatchObject({ agencyId: db.acme, clientSignerUserId: null });
  });
});
